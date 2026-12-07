/* Laboratório · Econometria: volatilidade condicional e sistemas multivariados
   Volatilidade: ARCH, GARCH, EGARCH/GJR, HAR-RV e volatilidade estocástica.
   Sistemas: VAR, VECM, SVAR, BVAR e modelo de fatores dinâmicos.
   Tudo é estimado aqui, em JS, sobre dados sintéticos reprodutíveis (sementes fixas). */
(function(){
'use strict';
const {K, M, tn} = LAB, nf = LAB.nf, f1 = LAB.f1;

/* ---------- utilidades comuns ---------- */
const sq = v => v * v;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function acfv(x, L){
  const m = M.mean(x), d = M.sum(x.map(v => sq(v - m)));
  return Array.from({length:L}, (_, k) => { let s = 0; for (let t = k + 1; t < x.length; t++) s += (x[t] - m) * (x[t - k - 1] - m); return s / d; });
}
function ncdf(z){
  const t = 1 / (1 + .3275911 * Math.abs(z) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-z * z / 2);
  return z >= 0 ? .5 * (1 + y) : .5 * (1 - y);
}
/* cauda da qui-quadrado (Wilson-Hilferty) */
function chi2sf(x, k){ const z = (Math.cbrt(x / k) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k)); return 1 - ncdf(z); }
const pTex = p => p < .001 ? '<0{,}001' : '=' + tn(p, 3);
const pTxt = p => p < .001 ? '< 0,001' : '= ' + nf(p, 3);
/* busca por padrões (Hooke-Jeeves simplificada): minimiza f a partir de x0 com passos iniciais st */
function search(f, x0, st, maxEval = 2000){
  let x = x0.slice(), fx = f(x), s = st.slice(), ev = 1;
  while (ev < maxEval){
    let imp = false;
    for (let i = 0; i < x.length; i++){
      for (const d of [1, -1]){
        const y = x.slice(); y[i] += d * s[i]; const fy = f(y); ev++;
        if (fy < fx - 1e-10){ x = y; fx = fy; imp = true; break; }
      }
    }
    if (!imp){ s = s.map(v => v / 2); if (s.every((v, i) => v < st[i] / 600)) break; }
  }
  return {x, f:fx, ev};
}
/* intensidades 0..1 para mapas de verossimilhança (pico = 1) */
function heat(F, pw = .3){
  const v = F.flat().filter(isFinite), lo = Math.min(...v), hi = Math.max(...v);
  return F.map(r => r.map(f => isFinite(f) ? 1 - Math.pow((f - lo) / ((hi - lo) || 1), pw) : 0));
}
/* faixa (lo..hi) desenhada dentro de uma área do diagrama */
function bandSvg(lo, hi, b, s, n, op = .2){
  const N = lo.length, X = i => b.x + (N === 1 ? 0 : i / (N - 1)) * b.w, Y = v => b.y + b.h - (clamp(v, b.lo, b.hi) - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)); });
  for (let i = N - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i]));
  return `<path class="rc" d="${d}Z" data-s="${s}" data-h="" style="--bc:${LAB.col(n)};fill:var(--bc);fill-opacity:${op};stroke:none"/>`;
}
const GREY = '#7a8794', INK = '#14202b';
/* caixa com título e linhas de apoio em espaçamento seguro (K.box aperta título + sub em ~15 px) */
function card(o){
  const subs = [].concat(o.sub ?? []), L = [];
  if (o.t) L.push({t:o.t, c:'t1', a:9.2, d:3});
  subs.forEach(t => L.push({t, c:o.mono ? 'tm' : 't2', a:7.6, d:2.6}));
  let y = 0; const base = L.map((l, i) => { if (i) y += L[i - 1].d + (L[i - 1].c === 't1' ? 6.5 : 4.4) + (/[_^]/.test(l.t) ? 2 : 0); y += l.a; return y; });
  const ext = base[base.length - 1] + L[L.length - 1].d, top = o.y + (o.h - ext) / 2, cx = o.x + o.w / 2;
  let s = K.box(Object.assign({}, o, {t:undefined, sub:undefined}));
  L.forEach((l, i) => { s += K.txt(f1(cx), f1(top + base[i]), l.t, {c:l.c, s:o.s, n:o.n, hot:i === 0 && o.t ? (o.hot ?? (o.n !== undefined ? [o.n] : [])) : []}); });
  return s;
}

/* =====================================================================
   FAMÍLIA vol · VOLATILIDADE CONDICIONAL
   ===================================================================== */

/* ===================================================================
   ARCH(3) — Engle (1982)
   =================================================================== */
LAB.add({
  id:'arch', ord:10, tipo:'econ', fam:'vol', apps:['financas'], topics:['arch'],
  name:'ARCH(3) — a variância que lembra os choques',
  title:'ARCH(q) de Engle: os quadrados dos três últimos choques alimentam a variância de hoje, estimada por máxima verossimilhança',
  oque:'Modelo para a variância condicional: o choque é $\\varepsilon_t=\\sigma_t z_t$ e a variância de hoje é uma regressão sobre os quadrados dos $q$ choques anteriores. Choque grande ontem, variância alta hoje: é o agrupamento de volatilidade (*volatility clustering*).',
  quando:'Retornos diários ou semanais com efeito ARCH confirmado pelo teste ARCH-LM; também como teste de especificação dos resíduos de qualquer modelo de média.',
  limite:'A memória empírica da volatilidade é longa: com $q$ pequeno a variância esquece rápido demais; com $q$ grande, sobram parâmetros não negativos. O GARCH(1,1) resolve com três parâmetros.',
  exec:'real',
  execNote:'Retornos diários sintéticos de um ARCH(3) com $\\omega=0{,}40$ e $\\alpha=(0{,}32;\\,0{,}18;\\,0{,}10)$. Os quatro parâmetros são <b>reestimados</b> aqui por máxima verossimilhança gaussiana: grade sobre $(\\alpha_1,\\alpha_2,\\alpha_3)$ e refinamento por busca por padrões. Os 25 dias finais ficam fora da estimação.',
  summary:'Os choques ao quadrado percorrem uma linha de três atrasos; ponderados por $\\hat\\alpha_i$ e somados ao piso $\\hat\\omega$, formam $\\sigma_t^2$. Choques grandes abrem a banda por três dias e a previsão volta ao nível de longo prazo.',
  run(){
    const r = M.rng(29), q = 3, w0 = .40, a0 = [.32, .18, .10], mu0 = .05, burn = 150, N = 525, T = 500, H = N - T;
    const z = [];
    for (let t = 0; t < N + burn; t++){ let s2 = w0; for (let i = 1; i <= q; i++) s2 += a0[i - 1] * (t >= i ? sq(z[t - i]) : 1); z.push(Math.sqrt(s2) * M.randn(r)); }
    const ret = z.slice(burn).map(v => mu0 + v), tr = ret.slice(0, T), mu = M.mean(tr);
    const e = tr.map(v => v - mu), e2 = e.map(sq), s2u = M.mean(e2), kurt = M.mean(e2.map(sq)) / sq(s2u);
    const nll = (w, a1, a2, a3) => {
      if (!(w > 0) || a1 < 0 || a2 < 0 || a3 < 0 || a1 + a2 + a3 >= .999) return Infinity;
      let L = 0; for (let t = q; t < T; t++){ const s = w + a1 * e2[t - 1] + a2 * e2[t - 2] + a3 * e2[t - 3]; L += Math.log(s) + e2[t] / s; }
      return .5 * L;
    };
    let best = {f:Infinity};
    for (let i = 0; i <= 14; i++) for (let j = 0; j <= 10; j++) for (let k = 0; k <= 8; k++){
      const a1 = i * .05, a2 = j * .05, a3 = k * .05, S = a1 + a2 + a3; if (S >= .95) continue;
      const x = [s2u * (1 - S), a1, a2, a3], f = nll(...x); if (f < best.f) best = {f, x};
    }
    const opt = search(x => nll(...x), best.x, [.05, .02, .02, .02]);
    const [w, a1, a2, a3] = opt.x, S = a1 + a2 + a3, lr = w / (1 - S), LL = -opt.f - .5 * (T - q) * Math.log(2 * Math.PI);
    const s2f = e2.map((_, t) => t >= q ? w + a1 * e2[t - 1] + a2 * e2[t - 2] + a3 * e2[t - 3] : s2u), sf = s2f.map(Math.sqrt);
    const X = [], Y = []; for (let t = q; t < T; t++){ X.push([1, e2[t - 1], e2[t - 2], e2[t - 3]]); Y.push(e2[t]); }
    const b = M.ols(X, Y), my = M.mean(Y); let sr = 0, stt = 0; Y.forEach((v, i) => { sr += sq(v - M.dot(X[i], b)); stt += sq(v - my); });
    const LM = Y.length * (1 - sr / stt), pLM = chi2sf(LM, q);
    const acfE = acfv(e, 10), acfE2 = acfv(e2, 10);
    const ext = e2.slice(), fs2 = [];
    for (let h = 0; h < H; h++){ const t = T + h, s = w + a1 * ext[t - 1] + a2 * ext[t - 2] + a3 * ext[t - 3]; fs2.push(s); ext.push(s); }
    const fs = fs2.map(Math.sqrt), test = ret.slice(T), cover = M.mean(test.map((v, i) => Math.abs(v - mu) <= 2 * fs[i] ? 1 : 0));
    const GA = Array.from({length:12}, (_, j) => j * .06), GB = Array.from({length:6}, (_, i) => .5 - i * .1);
    const F = GB.map(y => GA.map(x => nll(w, x, y, a3)));
    let bi = 0, bj = 0; GB.forEach((v, i) => { if (Math.abs(v - a2) < Math.abs(GB[bi] - a2)) bi = i; }); GA.forEach((v, j) => { if (Math.abs(v - a1) < Math.abs(GA[bj] - a1)) bj = j; });
    return {N, T, H, q, ret, mu, e, e2, s2u, kurt, w, a1, a2, a3, S, lr, LL, s2f, sf, LM, pLM, acfE, acfE2, fs2, fs, test, cover, grid:heat(F), bi, bj};
  },
  steps:[
    {t:'Choques', d:'$\\varepsilon_t=r_t-\\hat\\mu$', cap:'O retorno diário menos a média vira o choque ε. Parece ruído, mas a curtose bem acima de 3 já denuncia caudas pesadas.',
     live:R => `\\varepsilon_T=${tn(R.e[R.T - 1], 2)}\\%,\\quad \\hat\\mu=${tn(R.mu, 3)}\\%,\\quad \\text{curtose}=${tn(R.kurt, 1)}`},
    {t:'Quadrado dos choques', d:'$\\varepsilon_t^2$ tem memória', cap:'O choque não tem autocorrelação; o seu quadrado tem. É a assinatura do efeito ARCH, confirmada pelo teste ARCH-LM: regressão de ε² nas suas três defasagens, com estatística T·R².',
     live:R => `\\rho_1(\\varepsilon)=${tn(R.acfE[0], 2)},\\;\\rho_1(\\varepsilon^2)=${tn(R.acfE2[0], 2)},\\;\\text{LM}=TR^2=${tn(R.LM, 1)}\\;(p${pTex(R.pLM)})`},
    {t:'Linha de atrasos', d:'$q=3$ defasagens', cap:'Três atrasos z⁻¹ guardam os últimos choques ao quadrado; cada um é ponderado por αᵢ e somado ao piso ω. É um filtro de resposta finita: um choque pesa sobre a variância por exatamente três dias.',
     live:R => `\\sigma_{T+1}^2=${tn(R.w, 2)}+${tn(R.a1, 2)}\\cdot${tn(R.e2[R.T - 1], 2)}+${tn(R.a2, 2)}\\cdot${tn(R.e2[R.T - 2], 2)}+${tn(R.a3, 2)}\\cdot${tn(R.e2[R.T - 3], 2)}=${tn(R.fs2[0], 2)}`},
    {t:'Máxima verossimilhança', d:'$\\hat\\theta$ em grade', cap:'Cada candidato (ω, α₁, α₂, α₃) gera uma trajetória de σ²ₜ e uma log-verossimilhança. A grade localiza o pico; a busca por padrões o refina. O mapa mostra a fatia (α₁, α₂).',
     live:R => `\\hat\\omega=${tn(R.w, 2)},\\;\\hat\\alpha=(${tn(R.a1, 2)};\\,${tn(R.a2, 2)};\\,${tn(R.a3, 2)}),\\;\\ell(\\hat\\theta)=${tn(R.LL, 1)}`},
    {t:'Agrupamento e previsão', d:'banda $\\pm2\\hat\\sigma_t$', cap:'Com os parâmetros estimados, σₜ salta logo após cada choque grande e recua em três dias. Fora da amostra, a previsão volta ao nível de longo prazo ω/(1−Σα).',
     live:R => `\\hat\\sigma_{T+1}=${tn(R.fs[0], 2)}\\%\\;\\to\\;\\bar\\sigma=\\sqrt{\\hat\\omega/(1-\\textstyle\\sum\\hat\\alpha_i)}=${tn(Math.sqrt(R.lr), 2)}\\%`}
  ],
  live:R => `\\textstyle\\sum\\hat\\alpha_i=${tn(R.S, 2)}\\quad\\bar\\sigma=${tn(Math.sqrt(R.lr), 2)}\\%\\quad\\text{cobertura de }\\pm2\\hat\\sigma\\text{ no teste}=${tn(100 * R.cover, 0)}\\%`,
  formula:[
    [[0, '\\varepsilon_t=r_t-\\mu=\\sigma_t z_t'], '\\qquad', [1, '\\rho_k(\\varepsilon_t^2)\\neq 0'], '\\qquad', [2, '\\sigma_t^2=\\omega+\\textstyle\\sum_{i=1}^{3}\\alpha_i\\,\\varepsilon_{t-i}^2']],
    [[3, '\\hat\\theta=\\arg\\max\\;-\\tfrac12\\textstyle\\sum_t\\big(\\ln\\sigma_t^2+\\varepsilon_t^2/\\sigma_t^2\\big)'], '\\qquad', [4, '\\bar\\sigma^2=\\omega/(1-\\textstyle\\sum\\alpha_i)']]
  ],
  diagram(K, R){
    const T = R.T, ew = R.e.slice(T - 150), ab = ew.map(Math.abs), sw = R.sf.slice(T - 150), hb = Math.max(...ab);
    const taps = [[262, R.a1, 1], [346, R.a2, 2], [430, R.a3, 3]];
    return `
      ${K.txt(62, 20, 'choques $ε_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:104, h:72, s:0, n:0})}
      ${K.spark({x:16, y:36, w:92, h:56, data:ew, s:0, n:0})}
      ${K.edge([[114, 64], [132, 64]], {s:1})}
      ${K.box({x:132, y:50, w:40, h:28, t:'(·)²', s:1, n:1, badge:false})}
      ${K.edge([[172, 64], [520, 64]], {s:1, n:1, hot:[1, 3], lbl:'$ε^2_t$', lp:[496, 56]})}
      ${K.circle(190, 64, 2.8, {c:'solid', s:2, n:2})}
      ${K.edge([[190, 64], [190, 117], [206, 117]], {s:2})}
      ${K.delay({x:206, y:104, t:'$z^{-1}$', s:2, n:2})}
      ${K.edge([[244, 117], [290, 117]], {s:2})}
      ${K.delay({x:290, y:104, t:'$z^{-1}$', s:2, n:2})}
      ${K.edge([[328, 117], [374, 117]], {s:2})}
      ${K.delay({x:374, y:104, t:'$z^{-1}$', s:2, n:2})}
      ${K.edge([[412, 117], [430, 117]], {s:2, noarrow:true, flow:false})}
      ${taps.map(([x, a, i]) => `
        ${K.txt(x, 96, `$ε^2_{t-${i}}$`, {c:'tm', s:2, n:2, hot:[2]})}
        ${K.circle(x, 117, 2.8, {c:'solid', s:2, n:2})}
        ${K.edge([[x, 117], [x, 150]], {s:2})}
        ${K.box({x:x - 22, y:150, w:44, h:30, t:`$α_${i}$`, s:2, n:2, badge:false})}
        ${K.txt(x + 26, 169, nf(a, 2), {c:'tmb', a:'start', s:3, n:3, hot:[3]})}
        ${K.edge([[x, 180], [x, 236]], {s:2, noarrow:true, flow:false})}
        ${i > 1 ? K.circle(x, 236, 2.8, {c:'solid', s:2, n:2}) : ''}`).join('')}
      ${K.edge([[262, 236], [468, 236]], {s:2})}
      ${K.op({x:480, y:236, t:'Σ', s:2, n:2})}
      ${K.box({x:458, y:262, w:44, h:26, t:'$ω$', s:2, n:2, badge:false})}
      ${K.edge([[480, 262], [480, 248]], {s:2})}
      ${K.edge([[492, 236], [520, 236]], {s:2, lbl:'$σ^2_t$', lp:[506, 228]})}
      ${K.txt(336, 268, 'resposta finita: um choque pesa 3 dias', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(93, 142, 'ACF de $ε_t$ e de $ε^2_t$', {c:'t1', s:1})}
      ${K.box({x:10, y:150, w:166, h:92, s:1, n:1})}
      ${K.line(20, 194, 90, 194, {c:'dsh', s:1})}${K.line(98, 194, 168, 194, {c:'dsh', s:1})}
      ${K.bars({x:20, y:160, w:70, h:68, data:R.acfE.map(v => clamp(v, -.36, .36)), lo:-.36, hi:.36, signed:true, s:1, n:0, hot:[]})}
      ${K.bars({x:98, y:160, w:70, h:68, data:R.acfE2.map(v => clamp(v, -.36, .36)), lo:-.36, hi:.36, signed:true, s:1, n:1})}
      ${K.txt(55, 238, '$ε_t$', {c:'tm', s:1})}${K.txt(133, 238, '$ε^2_t$', {c:'tm', s:1})}
      ${K.txt(93, 262, `ARCH-LM = ${nf(R.LM, 1)}`, {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.txt(93, 277, `p ${pTxt(R.pLM)} · χ² com 3 g.l.`, {c:'tm', s:1})}
      ${K.box({x:520, y:28, w:150, h:122, s:3, n:3})}
      ${K.txt(595, 46, 'ℓ(θ) na grade', {c:'t1', s:3})}
      ${K.grid({x:540, y:56, vals:R.grid, cw:10, ch:10, s:3, n:3})}
      ${K.circle(540 + R.bj * 10 + 4.3, 56 + R.bi * 10 + 4.3, 3.2, {s:3, n:3, style:'fill:#fff;stroke:var(--bc);stroke-width:1.8'})}
      ${K.txt(600, 132, '$α_1$ →', {c:'tm', s:3})}
      ${K.txt(530, 90, '$α_2$', {c:'tm', s:3})}
      ${K.edge([[648, 196], [648, 150]], {s:3})}
      ${K.txt(580, 188, '$σ_t$ estimada', {c:'t1', s:3})}
      ${K.box({x:520, y:196, w:150, h:80, s:3, n:3, badge:false})}
      ${K.bars({x:528, y:204, w:100, h:64, data:ab.slice(-110), lo:0, hi:hb, s:3, n:0, hot:[], gap:.35})}
      ${K.spark({x:528, y:204, w:100, h:64, data:sw.slice(-110), lo:0, hi:hb, s:3, n:3, w2:1.8})}
      ${K.line(632, 202, 632, 270, {c:'dsh', s:4})}
      ${K.line(636, f1(268 - Math.sqrt(R.lr) / hb * 64), 662, f1(268 - Math.sqrt(R.lr) / hb * 64), {c:'dsh', s:4, n:4})}
      ${K.curve(K.sv(R.fs, {x:636, y:204, w:26, h:64, lo:0, hi:hb}), {s:4, n:4})}
      ${K.txt(649, 290, 'previsão', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.txt(578, 290, 'histórico', {c:'tm', s:3})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 200, sl = a => a.slice(x0, T), cap = M.quantile(R.e2.slice(x0, T), .97) * 1.3;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'dia',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.6, ylabel:'retorno diário (%)', layers:[
          {type:'band', lo:sl(R.sf).map(v => R.mu - 2 * v), hi:sl(R.sf).map(v => R.mu + 2 * v), x0, s:3, n:3, op:.2, label:'$±2σ_t$ estimada'},
          {type:'bars', data:sl(R.ret), x0, s:0, n:0, col:GREY, wf:.75, label:'retorno'},
          {type:'band', lo:R.fs.map(v => R.mu - 2 * v), hi:R.fs.map(v => R.mu + 2 * v), x0:T, s:4, n:4, op:.24, label:'previsão $±2σ$'},
          {type:'bars', data:R.test, x0:T, s:4, n:4, col:INK, wf:.75}
        ]},
        {h:.4, ylabel:'$ε^2_t$ e $σ^2_t$', y:[0, cap], layers:[
          {type:'bars', data:sl(R.e2), x0, s:1, n:1, wf:.75, label:'$ε^2_t$'},
          {type:'region', from:T - 3.5, to:T - .5, s:2, n:2, hot:[2], c:'only', text:'q = 3'},
          {type:'line', data:sl(R.s2f), x0, s:3, n:3, w:1.5, label:'$σ^2_t$'},
          {type:'line', data:R.fs2, x0:T, s:4, n:4, w:2.2},
          {type:'hline', y:R.lr, s:4, n:4, text:'longo prazo'}
        ]}
      ],
      readouts:[
        {label:'ARCH-LM', v:R.LM, dec:1, s:1},
        {label:'$\\sum\\hat\\alpha_i$', v:R.S, dec:2, s:3},
        {label:'$\\bar\\sigma$', v:Math.sqrt(R.lr), dec:2, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   GARCH(1,1) — Bollerslev (1986)
   =================================================================== */
LAB.add({
  id:'garch', ord:20, tipo:'econ', fam:'vol', apps:['financas'], topics:['garch'],
  name:'GARCH(1,1) — reação, memória e reversão à média',
  title:'GARCH(1,1): o choque de ontem e a própria variância de ontem, num laço de realimentação com atraso, governam a volatilidade',
  oque:'A variância de hoje soma um piso $\\omega$, a reação ao choque de ontem $\\alpha\\varepsilon_{t-1}^2$ e a inércia $\\beta\\sigma_{t-1}^2$. Com três parâmetros, equivale a um ARCH($\\infty$) com pesos geométricos.',
  quando:'Benchmark de volatilidade para retornos diários de ações, câmbio e juros; base de VaR, *expected shortfall* e precificação de opções com volatilidade variável.',
  limite:'Simétrico: queda e alta do mesmo tamanho pesam igual. Persistência estimada perto de 1 costuma refletir quebras no nível da volatilidade, não memória real.',
  exec:'real',
  execNote:'Retornos diários sintéticos de um GARCH(1,1) com $\\omega=0{,}03$, $\\alpha=0{,}09$ e $\\beta=0{,}88$; a origem cai num período turbulento. Os três parâmetros são <b>reestimados</b> por máxima verossimilhança gaussiana (grade com variância-alvo e busca por padrões) nos 730 primeiros dias; os 60 finais são o teste.',
  summary:'O choque ao quadrado entra pela reação $\\alpha$; a variância de ontem volta pelo laço $\\beta$. A persistência $\\alpha+\\beta$ define a variância de longo prazo e a meia-vida, e a previsão reverte geometricamente para ela.',
  run(){
    const N = 790, H = 60, T = N - H, burn = 300, w0 = .03, a0 = .09, b0 = .88, mu0 = .04, r = M.rng(2);
    let s2 = 1, ep = 0; const ret = [], st = [];
    for (let t = 0; t < N + burn; t++){ s2 = w0 + a0 * ep * ep + b0 * s2; ep = Math.sqrt(s2) * M.randn(r); if (t >= burn){ ret.push(mu0 + ep); st.push(Math.sqrt(s2)); } }
    const tr = ret.slice(0, T), mu = M.mean(tr), e = tr.map(v => v - mu), e2 = e.map(sq), s2u = M.mean(e2), kurt = M.mean(e2.map(sq)) / sq(s2u);
    const nll = (w, a, b) => {
      if (!(w > 0) || a < 0 || b < 0 || a + b >= .9995) return Infinity;
      let s = s2u, L = 0; for (let t = 1; t < T; t++){ s = w + a * e2[t - 1] + b * s; L += Math.log(s) + e2[t] / s; }
      return .5 * L;
    };
    const GA = Array.from({length:12}, (_, j) => .02 + j * .02), GB = Array.from({length:8}, (_, i) => .98 - i * .04);
    let best = {f:Infinity};
    const F = GB.map(b => GA.map(a => { if (a + b >= .999) return Infinity; const x = [s2u * (1 - a - b), a, b], f = nll(...x); if (f < best.f) best = {f, x}; return f; }));
    const opt = search(x => nll(...x), best.x, [.01, .01, .01]);
    const [w, a, b] = opt.x, P = a + b, lr = w / (1 - P), hl = Math.log(.5) / Math.log(P), LL = -opt.f - .5 * (T - 1) * Math.log(2 * Math.PI);
    const s2f = [s2u]; for (let t = 1; t < T; t++) s2f.push(w + a * e2[t - 1] + b * s2f[t - 1]);
    const s2n = w + a * e2[T - 1] + b * s2f[T - 1], fs2 = Array.from({length:H}, (_, h) => lr + Math.pow(P, h) * (s2n - lr)), fs = fs2.map(Math.sqrt);
    const test = ret.slice(T), cover = M.mean(test.map((v, i) => Math.abs(v - mu) <= 2 * fs[i] ? 1 : 0));
    const aw = Array.from({length:30}, (_, j) => a * Math.pow(b, j));
    const ca = e2.map((v, t) => t ? a * e2[t - 1] : null), cb = s2f.map((v, t) => t ? b * s2f[t - 1] : null);
    let bi = 0, bj = 0; GB.forEach((v, i) => { if (Math.abs(v - b) < Math.abs(GB[bi] - b)) bi = i; }); GA.forEach((v, j) => { if (Math.abs(v - a) < Math.abs(GA[bj] - a)) bj = j; });
    return {N, T, H, ret, st, mu, e, e2, s2u, kurt, w, a, b, P, lr, hl, LL, s2f, sf:s2f.map(Math.sqrt), s2n, fs2, fs, test, cover, aw, ca, cb, grid:heat(F, .35), bi, bj};
  },
  steps:[
    {t:'Choques', d:'$\\varepsilon_t=r_t-\\hat\\mu$', cap:'Retornos diários menos a média: períodos calmos e turbulentos se alternam. A volatilidade muda o tempo todo, mas não é observada diretamente.',
     live:R => `\\varepsilon_T=${tn(R.e[R.T - 1], 2)}\\%,\\quad s^2=${tn(R.s2u, 2)},\\quad\\text{curtose}=${tn(R.kurt, 1)}`},
    {t:'Reação', d:'$\\omega+\\alpha\\,\\varepsilon_{t-1}^2$', cap:'O choque de ontem, ao quadrado, passa por um atraso z⁻¹ e é ponderado por α: é a reatividade à notícia. Somado ao piso ω, forma a parte ARCH da variância.',
     live:R => `\\hat\\omega+\\hat\\alpha\\,\\varepsilon_T^2=${tn(R.w, 3)}+${tn(R.a, 3)}\\cdot${tn(R.e2[R.T - 1], 2)}=${tn(R.w + R.a * R.e2[R.T - 1], 3)}`},
    {t:'Memória', d:'laço $\\beta\\,\\sigma_{t-1}^2$', cap:'A variância de ontem volta por um laço de realimentação com atraso e peso β: é a inércia. Desenrolado, o laço vira um ARCH(∞) com pesos geométricos αβʲ⁻¹; por isso três parâmetros bastam.',
     live:R => `\\sigma_{T+1}^2=${tn(R.w + R.a * R.e2[R.T - 1], 3)}+${tn(R.b, 3)}\\cdot${tn(R.s2f[R.T - 1], 2)}=${tn(R.s2n, 2)}`},
    {t:'Estimação MV', d:'$(\\hat\\omega,\\hat\\alpha,\\hat\\beta)$', cap:'Cada trio de parâmetros gera uma trajetória de σ²ₜ e uma log-verossimilhança. A grade sobre (α, β), com ω pela variância-alvo, localiza o pico; a busca por padrões refina os três.',
     live:R => `\\hat\\omega=${tn(R.w, 3)},\\;\\hat\\alpha=${tn(R.a, 3)},\\;\\hat\\beta=${tn(R.b, 3)},\\;\\ell=${tn(R.LL, 1)}`},
    {t:'Persistência', d:'$\\alpha+\\beta$ e meia-vida', cap:'A soma α + β diz quanto de um desvio da variância sobrevive a cada dia. Abaixo de 1, existe a variância de longo prazo ω/(1−α−β) e metade do desvio some em ln 0,5 / ln(α+β) dias.',
     live:R => `\\hat\\alpha+\\hat\\beta=${tn(R.P, 3)},\\;\\bar\\sigma=${tn(Math.sqrt(R.lr), 2)}\\%,\\;h_{1/2}=\\tfrac{\\ln 0{,}5}{\\ln ${tn(R.P, 3)}}=${tn(R.hl, 1)}\\text{ dias}`},
    {t:'Previsão', d:'reversão à média', cap:'A previsão da variância parte de σ²_{T+1} e converge geometricamente para σ̄²: a banda de ±2σ se estreita em direção ao nível de longo prazo. Os retornos do teste caem dentro dela.',
     live:R => `\\hat\\sigma_{T+1}=${tn(R.fs[0], 2)}\\%\\;\\to\\;\\hat\\sigma_{T+${R.H}}=${tn(R.fs[R.H - 1], 2)}\\%\\;\\to\\;\\bar\\sigma=${tn(Math.sqrt(R.lr), 2)}\\%`}
  ],
  live:R => `\\hat\\alpha+\\hat\\beta=${tn(R.P, 3)}\\quad h_{1/2}=${tn(R.hl, 1)}\\text{ dias}\\quad\\text{cobertura de }\\pm2\\hat\\sigma\\text{ no teste}=${tn(100 * R.cover, 0)}\\%`,
  formula:[
    [[0, '\\varepsilon_t=\\sigma_t z_t'], '\\qquad', '\\sigma_t^2=', [1, '\\omega+\\alpha\\,\\varepsilon_{t-1}^2'], '+', [2, '\\beta\\,\\sigma_{t-1}^2'], '\\qquad', [3, '\\max_{\\omega,\\alpha,\\beta}\\ell']],
    [[4, '\\bar\\sigma^2=\\tfrac{\\omega}{1-\\alpha-\\beta},\\;h_{1/2}=\\tfrac{\\ln 0{,}5}{\\ln(\\alpha+\\beta)}'], '\\qquad', [5, '\\sigma_{T+h}^2=\\bar\\sigma^2+(\\alpha+\\beta)^{h-1}(\\sigma_{T+1}^2-\\bar\\sigma^2)']]
  ],
  diagram(K, R){
    const T = R.T, ew = R.e.slice(T - 150), ab = ew.map(Math.abs), sw = R.sf.slice(T - 150), hb = Math.max(...ab);
    const fb = {x:544, y:166, w:114, h:84}, flo = Math.min(...R.fs, Math.sqrt(R.lr)) * .85, fhi = Math.max(...R.fs) * 1.06;
    const fy = v => fb.y + fb.h - (v - flo) / (fhi - flo) * fb.h, hx = fb.x + Math.min(1, (R.hl - 1) / (R.H - 1)) * fb.w;
    return `
      ${K.txt(62, 20, 'choques $ε_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:104, h:72, s:0, n:0})}
      ${K.spark({x:16, y:36, w:92, h:56, data:ew, s:0, n:0})}
      ${K.edge([[114, 64], [132, 64]], {s:1})}
      ${K.box({x:132, y:50, w:40, h:28, t:'(·)²', s:1, n:1, badge:false})}
      ${K.edge([[172, 64], [190, 64]], {s:1})}
      ${K.delay({x:190, y:51, t:'$z^{-1}$', s:1, n:1})}
      ${K.txt(209, 92, '$ε^2_{t-1}$', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[228, 64], [250, 64]], {s:1})}
      ${K.box({x:250, y:46, w:48, h:36, t:'$α$', s:1, n:1})}
      ${K.edge([[298, 64], [344, 64], [344, 118]], {s:1})}
      ${K.box({x:250, y:112, w:48, h:36, t:'$ω$', s:1, n:1, badge:false})}
      ${K.edge([[298, 130], [332, 130]], {s:1})}
      ${K.op({x:344, y:130, t:'Σ', s:1, n:1})}
      ${K.edge([[356, 130], [384, 130]], {s:1, n:1, hot:[1, 2], lbl:'$σ^2_t$', lp:[366, 122]})}
      ${K.circle(372, 130, 2.8, {c:'solid', s:2, n:2})}
      ${K.edge([[372, 130], [372, 252], [338, 252]], {s:2})}
      ${K.delay({x:300, y:239, t:'$z^{-1}$', s:2, n:2})}
      ${K.edge([[300, 252], [274, 252], [274, 214]], {s:2})}
      ${K.txt(319, 282, '$σ^2_{t-1}$', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.box({x:250, y:178, w:48, h:36, t:'$β$', s:2, n:2})}
      ${K.edge([[298, 196], [344, 196], [344, 142]], {s:2})}
      ${K.txt(119, 138, 'pesos ARCH(∞): $αβ^{j-1}$', {c:'t1', s:2})}
      ${K.box({x:10, y:146, w:218, h:104, s:2, n:2, badge:false})}
      ${K.bars({x:20, y:156, w:198, h:70, data:R.aw, lo:0, hi:R.aw[0] * 1.05, s:2, n:2, gap:.3})}
      ${K.txt(24, 241, '1', {c:'tm', s:2})}${K.txt(119, 241, 'dia j', {c:'tm', s:2})}${K.txt(212, 241, '30', {c:'tm', s:2})}
      ${K.txt(119, 270, `soma dos pesos = α/(1−β) = ${nf(R.a / (1 - R.b), 2)}`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(448, 84, 'volatilidade $σ_t$', {c:'t1', s:3})}
      ${K.box({x:384, y:92, w:128, h:76, s:3, n:3})}
      ${K.bars({x:392, y:100, w:112, h:60, data:ab, lo:0, hi:hb, s:3, n:0, hot:[], gap:.35})}
      ${K.spark({x:392, y:100, w:112, h:60, data:sw, lo:0, hi:hb, s:3, n:3, w2:1.8})}
      ${K.edge([[448, 168], [448, 198]], {s:3})}
      ${K.box({x:384, y:198, w:128, h:78, s:3, n:3, badge:false})}
      ${K.grid({x:390, y:205, vals:R.grid, cw:9.7, ch:8, s:3, n:3})}
      ${K.circle(390 + R.bj * 9.7 + 4.2, 205 + R.bi * 8 + 3.3, 3, {s:3, n:3, style:'fill:#fff;stroke:var(--bc);stroke-width:1.8'})}
      ${K.txt(448, 292, 'ℓ na grade $(α, β)$', {c:'tm', s:3, n:3, hot:[3]})}
      ${card({x:530, y:28, w:140, h:92, t:`α + β = ${nf(R.P, 3)}`, sub:[`$σ$ de longo prazo ${nf(Math.sqrt(R.lr), 2)}%`, `meia-vida ${nf(R.hl, 1)} dias`], s:4, n:4})}
      ${K.edge([[600, 120], [600, 136]], {s:4, dash:true, flow:false})}
      ${K.edge([[512, 150], [530, 150]], {s:5})}
      ${K.box({x:530, y:136, w:140, h:140, s:5, n:5})}
      ${K.txt(600, 154, 'previsão de $σ_{T+h}$', {c:'tc', s:5, n:5})}
      ${K.line(fb.x, f1(fy(Math.sqrt(R.lr))), fb.x + fb.w, f1(fy(Math.sqrt(R.lr))), {c:'dsh', s:5})}
      ${K.line(f1(hx), fb.y, f1(hx), fb.y + fb.h, {c:'dsh', s:4, n:4, hot:[4]})}
      ${K.curve(K.sv(R.fs, {...fb, lo:flo, hi:fhi}), {s:5, n:5})}
      ${K.txt(f1(hx + 3), fb.y + 10, '$h_{1/2}$', {c:'tm', a:'start', s:4})}
      ${K.txt(fb.x + fb.w, f1(fy(Math.sqrt(R.lr)) + 12), '$σ$ longo prazo', {c:'tm', a:'end', s:5})}
      ${K.txt(fb.x, 266, '1', {c:'tm', s:5})}${K.txt(fb.x + fb.w, 266, `${R.H}`, {c:'tm', s:5})}${K.txt(fb.x + fb.w / 2, 266, 'h (dias)', {c:'tm', s:5})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 200, sl = a => a.slice(x0, T), cap = Math.max(...sl(R.s2f), ...R.fs2) * 1.25;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'dia',
      origin:{x:T - .5, label:'origem T', s:5},
      panels:[
        {h:.58, ylabel:'retorno diário (%)', layers:[
          {type:'band', lo:sl(R.sf).map(v => R.mu - 2 * v), hi:sl(R.sf).map(v => R.mu + 2 * v), x0, s:3, n:3, op:.2, label:'$±2σ_t$'},
          {type:'bars', data:sl(R.ret), x0, s:0, n:0, col:GREY, wf:.75, label:'retorno'},
          {type:'band', lo:R.fs.map(v => R.mu - 2 * v), hi:R.fs.map(v => R.mu + 2 * v), x0:T, s:5, n:5, op:.24, label:'previsão $±2σ$'},
          {type:'bars', data:R.test, x0:T, s:5, n:5, col:INK, wf:.75}
        ]},
        {h:.42, ylabel:'variância condicional $σ^2_t$', y:[0, cap], layers:[
          {type:'bars', data:sl(R.ca), x0, s:1, n:1, wf:.75, hot:[1], c:'only', label:'$αε^2_{t-1}$'},
          {type:'line', data:sl(R.cb), x0, s:2, n:2, w:1.4, hot:[2], c:'only', label:'$βσ^2_{t-1}$'},
          {type:'line', data:sl(R.s2f), x0, s:3, n:3, w:1.7, label:'$σ^2_t$'},
          {type:'hline', y:R.lr, s:4, n:4, text:'longo prazo'},
          {type:'vline', x:T - 1 + R.hl, s:4, n:4, hot:[4], text:'meia-vida', a:'end'},
          {type:'line', data:[R.s2f[T - 1], ...R.fs2], x0:T - 1, s:5, n:5, w:2.3, hot:[5]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\alpha+\\hat\\beta$', v:R.P, dec:3, s:4},
        {label:'meia-vida', v:R.hl, dec:1, suf:' d', s:4},
        {label:'$\\bar\\sigma$', v:Math.sqrt(R.lr), dec:2, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   EGARCH(1,1) com comparação GJR — alavancagem e curva de impacto
   =================================================================== */
LAB.add({
  id:'egarch', ord:30, tipo:'econ', fam:'vol', apps:['financas'], topics:['asymmetric_garch'],
  name:'EGARCH e GJR — o efeito alavancagem',
  title:'EGARCH(1,1) de Nelson: magnitude e sinal do choque padronizado entram separados na log-variância; a curva de impacto de notícias mostra a assimetria',
  oque:'O EGARCH modela $\\ln\\sigma_t^2$, o que dispensa restrições de positividade, e separa o efeito de **magnitude** $\\alpha(|z|-\\mathbb E|z|)$ do efeito de **sinal** $\\gamma z$. Com $\\gamma<0$, quedas elevam mais a volatilidade que altas do mesmo tamanho.',
  quando:'Índices e carteiras de ações, crédito e qualquer ativo em que más notícias aumentam o risco mais que boas notícias; VaR logo após quedas.',
  limite:'Assimetria fraca ou de sinal trocado em câmbio e algumas *commodities*; mais parâmetros e verossimilhança menos regular que a do GARCH.',
  exec:'real',
  execNote:'Retornos diários sintéticos de um EGARCH(1,1) com $\\beta=0{,}97$, $\\alpha=0{,}14$ e $\\gamma=-0{,}10$. Três modelos são <b>estimados</b> aqui por máxima verossimilhança gaussiana (grade e busca por padrões): EGARCH, GJR-GARCH e o GARCH simétrico. As curvas de impacto usam a variância defasada no nível amostral.',
  summary:'O choque padronizado se divide em dois ramos: magnitude e sinal. Na log-variância, com memória $\\beta$, o sinal negativo pesa mais; a curva de impacto de notícias deixa de ser simétrica, e o GJR confirma o mesmo desenho.',
  run(){
    const N = 700, burn = 200, wv = 0, bv = .97, av = .14, gv = -.10, mu0 = .04, c = Math.sqrt(2 / Math.PI), r = M.rng(13);
    let ls = 0, zp = 0; const ret = [];
    for (let t = 0; t < N + burn; t++){ ls = wv + bv * ls + av * (Math.abs(zp) - c) + gv * zp; zp = M.randn(r); if (t >= burn) ret.push(mu0 + Math.exp(ls / 2) * zp); }
    const mu = M.mean(ret), e = ret.map(v => v - mu), e2 = e.map(sq), s2u = M.mean(e2), su = Math.sqrt(s2u), T = N;
    const nllE = (w, b, a, g) => {
      if (Math.abs(b) >= .9995 || a < -.2) return Infinity;
      let l = Math.log(s2u), L = 0;
      for (let t = 1; t < T; t++){ const z = e[t - 1] / Math.exp(l / 2); l = w + b * l + a * (Math.abs(z) - c) + g * z; if (l > 12) return Infinity; L += l + e2[t] / Math.exp(l); }
      return .5 * L;
    };
    const nllG = (w, a, g, b) => {
      if (!(w > 0) || a < 0 || a + g < 0 || b < 0 || a + b + g / 2 >= .9995) return Infinity;
      let s = s2u, L = 0; for (let t = 1; t < T; t++){ s = w + (a + (e[t - 1] < 0 ? g : 0)) * e2[t - 1] + b * s; L += Math.log(s) + e2[t] / s; }
      return .5 * L;
    };
    const nllS = (w, a, b) => nllG(w, a, 0, b);
    let bE = {f:Infinity}, bG = {f:Infinity}, bS = {f:Infinity};
    for (const b of [.9, .94, .97, .99]) for (const a of [.05, .1, .15, .2]) for (const g of [-.15, -.1, -.05, 0]){ const x = [(1 - b) * Math.log(s2u), b, a, g], f = nllE(...x); if (f < bE.f) bE = {f, x}; }
    for (const a of [0, .02, .05, .08]) for (const g of [0, .05, .1, .15, .2]) for (const b of [.8, .85, .9, .94]){ const P = a + b + g / 2; if (P >= .99) continue; const x = [s2u * (1 - P), a, g, b], f = nllG(...x); if (f < bG.f) bG = {f, x}; }
    for (const a of [.02, .05, .08, .12]) for (const b of [.8, .85, .9, .94]){ const x = [s2u * (1 - a - b), a, b], f = nllS(...x); if (f < bS.f) bS = {f, x}; }
    const oE = search(x => nllE(...x), bE.x, [.01, .01, .02, .02]), oG = search(x => nllG(...x), bG.x, [.01, .01, .02, .01]), oS = search(x => nllS(...x), bS.x, [.01, .01, .01]);
    const [w, b, a, g] = oE.x, [gw, ga, gg, gb] = oG.x, [sw, sa, sb] = oS.x, K2 = .5 * (T - 1) * Math.log(2 * Math.PI);
    const LE = -oE.f - K2, LG = -oG.f - K2, LS = -oS.f - K2;
    const ls2 = [Math.log(s2u)], zz = [0];
    for (let t = 1; t < T; t++){ const z = e[t - 1] / Math.exp(ls2[t - 1] / 2); zz.push(z); ls2.push(w + b * ls2[t - 1] + a * (Math.abs(z) - c) + g * z); }
    const sf = ls2.map(v => Math.exp(v / 2));
    const base = w + b * Math.log(s2u);
    const nicE = x => Math.exp(base + a * (Math.abs(x / su) - c) + g * x / su), nicM = x => Math.exp(base + a * (Math.abs(x / su) - c));
    const nicG = x => gw + (ga + (x < 0 ? gg : 0)) * x * x + gb * s2u, nicS = x => sw + sa * x * x + sb * s2u;
    const xs = Array.from({length:81}, (_, i) => -4 + i * .1);
    const ratio = nicE(-2) / nicE(2), ratioG = nicG(-2) / nicG(2);
    const tl = T - 1, zT = e[tl] / sf[tl];
    return {N, T, ret, mu, e, s2u, su, c, w, b, a, g, gw, ga, gg, gb, sw, sa, sb, LE, LG, LS, sf, zz, zT, ls2, xs,
      nE:xs.map(nicE), nM:xs.map(nicM), nG:xs.map(nicG), nS:xs.map(nicS), ratio, ratioG, e2m:nicE(-2), e2p:nicE(2)};
  },
  steps:[
    {t:'Choque padronizado', d:'$z_{t-1}=\\varepsilon_{t-1}/\\sigma_{t-1}$', cap:'O choque de ontem é dividido pela volatilidade de ontem. O resultado z é comparável entre dias calmos e turbulentos: é a notícia medida em desvios-padrão.',
     live:R => `z_T=\\varepsilon_T/\\hat\\sigma_T=${tn(R.e[R.T - 1], 2)}/${tn(R.sf[R.T - 1], 2)}=${tn(R.zT, 2)}`},
    {t:'Magnitude', d:'$\\alpha(|z|-\\mathbb E|z|)$', cap:'O primeiro ramo mede o tamanho da notícia, sem o sinal: |z| menos a sua média √(2/π) ≈ 0,80. Notícias maiores que o normal elevam a log-variância; menores, reduzem.',
     live:R => `\\hat\\alpha\\,(|z_T|-0{,}798)=${tn(R.a, 3)}\\cdot(${tn(Math.abs(R.zT), 2)}-0{,}798)=${tn(R.a * (Math.abs(R.zT) - R.c), 3)}`},
    {t:'Sinal', d:'alavancagem $\\gamma z$', cap:'O segundo ramo é linear em z. Com γ < 0, uma queda soma e uma alta subtrai: é o efeito alavancagem. Na curva de impacto, o ramo esquerdo sobe mais que o direito.',
     live:R => `\\hat\\gamma=${tn(R.g, 3)}\\;\\Rightarrow\\;\\hat\\gamma z=${tn(R.g * -2, 2)}\\text{ se }z=-2,\\;\\; ${tn(R.g * 2, 2)}\\text{ se }z=+2`},
    {t:'Memória em log', d:'$\\beta\\ln\\sigma_{t-1}^2$ e MV', cap:'A log-variância de ontem volta pelo laço com peso β; a exponencial garante σ² > 0 sem restringir os parâmetros. Os quatro parâmetros saem da máxima verossimilhança.',
     live:R => `\\hat\\omega=${tn(R.w, 3)},\\;\\hat\\beta=${tn(R.b, 3)},\\;\\hat\\alpha=${tn(R.a, 3)},\\;\\hat\\gamma=${tn(R.g, 3)},\\;\\ell=${tn(R.LE, 1)}`},
    {t:'Curva de impacto', d:'*news impact curve*', cap:'A curva de impacto de notícias fixa o passado no nível médio e varia só o choque de ontem. GARCH: parábola simétrica. GJR: parábola com ramo negativo mais íngreme. EGARCH: exponencial assimétrica.',
     live:R => `\\dfrac{\\sigma^2(\\varepsilon=-2)}{\\sigma^2(\\varepsilon=+2)}=${tn(R.ratio, 2)}\\;(\\text{EGARCH}),\\;\\;${tn(R.ratioG, 2)}\\;(\\text{GJR}),\\;\\;1\\;(\\text{GARCH})`}
  ],
  live:R => `\\hat\\gamma=${tn(R.g, 3)}\\quad\\sigma^2(-2)/\\sigma^2(+2)=${tn(R.ratio, 2)}\\quad\\ell_{\\text{EGARCH}}-\\ell_{\\text{GARCH}}=${tn(R.LE - R.LS, 1)}`,
  formula:[
    [[0, 'z_{t-1}=\\varepsilon_{t-1}/\\sigma_{t-1}'], '\\qquad', [3, '\\ln\\sigma_t^2=\\omega+\\beta\\ln\\sigma_{t-1}^2'], '+', [1, '\\alpha\\big(|z_{t-1}|-\\sqrt{2/\\pi}\\big)'], '+', [2, '\\gamma\\,z_{t-1}']],
    [[4, '\\text{GJR: }\\sigma_t^2=\\omega+\\big(\\alpha+\\gamma\\,\\mathbf 1\\{\\varepsilon_{t-1}<0\\}\\big)\\varepsilon_{t-1}^2+\\beta\\sigma_{t-1}^2']]
  ],
  diagram(K, R){
    const T = R.T, ew = R.e.slice(T - 150), ab = ew.map(Math.abs), sw = R.sf.slice(T - 150), hb = Math.max(...ab);
    const nb = {x:548, y:178, w:110, h:70}, lo = 0, hi = Math.max(...R.nE, ...R.nS) * 1.04;
    const cut = a => a.filter((_, i) => i % 2 === 0);
    return `
      ${K.txt(58, 68, 'choques $ε_{t-1}$', {c:'t1', s:0})}
      ${K.box({x:10, y:76, w:96, h:68, s:0, n:0})}
      ${K.spark({x:16, y:84, w:84, h:52, data:ew, s:0, n:0})}
      ${K.edge([[106, 110], [124, 110]], {s:0})}
      ${K.op({x:136, y:110, t:'÷', s:0, n:0})}
      ${K.edge([[148, 110], [170, 110]], {s:0, n:0, hot:[0, 1, 2]})}
      ${K.txt(160, 102, '$z$', {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.edge([[424, 222], [424, 250], [306, 250]], {s:0, dash:true})}
      ${K.box({x:250, y:238, w:56, h:24, t:'exp(½·)', s:0, n:0, badge:false, rx:6})}
      ${K.edge([[250, 250], [136, 250], [136, 122]], {s:0, dash:true, lbl:'$σ_{t-1}$', lp:[196, 242]})}
      ${K.circle(170, 110, 2.8, {c:'solid', s:1, n:1})}
      ${K.edge([[170, 110], [170, 56], [188, 56]], {s:1})}
      ${card({x:188, y:34, w:84, h:44, t:'|z| − E|z|', sub:'magnitude', s:1, n:1})}
      ${K.edge([[272, 56], [288, 56]], {s:1})}
      ${card({x:288, y:36, w:40, h:40, t:'$α$', sub:nf(R.a, 2), s:1, n:1, badge:false})}
      ${K.edge([[328, 56], [364, 56], [364, 98]], {s:1})}
      ${K.box({x:288, y:94, w:40, h:32, t:'$ω$', s:1, n:1, badge:false})}
      ${K.edge([[328, 110], [352, 110]], {s:1})}
      ${K.op({x:364, y:110, t:'Σ', s:1, n:1})}
      ${K.edge([[170, 110], [170, 164], [188, 164]], {s:2})}
      ${card({x:188, y:142, w:84, h:44, t:'$z$', sub:'sinal', s:2, n:2})}
      ${K.edge([[272, 164], [288, 164]], {s:2})}
      ${card({x:288, y:144, w:40, h:40, t:'$γ$', sub:nf(R.g, 2), s:2, n:2, badge:false})}
      ${K.edge([[328, 164], [364, 164], [364, 122]], {s:2})}
      ${K.edge([[376, 110], [412, 110]], {s:3})}
      ${K.op({x:424, y:110, t:'+', s:3, n:3})}
      ${K.edge([[436, 110], [478, 110]], {s:3, lbl:'ln $σ^2_t$', lp:[468, 102]})}
      ${K.circle(458, 110, 2.8, {c:'solid', s:3, n:3})}
      ${K.edge([[458, 110], [458, 209], [443, 209]], {s:3})}
      ${K.delay({x:405, y:196, t:'$z^{-1}$', s:3, n:3})}
      ${K.edge([[424, 196], [424, 170]], {s:3})}
      ${card({x:402, y:134, w:44, h:36, t:'$β$', sub:nf(R.b, 2), s:3, n:3, badge:false})}
      ${K.edge([[424, 134], [424, 122]], {s:3})}
      ${K.box({x:478, y:96, w:40, h:28, t:'exp', s:3, n:3, badge:false, rx:6})}
      ${K.edge([[518, 110], [536, 110]], {s:3})}
      ${K.box({x:536, y:76, w:134, h:68, s:3, n:3})}
      ${K.bars({x:544, y:84, w:118, h:52, data:ab, lo:0, hi:hb, s:3, n:0, hot:[], gap:.35})}
      ${K.spark({x:544, y:84, w:118, h:52, data:sw, lo:0, hi:hb, s:3, n:3, w2:1.8})}
      ${K.txt(603, 68, '$σ_t$ estimada', {c:'t1', s:3})}
      ${K.box({x:536, y:14, w:134, h:36, sub:[`MV: ℓ = ${nf(R.LE, 1)}`, `γ = ${nf(R.g, 3)} · β = ${nf(R.b, 3)}`], s:3, n:3, badge:false})}
      ${K.edge([[603, 144], [603, 162]], {s:4, dash:true, flow:false})}
      ${K.box({x:536, y:162, w:134, h:114, s:4, n:4})}
      ${K.line(f1(nb.x + nb.w / 2), nb.y, f1(nb.x + nb.w / 2), nb.y + nb.h, {c:'dsh', s:4})}
      ${K.curve(K.sv(cut(R.nS), {...nb, lo, hi}), {s:4, n:0, c:'thin', dash:true, hot:[]})}
      ${K.curve(K.sv(cut(R.nE), {...nb, lo, hi}), {s:4, n:4})}
      ${K.txt(nb.x, 262, '−4', {c:'tm', s:4})}${K.txt(nb.x + nb.w / 2, 262, '$ε_{t-1}$', {c:'tm', s:4})}${K.txt(nb.x + nb.w, 262, '+4', {c:'tm', s:4})}
      ${K.txt(nb.x + 4, nb.y + 6, 'queda', {c:'tmb', a:'start', s:4, n:4, hot:[4]})}
      ${K.txt(nb.x + nb.w, nb.y + 6, 'alta', {c:'tm', a:'end', s:4})}
      ${K.txt(56, 172, 'GJR estimado', {c:'t1', s:4})}
      ${K.box({x:10, y:180, w:96, h:54, sub:[`α = ${nf(R.ga, 3)}`, `γ = ${nf(R.gg, 3)}`, `β = ${nf(R.gb, 3)}`], s:4, n:4, badge:false})}`;
  },
  chart(R){
    const n = 300, x0 = R.T - n, X = v => (v + 4) / 8 * (n - 1);
    const map = a => a.map((v, i) => [X(R.xs[i]), v]);
    return {
      W:520, H:300, x:[0, n - 1], xlabel:'painel inferior: choque de ontem $ε_{t-1}$ (%)',
      xticks:[-4, -2, 0, 2, 4].map(v => [X(v), v > 0 ? '+' + v : String(v).replace('-', '−')]),
      panels:[
        {h:.5, ylabel:'retornos (%) · últimos 300 dias', layers:[
          {type:'band', lo:R.sf.slice(x0).map(v => R.mu - 2 * v), hi:R.sf.slice(x0).map(v => R.mu + 2 * v), s:3, n:3, op:.2, label:'$±2σ_t$ EGARCH'},
          {type:'bars', data:R.ret.slice(x0), s:0, n:0, col:GREY, wf:.75, label:'retorno'}
        ]},
        {h:.5, ylabel:'curva de impacto: $σ^2_t$', layers:[
          {type:'vline', x:X(0), s:1, n:0, c:'ghost'},
          {type:'line', pts:map(R.nM), s:1, n:1, w:1.8, hot:[1], c:'only'},
          {type:'line', pts:map(R.nS), s:4, n:0, w:1.6, dash:true, c:'ghost', col:'#5f6b77', label:'GARCH'},
          {type:'line', pts:map(R.nG), s:4, n:5, w:1.8, label:'GJR'},
          {type:'line', pts:map(R.nE), s:2, n:4, w:2.6, hot:[2, 4], label:'EGARCH'},
          {type:'pt', x:X(-2), y:R.e2m, s:4, n:4, text:`−2 → ${nf(R.e2m, 2)}`, a:'end'},
          {type:'pt', x:X(2), y:R.e2p, s:4, n:4, text:`+2 → ${nf(R.e2p, 2)}`}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\gamma$', v:R.g, dec:3, s:2},
        {label:'$\\hat\\beta$', v:R.b, dec:3, s:3},
        {label:'razão −2/+2', v:R.ratio, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   HAR-RV — Corsi (2009)
   =================================================================== */
LAB.add({
  id:'har', ord:40, tipo:'econ', fam:'vol', apps:['financas'], topics:['realized_vol'],
  name:'HAR-RV — volatilidade realizada em três horizontes',
  title:'HAR de Corsi: a variância realizada de amanhã como regressão linear nas médias diária, semanal e mensal',
  oque:'Com dados intradiários, a variância do dia vira observável: $RV_t=\\sum_j r_{t,j}^2$. O HAR a prevê com uma regressão linear em três médias de horizontes diferentes, uma cascata que imita a memória longa da volatilidade.',
  quando:'Ativos líquidos com dados de alta frequência (5 minutos): previsão diária de volatilidade para risco, *hedge* e precificação; é o benchmark de previsão de volatilidade realizada.',
  limite:'Ruído de microestrutura e saltos contaminam a RV; em níveis, a regressão é sensível a picos. Versões em log, com *bipower variation* ou HARQ tratam esses problemas.',
  exec:'real',
  execNote:'A variância integrada diária segue uma cascata sintética de memória longa; cada pregão tem <b>78 retornos de 5 minutos</b> com padrão intradiário em U, e a RV é calculada somando os quadrados. A regressão HAR é estimada por OLS em 500 dias; os 60 finais são previstos um passo à frente com coeficientes fixos.',
  summary:'Os 78 retornos de cada pregão viram uma variância realizada; a cascata de médias de 1, 5 e 22 dias resume memórias curta, média e longa; quatro coeficientes de OLS bastam para prever amanhã melhor que repetir hoje.',
  run(){
    const N = 560, T = 500, burn = 80, nI = 78, r = M.rng(7);
    const u = Array.from({length:nI}, (_, j) => 1 + 1.1 * sq((j - 38.5) / 38.5)), um = M.mean(u), uw = u.map(v => v / um);
    const x = [];
    for (let t = 0; t < N + burn; t++){
      if (t < 22){ x.push(.3 * M.randn(r)); continue; }
      const w5 = M.mean(x.slice(t - 5, t)), m22 = M.mean(x.slice(t - 22, t));
      x.push(.45 * x[t - 1] + .33 * w5 + .19 * m22 + .16 * M.randn(r));
    }
    const IV = x.slice(burn).map(v => Math.exp(v - .2)), RV = [], intra = [];
    IV.forEach((iv, t) => { let s = 0; const day = []; for (let j = 0; j < nI; j++){ const rj = Math.sqrt(iv * uw[j] / nI) * M.randn(r); s += rj * rj; if (t === T - 1) day.push(rj); } RV.push(s); if (day.length) intra.push(...day); });
    const avg = (t, k) => M.mean(RV.slice(t - k + 1, t + 1));
    const RW = RV.map((_, t) => t >= 4 ? avg(t, 5) : null), RM = RV.map((_, t) => t >= 21 ? avg(t, 22) : null);
    const X = [], Y = []; for (let t = 21; t < T - 1; t++){ X.push([1, RV[t], RW[t], RM[t]]); Y.push(RV[t + 1]); }
    const b = M.ols(X, Y), my = M.mean(Y); let sr = 0, stt = 0; Y.forEach((v, i) => { sr += sq(v - M.dot(X[i], b)); stt += sq(v - my); });
    const R2 = 1 - sr / stt;
    const fit = RV.map((_, t) => t >= 22 && t < T ? M.dot(b, [1, RV[t - 1], RW[t - 1], RM[t - 1]]) : null);
    const fc = [], nv = []; for (let t = T; t < N; t++){ fc.push(M.dot(b, [1, RV[t - 1], RW[t - 1], RM[t - 1]])); nv.push(RV[t - 1]); }
    const test = RV.slice(T), mse = (a, f) => M.mean(a.map((v, i) => sq(v - f[i]))), ql = (a, f) => M.mean(a.map((v, i) => v / f[i] - Math.log(v / f[i]) - 1));
    const mseH = mse(test, fc), mseN = mse(test, nv), qlH = ql(test, fc), qlN = ql(test, nv);
    const acfRV = acfv(RV.slice(0, T), 30);
    return {N, T, nI, IV, RV, RW, RM, intra, b, R2, fit, fc, nv, test, mseH, mseN, qlH, qlN, acfRV, f1:fc[0]};
  },
  steps:[
    {t:'Variância realizada', d:'$RV_t=\\sum_j r_{t,j}^2$', cap:'Os 78 retornos de 5 minutos do pregão, elevados ao quadrado e somados, dão a variância realizada do dia: uma medida quase direta da variância integrada, que no GARCH era latente.',
     live:R => `RV_T=\\textstyle\\sum_{j=1}^{78}r_{T,j}^2=${tn(R.RV[R.T - 1], 3)}\\quad(\\text{variância integrada }${tn(R.IV[R.T - 1], 3)})`},
    {t:'Cascata de horizontes', d:'1, 5 e 22 dias', cap:'A ACF da RV decai devagar: memória longa. O HAR a aproxima com três médias móveis (o dia, a semana de 5 pregões e o mês de 22), como agentes que operam em horizontes diferentes.',
     live:R => `RV_T=${tn(R.RV[R.T - 1], 3)},\\;\\;RV_T^{(w)}=${tn(R.RW[R.T - 1], 3)},\\;\\;RV_T^{(m)}=${tn(R.RM[R.T - 1], 3)}`},
    {t:'OLS', d:'$\\hat\\beta=(X\'X)^{-1}X\'y$', cap:'Uma regressão linear comum de RVₜ₊₁ nas três médias estima os quatro coeficientes. Sem otimização numérica: é a razão da popularidade do HAR.',
     live:R => `\\hat\\beta_0=${tn(R.b[0], 3)},\\;\\hat\\beta_d=${tn(R.b[1], 2)},\\;\\hat\\beta_w=${tn(R.b[2], 2)},\\;\\hat\\beta_m=${tn(R.b[3], 2)},\\;R^2=${tn(R.R2, 2)}`},
    {t:'Previsão', d:'$\\widehat{RV}_{t+1}$ um passo', cap:'Com os coeficientes fixos, cada dia do teste é previsto com as médias até a véspera. A previsão acompanha os regimes sem perseguir cada pico.',
     live:R => `\\widehat{RV}_{T+1}=${tn(R.b[0], 3)}+${tn(R.b[1], 2)}\\cdot${tn(R.RV[R.T - 1], 2)}+${tn(R.b[2], 2)}\\cdot${tn(R.RW[R.T - 1], 2)}+${tn(R.b[3], 2)}\\cdot${tn(R.RM[R.T - 1], 2)}=${tn(R.f1, 3)}`},
    {t:'Avaliação', d:'contra o ingênuo', cap:'A régua é repetir a RV de hoje (passeio aleatório). O HAR reduz o erro quadrático e a perda QLIKE, a mais adequada para variâncias medidas com ruído.',
     live:R => `\\tfrac{\\text{MSE}_{HAR}}{\\text{MSE}_{ingênuo}}=${tn(R.mseH / R.mseN, 2)},\\quad\\text{QLIKE}:\\;${tn(R.qlH, 3)}\\;\\text{vs}\\;${tn(R.qlN, 3)}`}
  ],
  live:R => `R^2=${tn(R.R2, 2)}\\quad\\hat\\beta_d+\\hat\\beta_w+\\hat\\beta_m=${tn(R.b[1] + R.b[2] + R.b[3], 2)}\\quad\\text{MSE}\\;${tn(100 * (1 - R.mseH / R.mseN), 0)}\\%\\text{ menor que o ingênuo}`,
  formula:[
    [[0, 'RV_t=\\textstyle\\sum_{j=1}^{78}r_{t,j}^2'], '\\qquad', [1, 'RV_t^{(w)}=\\tfrac15\\textstyle\\sum_{i=0}^{4}RV_{t-i},\\;\\;RV_t^{(m)}=\\tfrac1{22}\\textstyle\\sum_{i=0}^{21}RV_{t-i}']],
    [[3, 'RV_{t+1}'], '=', [2, '\\beta_0+\\beta_d RV_t+\\beta_w RV_t^{(w)}+\\beta_m RV_t^{(m)}'], '+u_{t+1}', '\\qquad', [4, 'L=\\tfrac{RV}{\\hat h}-\\ln\\tfrac{RV}{\\hat h}-1']]
  ],
  diagram(K, R){
    const T = R.T, win = 90, rows = [[70, 'diária', '$RV_t$', R.RV], [150, 'semanal', 'média 5 dias', R.RW], [230, 'mensal', 'média 22 dias', R.RM]];
    const lo = 0, hi = M.quantile(R.RV.slice(T - win, T), .97) * 1.1;
    const gl = [['$β_d$', R.b[1]], ['$β_w$', R.b[2]], ['$β_m$', R.b[3]]];
    const ob = {x:524, y:136, w:138, h:56}, olo = 0, ohi = Math.max(...R.test, ...R.fc) * 1.05;
    return `
      ${K.txt(66, 20, 'retornos de 5 min', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:112, h:84, s:0, n:0})}
      ${K.bars({x:16, y:36, w:100, h:68, data:R.intra, signed:true, s:0, n:0, gap:.2})}
      ${K.txt(66, 126, 'pregão T · 78 retornos', {c:'tm', s:0})}
      ${K.edge([[122, 70], [142, 70]], {s:0})}
      ${K.op({x:156, y:70, r:14, t:'Σr²', fs:11, s:0, n:0})}
      ${K.edge([[170, 70], [206, 70]], {s:0, n:0, hot:[0, 1], lbl:'$RV_t$', lp:[184, 62]})}
      ${K.circle(190, 70, 2.8, {c:'solid', s:1, n:1})}
      ${K.edge([[190, 70], [190, 150], [206, 150]], {s:1})}
      ${K.edge([[190, 150], [190, 230], [206, 230]], {s:1})}
      ${rows.map(([y, t, sub, data], i) => `
        ${K.box({x:206, y:y - 28, w:150, h:56, s:1, n:1, badge:i === 0})}
        ${K.txt(214, y - 6, t, {c:'t1', a:'start', s:1})}
        ${K.txt(214, y + 11, sub, {c:'tm', a:'start', s:1})}
        ${K.spark({x:290, y:y - 20, w:58, h:40, data:data.slice(T - win, T), lo, hi, s:1, n:1})}
        ${K.edge([[356, y], [376, y]], {s:2})}
        ${K.box({x:376, y:y - 16, w:44, h:32, t:gl[i][0], s:2, n:2, badge:i === 0})}
        ${K.txt(i === 1 ? 438 : 444, y - 6, nf(gl[i][1], 2), {c:'tmb', s:2, n:2, hot:[2]})}`).join('')}
      ${K.edge([[420, 70], [468, 70], [468, 138]], {s:2})}
      ${K.edge([[420, 150], [456, 150]], {s:2})}
      ${K.edge([[420, 230], [468, 230], [468, 162]], {s:2})}
      ${K.op({x:468, y:150, t:'Σ', s:2, n:2})}
      ${K.txt(484, 178, '$+β_0$', {c:'tm', a:'start', s:2})}
      ${K.edge([[480, 150], [516, 150]], {s:3})}
      ${card({x:516, y:24, w:154, h:66, t:'OLS', sub:[`$R^2$ = ${nf(R.R2, 2)}`, `soma dos β = ${nf(R.b[1] + R.b[2] + R.b[3], 2)}`], s:2, n:2})}
      ${K.edge([[516, 40], [398, 40], [398, 54]], {s:2, dash:true, flow:false})}
      ${K.box({x:516, y:116, w:154, h:94, s:3, n:3})}
      ${K.txt(593, 132, 'previsão × RV do teste', {c:'tc', s:3, n:3})}
      ${K.spark({...ob, data:R.test, lo:olo, hi:ohi, s:3, n:0, hot:[]})}
      ${K.curve(K.sv(R.fc, {...ob, lo:olo, hi:ohi}), {s:3, n:3})}
      ${K.edge([[593, 210], [593, 230]], {s:4, dash:true, flow:false})}
      ${card({x:516, y:230, w:154, h:52, t:`MSE ${nf(100 * (1 - R.mseH / R.mseN), 0)}% menor`, sub:`QLIKE ${nf(R.qlH, 3)} vs ${nf(R.qlN, 3)}`, s:4, n:4})}
      ${K.txt(93, 160, 'ACF de $RV_t$: memória longa', {c:'t1', s:1})}
      ${K.box({x:10, y:168, w:166, h:86, s:1, n:1, badge:false})}
      ${K.bars({x:18, y:176, w:150, h:62, data:R.acfRV, lo:0, hi:1, s:1, n:1, gap:.3})}
      ${K.txt(22, 250, '1', {c:'tm', s:1})}${K.txt(93, 250, 'defasagem', {c:'tm', s:1})}${K.txt(164, 250, '30', {c:'tm', s:1})}
      ${K.txt(93, 276, `ρ₁ = ${nf(R.acfRV[0], 2)} · ρ₂₂ = ${nf(R.acfRV[21], 2)}`, {c:'tmb', s:1, n:1, hot:[1]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 120, sl = a => a.slice(x0, T), cap = M.quantile(R.RV.slice(x0), .985) * 1.15;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'dia',
      origin:{x:T - .5, label:'origem T', s:3},
      panels:[
        {h:.62, ylabel:'variância realizada', y:[0, cap], layers:[
          {type:'line', data:sl(R.IV), x0, s:0, n:0, dash:true, c:'ghost', col:'#5f6b77', w:1.2, label:'integrada (oculta)'},
          {type:'line', data:sl(R.RV), x0, s:0, n:0, c:'obs', w:1.3, label:'$RV_t$'},
          {type:'line', data:sl(R.fit), x0, s:2, n:2, w:1.4, hot:[2], label:'ajuste HAR'},
          {type:'dots', data:R.test, x0:T, s:3, c:'obs', r:1.9},
          {type:'line', data:R.nv, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', w:1.3, label:'ingênuo'},
          {type:'line', data:R.fc, x0:T, s:3, n:3, w:2.3, hot:[3], label:'previsão'},
          {type:'scan', data:R.fc, x0:T, s:3, n:3}
        ]},
        {h:.38, ylabel:'cascata: 1, 5 e 22 dias', layers:[
          {type:'bars', data:R.RV.slice(x0).map(v => Math.min(v, cap)), x0, s:1, col:'#aab4be', wf:.7},
          {type:'line', data:R.RW.slice(x0), x0, s:1, n:1, w:1.5, label:'$RV^{(w)}$'},
          {type:'line', data:R.RM.slice(x0), x0, s:1, n:5, w:2, label:'$RV^{(m)}$'}
        ]}
      ],
      readouts:[
        {label:'$R^2$', v:R.R2, dec:2, s:2},
        {label:'MSE / ingênuo', v:R.mseH / R.mseN, dec:2, s:4},
        {label:'QLIKE', v:R.qlH, dec:3, s:4}
      ]
    };
  }
});

/* ===================================================================
   Volatilidade estocástica — log-variância latente AR(1)
   =================================================================== */
LAB.add({
  id:'sv', ord:50, tipo:'econ', fam:'vol', apps:['financas'], topics:['stoch_vol'],
  name:'Volatilidade estocástica — a variância como estado latente',
  title:'SV canônico: a log-variância é um AR(1) com choque próprio; Kalman sobre ln r² estima os parâmetros e um filtro de partículas reconstrói o estado',
  oque:'A log-variância $h_t$ é um estado latente que evolui como AR(1) com seu próprio choque $\\eta_t$; o retorno é $r_t=e^{h_t/2}\\varepsilon_t$. Diferente do GARCH, a variância não é função determinística do passado.',
  quando:'Quando a volatilidade tem choques próprios (notícias que mudam o risco sem mover o preço), em finanças quantitativas e como ponte para modelos de precificação em tempo contínuo (Heston).',
  limite:'Verossimilhança sem forma fechada: exige filtros de partículas, MCMC ou aproximações (QML via Kalman, que é ineficiente). Mais lento e mais difícil de estimar que o GARCH.',
  exec:'real',
  execNote:'Retornos sintéticos de um SV com $\\phi=0{,}97$ e $\\sigma_\\eta=0{,}20$. Os parâmetros são <b>estimados</b> por quase-verossimilhança: filtro de Kalman sobre $\\ln r_t^2$ (grade e busca por padrões). Com eles, um <b>filtro de partículas</b> bootstrap com 500 partículas estima $h_t$; a trajetória verdadeira, conhecida só porque os dados são sintéticos, serve de gabarito.',
  summary:'O estado latente evolui por um AR(1) com choque próprio; a observação o mistura com ruído forte. Kalman sobre ln r² estima os parâmetros; o filtro de partículas propaga, pondera e reamostra 500 hipóteses para reconstruir a volatilidade e prevê-la.',
  run(){
    const N = 600, H = 30, T = N - H, mu0 = 0, ph0 = .97, se0 = .20, r = M.rng(17);
    let h = mu0 + se0 / Math.sqrt(1 - ph0 * ph0) * M.randn(r); const hT = [], ret = [];
    for (let t = 0; t < N; t++){ if (t) h = mu0 + ph0 * (h - mu0) + se0 * M.randn(r); hT.push(h); ret.push(Math.exp(h / 2) * M.randn(r)); }
    const tr = ret.slice(0, T), y = tr.map(v => Math.log(Math.max(v * v, 1e-8))), C = -1.2704, Rv = Math.PI * Math.PI / 2;
    const kal = (mu, ph, se, keep) => {
      if (Math.abs(ph) >= .999 || se <= .005) return keep ? null : Infinity;
      let a = mu, P = se * se / (1 - ph * ph), L = 0; const out = keep ? [] : null;
      for (let t = 0; t < T; t++){
        if (t){ a = mu + ph * (a - mu); P = ph * ph * P + se * se; }
        const v = y[t] - C - a, F = P + Rv, Kg = P / F; L += Math.log(F) + v * v / F; a += Kg * v; P *= 1 - Kg;
        if (keep) out.push(a);
      }
      return keep ? out : .5 * L;
    };
    const muG = M.mean(y) - C; let best = {f:Infinity};
    for (let i = 0; i < 24; i++) for (let j = 0; j < 20; j++){ const ph = .8 + i * .008, se = .05 + j * .025, f = kal(muG, ph, se); if (f < best.f) best = {f, x:[muG, ph, se]}; }
    const opt = search(x => kal(...x), best.x, [.05, .005, .01]);
    const [mu, ph, se] = opt.x, hK = kal(mu, ph, se, true);
    /* filtro de partículas bootstrap */
    const P = 500, rp = M.rng(5), s0 = se / Math.sqrt(1 - ph * ph);
    let pt = new Float64Array(P), nw = new Float64Array(P); const wt = new Float64Array(P);
    for (let k = 0; k < P; k++) pt[k] = mu + s0 * M.randn(rp);
    const hM = [], hS = [], cloud = []; let ess = 0;
    for (let t = 0; t < T; t++){
      if (t) for (let k = 0; k < P; k++) pt[k] = mu + ph * (pt[k] - mu) + se * M.randn(rp);
      const r2 = tr[t] * tr[t]; let mx = -Infinity;
      for (let k = 0; k < P; k++){ wt[k] = -pt[k] / 2 - r2 / (2 * Math.exp(pt[k])); if (wt[k] > mx) mx = wt[k]; }
      let sw = 0; for (let k = 0; k < P; k++){ wt[k] = Math.exp(wt[k] - mx); sw += wt[k]; }
      let m = 0, w2 = 0; for (let k = 0; k < P; k++){ wt[k] /= sw; m += wt[k] * pt[k]; w2 += wt[k] * wt[k]; }
      let s = 0; for (let k = 0; k < P; k++) s += wt[k] * sq(pt[k] - m);
      hM.push(m); hS.push(Math.sqrt(s)); ess = 1 / w2;
      if (t >= T - 14) cloud.push(Array.from({length:22}, (_, k) => [pt[k], wt[k] * P]));
      const u0 = rp() / P; let c = wt[0], i = 0;
      for (let k = 0; k < P; k++){ const uu = u0 + k / P; while (uu > c && i < P - 1){ i++; c += wt[i]; } nw[k] = pt[i]; }
      [pt, nw] = [nw, pt];
    }
    const sF = hM.map(v => Math.exp(v / 2)), sTr = hT.slice(0, T).map(v => Math.exp(v / 2));
    const cs = (a, b) => { const ma = M.mean(a), mb = M.mean(b); let x = 0, ya = 0, yb = 0; a.forEach((v, i) => { x += (v - ma) * (b[i] - mb); ya += sq(v - ma); yb += sq(b[i] - mb); }); return x / Math.sqrt(ya * yb); };
    const corr = cs(sF, sTr), corrK = cs(hK.map(v => Math.exp(v / 2)), sTr);
    const fh = Array.from({length:H}, (_, k) => mu + Math.pow(ph, k + 1) * (hM[T - 1] - mu)), fs = fh.map(v => Math.exp(v / 2));
    const test = ret.slice(T), kurt = M.mean(tr.map(v => v ** 4)) / sq(M.mean(tr.map(sq)));
    const kTheo = 3 * Math.exp(se * se / (1 - ph * ph));
    return {N, H, T, ret, hT, y, mu, ph, se, hK, hM, hS, sF, corr, corrK, fh, fs, test, kurt, kTheo, ess, P, cloud, LL:-opt.f - .5 * T * Math.log(2 * Math.PI)};
  },
  steps:[
    {t:'Observação', d:'$y_t=\\ln r_t^2$', cap:'O retorno é a volatilidade vezes um choque normal. Tomando ln r², o produto vira soma: y = h + ln ε², com ruído de média −1,27 e variância π²/2. É um sinal fraco enterrado em muito ruído.',
     live:R => `r_T=${tn(R.ret[R.T - 1], 2)}\\%\\;\\Rightarrow\\;y_T=\\ln r_T^2=${tn(R.y[R.T - 1], 2)},\\;\\;\\operatorname{Var}(\\ln\\varepsilon^2)=\\pi^2/2=4{,}93`},
    {t:'Estado latente', d:'$h_t$ segue um AR(1)', cap:'A log-variância tem dinâmica própria: volta à média μ com persistência φ e recebe um choque η a cada dia. É esse choque extra que diferencia o SV do GARCH e engorda as caudas.',
     live:R => `\\text{curtose de }r:\\;${tn(R.kurt, 1)}\\quad\\text{teórica }3e^{\\sigma_\\eta^2/(1-\\phi^2)}=${tn(R.kTheo, 1)}`},
    {t:'Kalman sobre ln r²', d:'quase-verossimilhança', cap:'Tratando ln ε² como se fosse normal, o modelo vira linear e gaussiano: o filtro de Kalman calcula a verossimilhança e estima μ, φ e σ_η. É rápido, mas ineficiente, porque ln ε² é muito assimétrico.',
     live:R => `\\hat\\mu=${tn(R.mu, 2)},\\;\\hat\\phi=${tn(R.ph, 3)},\\;\\hat\\sigma_\\eta=${tn(R.se, 3)},\\;\\ell_{QML}=${tn(R.LL, 1)}`},
    {t:'Filtro de partículas', d:'propaga, pondera, reamostra', cap:'500 hipóteses para h avançam pelo AR(1); cada uma recebe peso pela densidade exata do retorno, N(0, eʰ); as de peso alto são replicadas. A média ponderada estima h com a verossimilhança verdadeira.',
     live:R => `P=${R.P},\\;\\text{ESS}_T=${tn(R.ess, 0)},\\;\\hat h_T=${tn(R.hM[R.T - 1], 2)}\\pm${tn(R.hS[R.T - 1], 2)}\\;(\\text{verdadeiro }${tn(R.hT[R.T - 1], 2)})`},
    {t:'Volatilidade e previsão', d:'$\\hat\\sigma_t=e^{\\hat h_t/2}$', cap:'A volatilidade filtrada acompanha a verdadeira; a previsão de h reverte à média μ na taxa φ, e a banda de ±2σ se ajusta a esse caminho.',
     live:R => `\\operatorname{corr}(\\hat\\sigma_t,\\sigma_t)=${tn(R.corr, 2)}\\;(\\text{Kalman }${tn(R.corrK, 2)}),\\;\\;\\hat\\sigma_{T+1}=${tn(R.fs[0], 2)}\\%\\to e^{\\hat\\mu/2}=${tn(Math.exp(R.mu / 2), 2)}\\%`}
  ],
  live:R => `\\hat\\phi=${tn(R.ph, 3)}\\quad\\hat\\sigma_\\eta=${tn(R.se, 3)}\\quad\\operatorname{corr}(\\hat\\sigma_t,\\sigma_t)=${tn(R.corr, 2)}\\quad\\text{ESS}_T=${tn(R.ess, 0)}`,
  formula:[
    [[0, 'r_t=e^{h_t/2}\\varepsilon_t,\\;\\; y_t=\\ln r_t^2=h_t+\\ln\\varepsilon_t^2'], '\\qquad', [1, 'h_t=\\mu+\\phi(h_{t-1}-\\mu)+\\sigma_\\eta\\eta_t']],
    [[2, '\\ln\\varepsilon_t^2\\approx N(-1{,}27;\\,\\pi^2/2)\\Rightarrow\\text{Kalman}'], '\\quad', [3, 'w_t^{(i)}\\propto N\\big(r_t;0,e^{h_t^{(i)}}\\big)'], '\\quad', [4, '\\hat\\sigma_t=e^{\\hat h_t/2}']]
  ],
  diagram(K, R){
    const T = R.T, win = 150, hT = R.hT.slice(T - win, T), hM = R.hM.slice(T - win, T), lo = Math.min(...hT, ...hM), hi = Math.max(...hT, ...hM);
    const flat = R.cloud.flat(), clo = Math.min(...flat.map(p => p[0])), chi = Math.max(...flat.map(p => p[0]));
    const cy = v => f1(166 - (v - clo) / ((chi - clo) || 1) * 120), cx = i => 500 + i * 11.4;
    const means = R.hM.slice(T - 14).map(v => clamp(v, clo, chi));
    const sF = R.sF.slice(T - win), sT = R.hT.slice(T - win, T).map(v => Math.exp(v / 2)), slo = 0, shi = Math.max(...sF, ...sT) * 1.05;
    return `
      ${K.txt(12, 16, 'ESTADO LATENTE', {c:'th', a:'start', s:1})}
      ${card({x:12, y:44, w:56, h:40, t:'$η_t$', sub:'N(0, 1)', s:1, n:1, badge:false})}
      ${K.edge([[68, 64], [90, 64]], {s:1})}
      ${K.box({x:90, y:48, w:44, h:32, t:'$σ_η$', s:1, n:1})}
      ${K.edge([[134, 64], [176, 64]], {s:1})}
      ${K.op({x:188, y:64, t:'+', s:1, n:1})}
      ${K.box({x:160, y:18, w:56, h:22, t:'μ(1−φ)', s:1, n:1, badge:false, rx:5})}
      ${K.edge([[188, 40], [188, 52]], {s:1})}
      ${K.edge([[200, 64], [300, 64]], {s:1, n:1, hot:[1, 2, 3], lbl:'$h_t$', lp:[244, 56]})}
      ${K.circle(286, 64, 2.8, {c:'solid', s:1, n:1})}
      ${K.edge([[286, 64], [286, 118], [266, 118]], {s:1})}
      ${K.delay({x:228, y:105, t:'$z^{-1}$', s:1, n:1})}
      ${K.edge([[228, 118], [206, 118]], {s:1})}
      ${K.box({x:170, y:102, w:36, h:32, t:'$φ$', s:1, n:1, badge:false})}
      ${K.edge([[188, 102], [188, 76]], {s:1})}
      ${K.txt(370, 26, '$h_t$ verdadeiro (oculto)', {c:'t2', s:1})}
      ${K.box({x:300, y:34, w:140, h:60, s:1, n:1, badge:false, c:'ghost'})}
      ${K.spark({x:308, y:40, w:124, h:48, data:hT, lo, hi, s:1, n:1})}
      ${K.edge([[330, 94], [330, 149], [210, 149]], {s:1})}
      ${K.box({x:166, y:136, w:44, h:26, t:'$e^{h/2}$', s:1, n:1, badge:false, rx:5})}
      ${K.edge([[188, 162], [188, 194]], {s:1, lbl:'$σ_t$', lp:[200, 182], la:'start'})}
      ${K.txt(12, 170, 'OBSERVAÇÃO', {c:'th', a:'start', s:0})}
      ${card({x:12, y:186, w:56, h:40, t:'$ε_t$', sub:'N(0, 1)', s:0, n:0})}
      ${K.edge([[68, 206], [176, 206]], {s:0})}
      ${K.op({x:188, y:206, t:'×', s:0, n:0})}
      ${K.edge([[200, 206], [244, 206]], {s:0, lbl:'$r_t$', lp:[222, 198]})}
      ${K.box({x:244, y:192, w:52, h:28, t:'ln r²', s:0, n:0, badge:false, rx:6})}
      ${K.edge([[296, 206], [346, 206]], {s:0, n:0, hot:[0, 2], lbl:'$y_t$', lp:[321, 198]})}
      ${card({x:346, y:174, w:100, h:64, t:'Kalman (QML)', sub:[`$φ$ = ${nf(R.ph, 3)}`, `$σ_η$ = ${nf(R.se, 3)}`], s:2, n:2})}
      ${K.txt(96, 250, `retornos: curtose ${nf(R.kurt, 1)}`, {c:'tm', s:0})}
      ${K.spark({x:20, y:258, w:150, h:30, data:R.ret.slice(T - win, T), s:0, n:0})}
      ${K.edge([[446, 206], [462, 206], [462, 120], [478, 120]], {s:3, lbl:'$μ, φ, σ_η$', lp:[458, 160], la:'end'})}
      ${K.txt(574, 20, `filtro de partículas · P = ${R.P}`, {c:'t1', s:3})}
      ${K.box({x:478, y:28, w:192, h:162, s:3, n:3})}
      ${R.cloud.map((col, i) => col.map(([v, w]) => K.circle(f1(cx(i)), cy(v), f1(clamp(.9 + 1.5 * Math.sqrt(w), .9, 4.2)), {s:3, n:3, style:`fill:var(--bc);fill-opacity:${clamp(.12 + .22 * w, .12, .8).toFixed(2)};stroke:none`})).join('')).join('')}
      ${K.curve('M' + means.map((v, i) => f1(cx(i)) + ' ' + cy(v)).join('L'), {s:3, n:3})}
      ${K.txt(574, 182, 'últimos 14 dias · raio ∝ peso', {c:'tm', s:3})}
      ${K.edge([[650, 190], [650, 222]], {s:4})}
      ${K.txt(560, 213, '$σ_t$ filtrada × verdadeira', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:478, y:222, w:192, h:66, s:4, n:4})}
      ${K.spark({x:486, y:230, w:176, h:50, data:sT, lo:slo, hi:shi, s:4, n:0, hot:[], c:'ghost'})}
      ${K.spark({x:486, y:230, w:176, h:50, data:sF, lo:slo, hi:shi, s:4, n:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 200, sl = a => a.slice(x0, T);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'dia',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.5, ylabel:'retorno (%)', layers:[
          {type:'band', lo:sl(R.sF).map(v => -2 * v), hi:sl(R.sF).map(v => 2 * v), x0, s:4, n:4, op:.2, label:'$±2σ_t$ filtrada'},
          {type:'bars', data:sl(R.ret), x0, s:0, n:0, col:GREY, wf:.75, label:'retorno'},
          {type:'band', lo:R.fs.map(v => -2 * v), hi:R.fs.map(v => 2 * v), x0:T, s:4, n:4, op:.24},
          {type:'bars', data:R.test, x0:T, s:4, n:4, col:INK, wf:.75}
        ]},
        {h:.5, ylabel:'log-variância $h_t$', layers:[
          {type:'line', data:sl(R.hT), x0, s:1, n:0, dash:true, c:'ghost', col:INK, w:1.3, label:'verdadeiro'},
          {type:'line', data:sl(R.hK), x0, s:2, n:2, w:1.3, hot:[2], label:'Kalman'},
          {type:'band', lo:sl(R.hM).map((v, i) => v - 1.28 * R.hS[x0 + i]), hi:sl(R.hM).map((v, i) => v + 1.28 * R.hS[x0 + i]), x0, s:3, n:3, op:.18},
          {type:'line', data:sl(R.hM), x0, s:3, n:3, w:2, hot:[3], label:'partículas'},
          {type:'hline', y:R.mu, s:4, n:4, text:'$μ$'},
          {type:'line', data:[R.hM[T - 1], ...R.fh], x0:T - 1, s:4, n:4, w:2.2, hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\phi$', v:R.ph, dec:3, s:2},
        {label:'$\\hat\\sigma_\\eta$', v:R.se, dec:3, s:2},
        {label:'corr com $\\sigma_t$', v:R.corr, dec:2, s:4}
      ]
    };
  }
});

/* =====================================================================
   FAMÍLIA sys · SISTEMAS MULTIVARIADOS
   ===================================================================== */

/* ---------- álgebra pequena ---------- */
const eye = n => Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => +(i === j)));
const mT = A => A[0].map((_, j) => A.map(r => r[j]));
const mmul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
const madd = (A, B) => A.map((r, i) => r.map((v, j) => v + B[i][j]));
const mvec = (A, x) => A.map(r => M.dot(r, x));
const minv = A => mT(eye(A.length).map(e => M.solve(A, e)));
function chol(S){
  const n = S.length, L = S.map(r => r.map(() => 0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++){ let s = S[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; }
  return L;
}
const corr = (a, b) => { const ma = M.mean(a), mb = M.mean(b); let x = 0, ya = 0, yb = 0; a.forEach((v, i) => { x += (v - ma) * (b[i] - mb); ya += sq(v - ma); yb += sq(b[i] - mb); }); return x / Math.sqrt(ya * yb); };
const rmse = (a, b) => Math.sqrt(M.mean(a.map((v, i) => sq(v - b[i]))));
/* autovalores e autovetores de matriz simétrica (Jacobi), em ordem decrescente */
function eigSym(S){
  const n = S.length, A = S.map(r => r.slice()), V = eye(n);
  for (let sw = 0; sw < 80; sw++){
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += sq(A[i][j]);
    if (off < 1e-16) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++){
      if (Math.abs(A[p][q]) < 1e-15) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++){ const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++){ const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++){ const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  const idx = A.map((_, i) => i).sort((a, b) => A[b][b] - A[a][a]);
  return {val:idx.map(i => A[i][i]), vec:idx.map(i => V.map(r => r[i]))};
}
/* raízes de polinômio mônico (Durand-Kerner, aritmética complexa) */
function roots(c){
  const n = c.length - 1, cm = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cd = (a, b) => { const d = b[0] * b[0] + b[1] * b[1] || 1e-30; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const ev = z => c.reduce((acc, k) => { const m = cm(acc, z); return [m[0] + k, m[1]]; }, [0, 0]);
  let z = Array.from({length:n}, (_, i) => { let w = [1, 0]; for (let k = 0; k <= i; k++) w = cm(w, [.4, .9]); return w; });
  for (let it = 0; it < 300; it++){
    z = z.map((zi, i) => { let den = [1, 0]; z.forEach((zj, j) => { if (j !== i) den = cm(den, [zi[0] - zj[0], zi[1] - zj[1]]); }); const q = cd(ev(zi), den); return [zi[0] - q[0], zi[1] - q[1]]; });
  }
  return z;
}
/* OLS equação a equação de um VAR(p) com constante: devolve {B:[eq][1+k*p], U:resíduos, X} */
function varOLS(Y, p, t0, t1){
  const k = Y[0].length, X = [], idx = [];
  for (let t = t0; t < t1; t++){ const row = [1]; for (let l = 1; l <= p; l++) row.push(...Y[t - l]); X.push(row); idx.push(t); }
  const B = Array.from({length:k}, (_, i) => M.ols(X, idx.map(t => Y[t][i])));
  const U = idx.map((t, r) => B.map((b, i) => Y[t][i] - M.dot(b, X[r])));
  return {B, U, X, idx};
}
const covU = U => { const n = U.length, k = U[0].length; return Array.from({length:k}, (_, i) => Array.from({length:k}, (_, j) => M.sum(U.map(u => u[i] * u[j])) / n)); };
const det2 = S => S[0][0] * S[1][1] - S[0][1] * S[1][0];
const mtex = (A, d = 2) => `\\begin{bmatrix}${A.map(r => r.map(v => tn(v, d)).join('&')).join('\\\\')}\\end{bmatrix}`;
/* matriz 2×2 desenhada como grade com os números (cor = |valor|) */
function mat2(K, x, y, A, o){
  const cw = o.cw || 36, ch = o.ch || 26, mx = o.max || Math.max(...A.flat().map(Math.abs)) || 1;
  const vals = A.map(r => r.map(v => Math.abs(v) / mx * .82));
  let s = K.grid({x, y, vals, cw, ch, s:o.s, n:o.n});
  A.forEach((r, i) => r.forEach((v, j) => { const dark = Math.abs(v) / mx * .82 > .5; s += K.txt(f1(x + j * cw + (cw - 1.4) / 2), f1(y + i * ch + ch / 2 + 3), nf(v, 2), {c:'tm', s:o.s, n:o.n, style:dark ? 'fill:#fff;font-weight:700' : 'fill:#14202b;font-weight:600'}); }));
  return s;
}

/* ===================================================================
   VAR(2) bivariado
   =================================================================== */
LAB.add({
  id:'var', ord:10, tipo:'econ', fam:'sys', apps:['macro'], topics:['var'],
  name:'VAR — o sistema autorregressivo vetorial',
  title:'VAR(p) bivariado: cada série regredida nas defasagens de todas; ordem por BIC, OLS equação a equação, estabilidade e previsão conjunta',
  oque:'O vetor $\\mathbf y_t$ é explicado pelas suas próprias defasagens: $\\mathbf y_t=\\mathbf c+A_1\\mathbf y_{t-1}+\\dots+A_p\\mathbf y_{t-p}+\\mathbf u_t$. Cada equação é uma regressão comum, e as matrizes $A_i$ carregam as interações entre as séries.',
  quando:'Poucos indicadores macro que se influenciam mutuamente (atividade, inflação, juros, câmbio), previsão conjunta e ponto de partida para causalidade de Granger, impulso-resposta e SVAR.',
  limite:'O número de parâmetros cresce com $k^2p$: com muitas séries ou defasagens o VAR sobreajusta (aí entram BVAR e fatores). Exige séries estacionárias ou tratamento de cointegração.',
  exec:'real',
  execNote:'Duas séries trimestrais sintéticas (hiato de atividade e inflação) geradas por um VAR(2) estável. A ordem é <b>escolhida</b> por BIC entre 1 e 4, os coeficientes são <b>estimados</b> por OLS equação a equação em 148 trimestres, as raízes da companheira são calculadas por Durand-Kerner e os 12 trimestres finais são previstos com intervalos de 95% analíticos.',
  summary:'As duas séries entram como um vetor; duas linhas de atraso e as matrizes $\\hat A_1,\\hat A_2$ estimadas por OLS formam o sistema; as raízes dentro do círculo unitário garantem estabilidade, e a previsão realimenta o próprio sistema.',
  run(){
    const N = 160, H = 12, T = N - H, burn = 100, r = M.rng(23), mu = [1.5, 4.5];
    const A1 = [[.50, -.18], [.22, .48]], A2 = [[.22, .04], [-.06, .24]], P0 = chol([[.50, .10], [.10, .22]]);
    let d1 = [0, 0], d2 = [0, 0]; const Y = [];
    for (let t = 0; t < N + burn; t++){
      const e = [M.randn(r), M.randn(r)], u = mvec(P0, e), d = [0, 1].map(i => M.dot(A1[i], d1) + M.dot(A2[i], d2) + u[i]);
      d2 = d1; d1 = d; if (t >= burn) Y.push([mu[0] + d[0], mu[1] + d[1]]);
    }
    const bic = [1, 2, 3, 4].map(p => { const f = varOLS(Y, p, 4, T), S = covU(f.U), n = f.U.length; return Math.log(det2(S)) + p * 4 * Math.log(n) / n; });
    const p = bic.indexOf(Math.min(...bic)) + 1, P = 2;
    const fit = varOLS(Y, P, P, T), B = fit.B, Su = covU(fit.U);
    const Ah1 = B.map(b => [b[1], b[2]]), Ah2 = B.map(b => [b[3], b[4]]), c = B.map(b => b[0]);
    const cu = Su[0][1] / Math.sqrt(Su[0][0] * Su[1][1]);
    const a = Ah1, b = Ah2;
    const poly = [1, -(a[0][0] + a[1][1]), a[0][0] * a[1][1] - b[0][0] - b[1][1] - a[0][1] * a[1][0], a[0][0] * b[1][1] + a[1][1] * b[0][0] - a[0][1] * b[1][0] - b[0][1] * a[1][0], b[0][0] * b[1][1] - b[0][1] * b[1][0]];
    const lam = roots(poly), mods = lam.map(z => Math.hypot(z[0], z[1])), maxL = Math.max(...mods);
    const muL = M.solve(madd(eye(2), madd(Ah1, Ah2).map(r => r.map(v => -v))), c);
    const fitted = Y.map((_, t) => t >= P && t < T ? [0, 1].map(i => M.dot(B[i], [1, ...Y[t - 1], ...Y[t - 2]])) : null);
    const ext = Y.slice(0, T).map(v => v.slice()), fc = [];
    for (let h = 0; h < H; h++){ const t = T + h, v = [0, 1].map(i => M.dot(B[i], [1, ...ext[t - 1], ...ext[t - 2]])); ext.push(v); fc.push(v); }
    const Phi = [eye(2)]; for (let i = 1; i < H; i++){ let S = mmul(Phi[i - 1], Ah1); if (i >= 2) S = madd(S, mmul(Phi[i - 2], Ah2)); Phi.push(S); }
    const sdh = []; let acc = [[0, 0], [0, 0]];
    for (let h = 0; h < H; h++){ acc = madd(acc, mmul(mmul(Phi[h], Su), mT(Phi[h]))); sdh.push([Math.sqrt(acc[0][0]), Math.sqrt(acc[1][1])]); }
    const test = Y.slice(T), rm = i => rmse(test.map(v => v[i]), fc.map(v => v[i])), rn = i => rmse(test.map(v => v[i]), test.map(() => Y[T - 1][i]));
    const rel = (rm(0) / rn(0) + rm(1) / rn(1)) / 2;
    const s = i => Y.map(v => v[i]);
    return {N, H, T, Y, y1:s(0), y2:s(1), bic, p, Ah1, Ah2, c, Su, cu, lam, mods, maxL, muL, fitted, fc, sdh, rel, r1:rm(0), r2:rm(1),
      m1:M.mean(s(0).slice(0, T)), m2:M.mean(s(1).slice(0, T)), cy:corr(s(0).slice(0, T), s(1).slice(0, T))};
  },
  steps:[
    {t:'Vetor de séries', d:'$\\mathbf y_t=(y_{1t},y_{2t})\'$', cap:'Hiato de atividade e inflação entram juntos, como um vetor. Nenhuma das duas é tratada como exógena: o sistema é simétrico.',
     live:R => `\\bar y_1=${tn(R.m1, 2)},\\;\\;\\bar y_2=${tn(R.m2, 2)},\\;\\;\\operatorname{corr}(y_1,y_2)=${tn(R.cy, 2)}`},
    {t:'Ordem por BIC', d:'$p=1,\\dots,4$', cap:'Para cada ordem p, o VAR é ajustado e o BIC pesa o ajuste (ln|Σ̂ᵤ|) contra o número de parâmetros. A menor barra define quantas linhas de atraso o sistema terá.',
     live:R => `\\text{BIC}(p)=${R.bic.map(v => tn(v, 3)).join(';\\;')}\\;\\Rightarrow\\;\\hat p=${R.p}`},
    {t:'OLS equação a equação', d:'$\\hat A_1,\\hat A_2$', cap:'Com os mesmos regressores em todas as equações, OLS equação por equação é eficiente. Os elementos fora da diagonal medem como uma série responde à defasagem da outra.',
     live:R => `\\hat A_1=${mtex(R.Ah1)},\\;\\;\\hat A_2=${mtex(R.Ah2)}`},
    {t:'Estabilidade', d:'raízes da companheira', cap:'O VAR(2) vira um VAR(1) de dimensão 4 (forma companheira). Se todas as raízes ficam dentro do círculo unitário, choques se dissipam e existe uma média de longo prazo.',
     live:R => `|\\lambda|=${R.mods.slice().sort((x, y) => y - x).map(v => tn(v, 3)).join(',\\,')}\\;\\Rightarrow\\;\\max|\\lambda|=${tn(R.maxL, 3)}<1,\\;\\;\\boldsymbol\\mu=(${tn(R.muL[0], 2)};\\,${tn(R.muL[1], 2)})`},
    {t:'Previsão conjunta', d:'realimentação iterada', cap:'A previsão de um passo volta para dentro do sistema como se fosse dado e gera a seguinte. Os intervalos somam Φᵢ Σᵤ Φᵢ′: a incerteza de uma série contamina a outra.',
     live:R => `\\hat{\\mathbf y}_{T+1}=(${tn(R.fc[0][0], 2)};\\,${tn(R.fc[0][1], 2)}),\\;\\;\\hat{\\mathbf y}_{T+12}=(${tn(R.fc[11][0], 2)};\\,${tn(R.fc[11][1], 2)})`}
  ],
  live:R => `\\hat p=${R.p}\\quad\\max|\\lambda|=${tn(R.maxL, 3)}\\quad\\text{RMSE}_{VAR}/\\text{RMSE}_{ingênuo}=${tn(R.rel, 2)}`,
  formula:[
    [[0, '\\mathbf y_t'], '=', '\\mathbf c+', [2, 'A_1\\mathbf y_{t-1}+A_2\\mathbf y_{t-2}'], '+\\mathbf u_t', '\\qquad', [1, '\\hat p=\\arg\\min_p\\,\\ln|\\hat\\Sigma_u(p)|+\\tfrac{pk^2\\ln T}{T}']],
    [[3, '\\det(\\lambda^2 I-\\lambda A_1-A_2)=0,\\;|\\lambda_i|<1'], '\\qquad', [4, '\\Sigma_y(h)=\\textstyle\\sum_{i<h}\\Phi_i\\Sigma_u\\Phi_i\'']]
  ],
  diagram(K, R){
    const T = R.T, win = 60, cx = 615, cy = 82, rad = 40;
    const bmin = Math.min(...R.bic), bmax = Math.max(...R.bic), bh = v => 10 + (v - bmin) / ((bmax - bmin) || 1) * 40;
    const hist = 16, fb1 = {x:448, y:186, w:212, h:40}, fb2 = {x:448, y:240, w:212, h:40};
    const mini = (i, fb) => {
      const hv = R.Y.slice(T - hist, T).map(v => v[i]), fv = R.fc.map(v => v[i]), lo = R.fc.map((v, h) => v[i] - 1.96 * R.sdh[h][i]), hi = R.fc.map((v, h) => v[i] + 1.96 * R.sdh[h][i]);
      const vlo = Math.min(...hv, ...lo), vhi = Math.max(...hv, ...hi), split = fb.x + fb.w * hist / (hist + R.H);
      const hb = {x:fb.x, y:fb.y, w:split - fb.x, h:fb.h, lo:vlo, hi:vhi}, ff = {x:split, y:fb.y, w:fb.x + fb.w - split, h:fb.h, lo:vlo, hi:vhi};
      return `${K.spark({...hb, data:hv, s:4, n:0, hot:[]})}${bandSvg(lo, hi, ff, 4, 4, .22)}${K.curve(K.sv(fv, ff), {s:4, n:4})}${K.line(f1(split), fb.y - 2, f1(split), fb.y + fb.h + 2, {c:'dsh', s:4})}`;
    };
    return `
      ${K.txt(62, 22, 'hiato $y_1$', {c:'t1', s:0})}
      ${K.box({x:10, y:30, w:104, h:56, s:0, n:0})}
      ${K.spark({x:16, y:36, w:92, h:44, data:R.y1.slice(T - win, T), s:0, n:0})}
      ${K.txt(62, 128, 'inflação $y_2$', {c:'t1', s:0})}
      ${K.box({x:10, y:136, w:104, h:56, s:0, n:0, badge:false})}
      ${K.spark({x:16, y:142, w:92, h:44, data:R.y2.slice(T - win, T), s:0, n:0})}
      ${K.edge([[114, 58], [132, 58]], {s:0})}${K.edge([[114, 164], [132, 164]], {s:0})}
      ${K.rect(132, 42, 8, 138, {c:'solid', s:0, n:0, rx:2})}
      ${K.edge([[140, 111], [160, 111]], {s:0, n:0, hot:[0, 1], lbl:'$y_t$', lp:[150, 103]})}
      ${K.delay({x:160, y:98, t:'$z^{-1}$', s:1, n:1})}
      ${K.edge([[198, 111], [216, 111]], {s:1})}
      ${K.circle(216, 111, 2.8, {c:'solid', s:1, n:1})}
      ${K.edge([[216, 111], [216, 66], [246, 66]], {s:1, lbl:'$y_{t-1}$', lp:[230, 58]})}
      ${K.edge([[216, 111], [216, 144]], {s:1})}
      ${K.delay({x:197, y:144, t:'$z^{-1}$', s:1, n:1})}
      ${K.edge([[216, 170], [216, 206], [246, 206]], {s:1, lbl:'$y_{t-2}$', lp:[230, 198]})}
      ${K.txt(291, 20, 'OLS equação a equação', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.box({x:246, y:28, w:90, h:76, s:2, n:2})}
      ${K.txt(291, 44, '$A_1$', {c:'t1', s:2})}
      ${mat2(K, 256, 50, R.Ah1, {cw:36, ch:24, s:2, n:2, max:.6})}
      ${K.box({x:246, y:168, w:90, h:76, s:2, n:2, badge:false})}
      ${K.txt(291, 184, '$A_2$', {c:'t1', s:2})}
      ${mat2(K, 256, 190, R.Ah2, {cw:36, ch:24, s:2, n:2, max:.6})}
      ${K.edge([[336, 66], [380, 66], [380, 122]], {s:2})}
      ${K.edge([[336, 206], [380, 206], [380, 150]], {s:2})}
      ${card({x:262, y:117, w:70, h:38, t:'$c + u_t$', sub:`corr $u$ = ${nf(R.cu, 2)}`, s:2, n:2, badge:false})}
      ${K.edge([[332, 136], [366, 136]], {s:2})}
      ${K.op({x:380, y:136, r:14, t:'Σ', s:2, n:2})}
      ${K.edge([[394, 136], [424, 136], [424, 233], [440, 233]], {s:4, lbl:'$ŷ_{T+h}$', lp:[409, 128]})}
      ${K.circle(408, 136, 2.8, {c:'solid', s:4, n:4})}
      ${K.edge([[408, 136], [408, 266], [179, 266], [179, 124]], {s:4, dash:true, lbl:'previsão realimenta o sistema', lp:[294, 282]})}
      ${K.txt(495, 20, 'ordem: BIC($p$)', {c:'t1', s:1})}
      ${K.box({x:440, y:28, w:110, h:96, s:1, n:1})}
      ${R.bic.map((v, i) => K.rect(456 + i * 22, f1(100 - bh(v)), 14, f1(bh(v)), {c:i + 1 === R.p ? 'solid' : '', s:1, n:1, rx:2})).join('')}
      ${R.bic.map((v, i) => K.txt(463 + i * 22, 114, String(i + 1), {c:i + 1 === R.p ? 'tmb' : 'tm', s:1, n:1})).join('')}
      ${K.txt(615, 20, 'raízes e círculo unitário', {c:'t1', s:3})}
      ${K.box({x:560, y:28, w:110, h:128, s:3, n:3})}
      ${K.line(cx - rad - 6, cy, cx + rad + 6, cy, {s:3})}${K.line(cx, cy - rad - 6, cx, cy + rad + 6, {s:3})}
      ${K.circle(cx, cy, rad, {s:3, n:3, style:'fill:none;stroke:#9aa6b2;stroke-dasharray:3 3'})}
      ${R.lam.map(z => K.circle(f1(cx + z[0] * rad), f1(cy - z[1] * rad), 3.4, {c:'solid', s:3, n:3})).join('')}
      ${K.txt(cx, 148, `máx |λ| = ${nf(R.maxL, 3)}`, {c:'tmb', s:3, n:3, hot:[3]})}
      ${K.txt(554, 178, 'previsão conjunta · 95%', {c:'t1', s:4})}
      ${K.box({x:440, y:184, w:230, h:100, s:4, n:4})}
      ${mini(0, fb1)}${mini(1, fb2)}
      ${K.txt(452, 197, '$y_1$', {c:'tm', a:'start', s:4})}${K.txt(452, 251, '$y_2$', {c:'tm', a:'start', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 40, sl = (a, i) => a.slice(x0, T).map(v => v ? v[i] : null);
    const pan = (i, lbl) => ({h:.5, ylabel:lbl, layers:[
      {type:'line', data:R.Y.slice(x0, T).map(v => v[i]), x0, s:0, n:0, c:'obs', w:1.6, label:i ? null : 'observado'},
      {type:'region', from:T - 2.5, to:T - .5, s:1, n:1, hot:[1], c:'only', text:i ? 'p = 2' : null},
      {type:'line', data:sl(R.fitted, i), x0, s:2, n:2, w:1.3, hot:[2], label:i ? null : 'ajuste 1 passo'},
      {type:'hline', y:R.muL[i], s:3, n:3, label:i ? null : 'média de longo prazo'},
      {type:'band', lo:R.fc.map((v, h) => v[i] - 1.96 * R.sdh[h][i]), hi:R.fc.map((v, h) => v[i] + 1.96 * R.sdh[h][i]), x0:T, s:4, n:4, op:.18, label:i ? null : '95%'},
      {type:'dots', data:R.Y.slice(T).map(v => v[i]), x0:T, s:4, c:'obs', r:2.2, label:i ? null : 'real'},
      {type:'line', data:R.fc.map(v => v[i]), x0:T, s:4, n:4, w:2.3, hot:[4], label:i ? null : 'previsão VAR'},
      {type:'scan', data:R.fc.map(v => v[i]), x0:T, s:4, n:4}
    ]});
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'trimestre',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[pan(0, 'hiato $y_1$ (%)'), pan(1, 'inflação $y_2$ (%)')],
      readouts:[
        {label:'$\\hat p$', v:R.p, dec:0, s:1},
        {label:'máx $|\\lambda|$', v:R.maxL, dec:3, s:3},
        {label:'RMSE / ingênuo', v:R.rel, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   VECM — cointegração e correção de erros
   =================================================================== */
LAB.add({
  id:'vecm', ord:20, tipo:'econ', fam:'sys', apps:['macro', 'financas'], topics:['vecm', 'cointegration'],
  name:'VECM — cointegração e correção de erros',
  title:'Duas séries I(1) presas por um equilíbrio de longo prazo: o desvio de ontem puxa cada uma de volta, com velocidade α',
  oque:'Duas séries que vagam como passeios aleatórios podem manter uma combinação linear estacionária $\\hat u_t=y_t-c-\\beta x_t$ (cointegração). O VECM escreve as variações como reação a esse desvio: $\\Delta\\mathbf y_t=\\alpha\\,\\hat u_{t-1}+\\Gamma\\Delta\\mathbf y_{t-1}+\\mathbf e_t$.',
  quando:'Pares com elo econômico de longo prazo: juros longos e curtos, preços à vista e futuros, consumo e renda, câmbio e diferencial de preços. Previsões que respeitam o equilíbrio em horizontes longos.',
  limite:'Exige confirmar a cointegração (Engle-Granger, Johansen) e escolher o posto; com quebras estruturais o equilíbrio muda e o modelo passa a puxar para o lugar errado.',
  exec:'real',
  execNote:'Juros longo e curto mensais sintéticos, cointegrados com $\\beta=1$ e prêmio de 1,5 p.p.; velocidades verdadeiras $\\alpha_y=-0{,}08$ e $\\alpha_x=0{,}04$. A origem é o mês de maior desequilíbrio no fim da amostra. Tudo é <b>estimado</b> aqui: Engle-Granger por OLS, ADF nos resíduos, VECM por OLS e intervalos de 80% por 400 simulações de Monte Carlo.',
  summary:'O desvio do equilíbrio é calculado com $\\hat\\beta$; cada série reage a ele com a sua velocidade $\\hat\\alpha$, e as variações integradas reconstroem os níveis. Na previsão, o fio elástico que as une as reconecta.',
  run(){
    const r = M.rng(19), Nmax = 260, c0 = 1.5, b0 = 1, ay = -.08, ax = .04, g = .2;
    const S = chol([[.06, .03], [.03, .06]]);
    let x = 10, y = 11.5, dxp = 0; const X0 = [], Y0 = [], Z0 = [];
    for (let t = 0; t < Nmax; t++){
      const z = y - c0 - b0 * x, e = mvec(S, [M.randn(r), M.randn(r)]);
      const dy = ay * z + g * dxp + e[0], dx = ax * z + e[1];
      y += dy; x += dx; dxp = dx; X0.push(x); Y0.push(y); Z0.push(y - c0 - b0 * x);
    }
    let T = 190; for (let t = 190; t < 216; t++) if (Math.abs(Z0[t]) > Math.abs(Z0[T])) T = t;
    T += 1; const H = 24, N = T + H, yv = Y0.slice(0, N), xv = X0.slice(0, N);
    const eg = M.ols(xv.slice(0, T).map(v => [1, v]), yv.slice(0, T)), ch = eg[0], bh = eg[1];
    const u = yv.map((v, t) => v - ch - bh * xv[t]);
    const rows = [], dep = []; for (let t = 2; t < T; t++){ rows.push([u[t - 1], u[t - 1] - u[t - 2]]); dep.push(u[t] - u[t - 1]); }
    const adf = M.ols(rows, dep), res = dep.map((v, i) => v - M.dot(adf, rows[i])), s2 = M.sum(res.map(sq)) / (res.length - 2);
    const A = [[0, 0], [0, 0]]; rows.forEach(rw => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) A[i][j] += rw[i] * rw[j]; });
    const tADF = adf[0] / Math.sqrt(s2 * minv(A)[0][0]);
    const rhoL = v => { const X = [], Y = []; for (let t = 1; t < T; t++){ X.push([1, v[t - 1]]); Y.push(v[t]); } return M.ols(X, Y)[1]; };
    const XX = [], DY = [], DX = [];
    for (let t = 2; t < T; t++){ XX.push([1, u[t - 1], yv[t - 1] - yv[t - 2], xv[t - 1] - xv[t - 2]]); DY.push(yv[t] - yv[t - 1]); DX.push(xv[t] - xv[t - 1]); }
    const by = M.ols(XX, DY), bx = M.ols(XX, DX);
    const ey = DY.map((v, i) => v - M.dot(by, XX[i])), ex = DX.map((v, i) => v - M.dot(bx, XX[i]));
    const Se = chol([[M.mean(ey.map(sq)), M.mean(ey.map((v, i) => v * ex[i]))], [M.mean(ey.map((v, i) => v * ex[i])), M.mean(ex.map(sq))]]);
    const path = (rng) => {
      let ya = yv[T - 1], yb = yv[T - 2], xa = xv[T - 1], xb = xv[T - 2]; const Py = [], Px = [];
      for (let h = 0; h < H; h++){
        const z = ya - ch - bh * xa, reg = [1, z, ya - yb, xa - xb], e = rng ? mvec(Se, [M.randn(rng), M.randn(rng)]) : [0, 0];
        const ny = ya + M.dot(by, reg) + e[0], nx = xa + M.dot(bx, reg) + e[1];
        yb = ya; xb = xa; ya = ny; xa = nx; Py.push(ny); Px.push(nx);
      }
      return {Py, Px};
    };
    const fc = path(null), rs = M.rng(77), sims = Array.from({length:400}, () => path(rs));
    const q = (arr, p) => Array.from({length:H}, (_, h) => M.quantile(arr.map(s => s[h]), p));
    const SY = sims.map(s => s.Py), SX = sims.map(s => s.Px);
    const fu = fc.Py.map((v, h) => v - ch - bh * fc.Px[h]);
    const rho = 1 + by[1] - bh * bx[1], hl = Math.log(.5) / Math.log(rho);
    const corrU = u.slice(1, T).map((v, t) => by[1] * u[t]);
    const gamC = yv.map((v, t) => t < 2 ? 0 : by[2] * (yv[t - 1] - yv[t - 2]) + by[3] * (xv[t - 1] - xv[t - 2]));
    return {N, T, H, yv, xv, ch, bh, u, tADF, rhoY:rhoL(yv), rhoX:rhoL(xv), by, bx, fc, fu, rho, hl, corrU, gamC,
      yLo:q(SY, .1), yHi:q(SY, .9), xLo:q(SX, .1), xHi:q(SX, .9), eq:xv.map(v => ch + bh * v)};
  },
  steps:[
    {t:'Duas séries I(1)', d:'passeios aleatórios', cap:'Juro longo e juro curto vagam sem média fixa: o coeficiente AR(1) de cada nível é praticamente 1. Isoladamente, regredir uma na outra arrisca uma regressão espúria.',
     live:R => `\\hat\\rho_y=${tn(R.rhoY, 3)},\\;\\;\\hat\\rho_x=${tn(R.rhoX, 3)}\\quad(\\text{raiz unitária: }\\rho=1)`},
    {t:'Equilíbrio de longo prazo', d:'$\\hat u_t=y_t-\\hat c-\\hat\\beta x_t$', cap:'A regressão de Engle-Granger estima o vetor de cointegração. O resíduo û é o desvio do equilíbrio: se ele for estacionário (teste ADF), as séries estão presas por um fio elástico.',
     live:R => `\\hat c=${tn(R.ch, 2)},\\;\\hat\\beta=${tn(R.bh, 3)},\\;\\;\\text{ADF}(\\hat u)=${tn(R.tADF, 2)}<-3{,}34\\;(5\\%)`},
    {t:'Velocidades de ajuste', d:'$\\alpha_y,\\;\\alpha_x$', cap:'Cada série reage ao desvio de ontem com a sua velocidade. α_y < 0: o juro longo cai quando está acima do equilíbrio; α_x > 0: o curto sobe. Juntas, fecham o desvio.',
     live:R => `\\hat\\alpha_y=${tn(R.by[1], 3)},\\;\\hat\\alpha_x=${tn(R.bx[1], 3)}\\;\\Rightarrow\\;\\rho_u=1+\\hat\\alpha_y-\\hat\\beta\\hat\\alpha_x=${tn(R.rho, 3)},\\;h_{1/2}=${tn(R.hl, 1)}\\text{ meses}`},
    {t:'Curto prazo e integração', d:'$\\Gamma\\,\\Delta\\mathbf y_{t-1}$ e níveis', cap:'As variações defasadas (Γ) trazem a dinâmica de curto prazo; somadas à correção, dão Δy e Δx, que um integrador 1/(1−B) acumula de volta em níveis.',
     live:R => `\\Delta y_t=${tn(R.by[0], 3)}${R.by[1] < 0 ? '' : '+'}${tn(R.by[1], 3)}\\,\\hat u_{t-1}${R.by[2] < 0 ? '' : '+'}${tn(R.by[2], 2)}\\,\\Delta y_{t-1}${R.by[3] < 0 ? '' : '+'}${tn(R.by[3], 2)}\\,\\Delta x_{t-1}`},
    {t:'Previsão: reconexão', d:'o desvio se fecha', cap:'Partindo de um desequilíbrio grande, a previsão move as duas séries uma em direção à outra; o desvio previsto decai à taxa ρᵤ por mês. A faixa de 80% vem de 400 trajetórias simuladas.',
     live:R => `\\hat u_T=${tn(R.u[R.T - 1], 2)}\\;\\to\\;\\hat u_{T+6}=${tn(R.fu[5], 2)}\\;\\to\\;\\hat u_{T+24}=${tn(R.fu[23], 2)}`}
  ],
  live:R => `\\hat\\beta=${tn(R.bh, 3)}\\quad\\hat\\alpha_y=${tn(R.by[1], 3)}\\quad\\hat\\alpha_x=${tn(R.bx[1], 3)}\\quad h_{1/2}=${tn(R.hl, 1)}\\text{ meses}`,
  formula:[
    [[0, 'y_t,\\,x_t\\sim I(1)'], '\\qquad', [1, '\\hat u_t=\\beta\'\\mathbf y_t=y_t-\\hat c-\\hat\\beta x_t\\sim I(0)']],
    [[4, '\\Delta\\mathbf y_t'], '=', [2, '\\alpha\\,\\hat u_{t-1}'], '+', [3, '\\Gamma\\,\\Delta\\mathbf y_{t-1}+\\mathbf e_t'], '\\qquad', [2, '\\rho_u=1+\\alpha_y-\\beta\\alpha_x']]
  ],
  diagram(K, R){
    const T = R.T, win = 84, hist = 30;
    const fb = {x:586, y:100, w:76, h:92}, ys = R.yv.slice(T - hist, T), es = R.eq.slice(T - hist, T), fy = R.fc.Py, fe = R.fc.Px.map(v => R.ch + R.bh * v);
    const lo = Math.min(...ys, ...es, ...fy, ...fe), hi = Math.max(...ys, ...es, ...fy, ...fe), split = fb.x + fb.w * hist / (hist + R.H);
    const hb = {x:fb.x, y:fb.y, w:split - fb.x, h:fb.h, lo, hi}, ff = {x:split, y:fb.y, w:fb.x + fb.w - split, h:fb.h, lo, hi};
    return `
      ${K.txt(60, 20, 'juro longo $y_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:100, h:56, s:0, n:0})}
      ${K.spark({x:16, y:34, w:88, h:44, data:R.yv.slice(T - win, T), s:0, n:0})}
      ${K.txt(60, 186, 'juro curto $x_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:194, w:100, h:56, s:0, n:0, badge:false})}
      ${K.spark({x:16, y:200, w:88, h:44, data:R.xv.slice(T - win, T), s:0, n:0})}
      ${K.edge([[110, 56], [128, 56]], {s:0})}${K.delay({x:128, y:43, t:'$z^{-1}$', s:0, n:0})}
      ${K.edge([[110, 222], [128, 222]], {s:0})}${K.delay({x:128, y:209, t:'$z^{-1}$', s:0, n:0})}
      ${K.edge([[166, 56], [228, 56], [228, 128]], {s:1, lbl:'+1', lp:[240, 92], la:'start'})}
      ${K.edge([[166, 222], [228, 222], [228, 194]], {s:1})}
      ${K.box({x:208, y:166, w:40, h:28, t:'$-β$', s:1, n:1, badge:false})}
      ${K.edge([[228, 166], [228, 152]], {s:1})}
      ${K.box({x:170, y:128, w:34, h:24, t:'$-c$', s:1, n:1, badge:false, rx:5})}
      ${K.edge([[204, 140], [216, 140]], {s:1})}
      ${K.op({x:228, y:140, t:'Σ', s:1, n:1})}
      ${K.edge([[240, 140], [262, 140]], {s:1, n:1, hot:[1, 2]})}
      ${K.txt(317, 100, 'desvio $û_t$ = β′$y_t$', {c:'t1', s:1})}
      ${K.box({x:262, y:108, w:110, h:64, s:1, n:1})}
      ${K.line(268, f1(140), 366, f1(140), {c:'dsh', s:1})}
      ${K.spark({x:268, y:114, w:98, h:52, data:R.u.slice(T - win, T), s:1, n:1})}
      ${card({x:262, y:200, w:110, h:56, t:'teste ADF', sub:[`t = ${nf(R.tADF, 2)}`, 'crítico 5%: −3,34'], s:1, n:1, badge:false})}
      ${K.edge([[317, 172], [317, 200]], {s:1, dash:true, flow:false})}
      ${K.edge([[372, 140], [390, 140]], {s:2})}
      ${K.circle(390, 140, 2.8, {c:'solid', s:2, n:2})}
      ${K.edge([[390, 140], [390, 56], [404, 56]], {s:2})}
      ${K.edge([[390, 140], [390, 224], [404, 224]], {s:2})}
      ${card({x:404, y:36, w:48, h:40, t:'$α_y$', sub:nf(R.by[1], 3), s:2, n:2})}
      ${card({x:404, y:204, w:48, h:40, t:'$α_x$', sub:nf(R.bx[1], 3), s:2, n:2, badge:false})}
      ${K.edge([[452, 56], [470, 56]], {s:2})}${K.edge([[452, 224], [470, 224]], {s:2})}
      ${K.op({x:482, y:56, t:'+', s:2, n:2})}${K.op({x:482, y:224, t:'+', s:2, n:2})}
      ${card({x:456, y:92, w:52, h:30, t:'$Γ_yΔ$', s:3, n:3, badge:false})}
      ${K.edge([[482, 92], [482, 68]], {s:3})}
      ${card({x:456, y:158, w:52, h:30, t:'$Γ_xΔ$', s:3, n:3, badge:false})}
      ${K.edge([[482, 188], [482, 212]], {s:3})}
      ${K.edge([[494, 56], [516, 56]], {s:3, lbl:'$Δy_t$', lp:[505, 48]})}${K.edge([[494, 224], [516, 224]], {s:3, lbl:'$Δx_t$', lp:[505, 216]})}
      ${K.box({x:516, y:42, w:54, h:28, t:'1/(1−B)', s:3, n:3, rx:6})}
      ${K.box({x:516, y:210, w:54, h:28, t:'1/(1−B)', s:3, n:3, rx:6, badge:false})}
      ${K.edge([[570, 56], [624, 56], [624, 80]], {s:4, lbl:'$y_t$', lp:[597, 48]})}
      ${K.edge([[570, 224], [624, 224], [624, 200]], {s:4, lbl:'$x_t$', lp:[597, 216]})}
      ${K.box({x:578, y:80, w:92, h:120, s:4, n:4})}
      ${K.spark({...hb, data:ys, s:4, n:0, hot:[]})}${K.spark({...hb, data:es, s:4, n:1, hot:[]})}
      ${K.curve(K.sv(fy, ff), {s:4, n:4})}${K.curve(K.sv(fe, ff), {s:4, n:1, dash:true, hot:[]})}
      ${K.line(f1(split), fb.y - 4, f1(split), fb.y + fb.h + 4, {c:'dsh', s:4})}
      ${K.txt(624, 94, 'reconexão', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.txt(165, 282, 'equilíbrio: $y = c + βx$', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.txt(500, 282, `meia-vida do desvio: ${nf(R.hl, 1)} meses`, {c:'tm', s:2, n:2, hot:[2]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 84;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.6, ylabel:'juros (% a.a.)', layers:[
          {type:'line', data:R.xv.slice(x0, T), x0, s:0, col:'#5f6b77', w:1.5, label:'curto $x$'},
          {type:'line', data:R.yv.slice(x0, T), x0, s:0, n:0, w:1.8, label:'longo $y$'},
          {type:'line', data:R.eq.slice(x0, T), x0, s:1, n:1, w:1.3, dash:true, label:'equilíbrio $c+βx$'},
          {type:'band', lo:R.yLo, hi:R.yHi, x0:T, s:4, n:4, op:.16},
          {type:'band', lo:R.xLo, hi:R.xHi, x0:T, s:4, col:'#5f6b77', op:.14},
          {type:'dots', data:R.yv.slice(T), x0:T, s:4, n:0, r:1.8},
          {type:'dots', data:R.xv.slice(T), x0:T, s:4, col:'#5f6b77', r:1.8},
          {type:'line', data:[R.xv[T - 1], ...R.fc.Px], x0:T - 1, s:4, col:'#5f6b77', w:2},
          {type:'line', data:[R.yv[T - 1], ...R.fc.Py], x0:T - 1, s:4, n:4, w:2.4, hot:[4], label:'previsão VECM'}
        ]},
        {h:.4, ylabel:'desvio $û_t$', layers:[
          {type:'hline', y:0, s:1, n:1},
          {type:'bars', data:R.corrU.slice(x0 - 1, T - 1).map(v => 5 * v), x0, s:2, n:2, wf:.7, hot:[2], c:'only', label:'$α_y û_{t-1}$ ×5'},
          {type:'bars', data:R.gamC.slice(x0, T).map(v => 5 * v), x0, s:3, n:3, wf:.7, hot:[3], c:'only', label:'$ΓΔy_{t-1}$ ×5'},
          {type:'line', data:R.u.slice(x0, T), x0, s:1, n:1, w:1.6, label:'$û_t$'},
          {type:'line', data:[R.u[T - 1], ...R.fu], x0:T - 1, s:4, n:4, w:2.4, hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\beta$', v:R.bh, dec:3, s:1},
        {label:'$\\hat\\alpha_y$', v:R.by[1], dec:3, s:2},
        {label:'meia-vida', v:R.hl, dec:1, suf:' m', s:2}
      ]
    };
  }
});

/* ===================================================================
   SVAR — identificação recursiva (Cholesky), IRF e FEVD
   =================================================================== */
LAB.add({
  id:'svar', ord:30, tipo:'econ', fam:'sys', apps:['macro'], topics:['svar', 'irf_fevd'],
  name:'SVAR — choques estruturais por Cholesky',
  title:'SVAR recursivo: a matriz triangular P = B₀⁻¹ dá nome aos choques; impulso-resposta com bandas bootstrap e decomposição da variância',
  oque:'Os resíduos de um VAR são misturas correlacionadas de choques econômicos. Impondo uma ordem causal contemporânea ($\\Sigma_u=PP\'$, $P$ triangular inferior), recuperam-se choques ortogonais com nome, como o choque monetário.',
  quando:'Para medir efeitos dinâmicos de choques de política (juros, câmbio, fiscal), contar histórias de transmissão e decompor a incerteza das previsões por origem.',
  limite:'A identificação é uma hipótese: trocar a ordem das variáveis muda as respostas quando os resíduos são correlacionados. Restrições de sinal, longo prazo ou instrumentos externos são alternativas.',
  exec:'real',
  execNote:'Hiato e juros trimestrais sintéticos de um VAR(1) com $P$ verdadeira triangular. O VAR é <b>estimado</b> por OLS, $P$ pela decomposição de Cholesky de $\\hat\\Sigma_u$; as respostas a um choque monetário de 1 desvio-padrão têm bandas de 90% por <b>bootstrap de resíduos</b> (300 réplicas, com reestimação), e a FEVD é calculada a partir delas.',
  summary:'Dois choques ortogonais passam pela matriz triangular $P$: o monetário não move a atividade no impacto. O VAR propaga os efeitos no tempo; a resposta da atividade afunda alguns trimestres depois, e a FEVD mostra o peso crescente do choque monetário.',
  run(){
    const N = 200, burn = 100, H = 21, r = M.rng(43), A0 = [[.80, -.16], [.14, .76]], P0 = [[.70, 0], [.28, .45]];
    const sim = (A, c, Pm, rng, shocks) => { let y = [0, 0]; const Y = []; for (let t = 0; t < N + (shocks ? 0 : burn); t++){ const u = shocks ? shocks[t] : mvec(Pm, [M.randn(rng), M.randn(rng)]); y = [0, 1].map(i => c[i] + M.dot(A[i], y) + u[i]); if (shocks || t >= burn) Y.push(y); } return Y; };
    const Y0 = sim(A0, [0, 0], P0, r).map(v => [v[0], 6 + v[1]]);
    const est = Y => { const f = varOLS(Y, 1, 1, Y.length), A = f.B.map(b => [b[1], b[2]]), c = f.B.map(b => b[0]), Su = covU(f.U), P = chol(Su); return {A, c, Su, P, U:f.U}; };
    const irf = (A, P) => { const out = []; let Ph = eye(2); for (let h = 0; h < H; h++){ out.push(mmul(Ph, P)); Ph = mmul(A, Ph); } return out; };
    const E = est(Y0), Th = irf(E.A, E.P), Pinv = minv(E.P), eps = E.U.map(u => mvec(Pinv, u));
    const rf = []; { let Ph = eye(2); for (let h = 0; h < H; h++){ rf.push(Ph[0][1] * Math.sqrt(E.Su[1][1])); Ph = mmul(E.A, Ph); } }
    const rb = M.rng(9), B = 300, bo1 = [], bo2 = [];
    for (let b = 0; b < B; b++){
      const sh = Array.from({length:N}, () => E.U[Math.floor(rb() * E.U.length)]);
      const Yb = (() => { let y = Y0[0]; const out = [y]; for (let t = 1; t < N; t++){ y = [0, 1].map(i => E.c[i] + M.dot(E.A[i], y) + sh[t][i]); out.push(y); } return out; })();
      const Eb = est(Yb), Tb = irf(Eb.A, Eb.P); bo1.push(Tb.map(m => m[0][1])); bo2.push(Tb.map(m => m[1][1]));
    }
    const qb = (S, p) => Array.from({length:H}, (_, h) => M.quantile(S.map(s => s[h]), p));
    const r1 = Th.map(m => m[0][1]), r2 = Th.map(m => m[1][1]);
    const fev = []; let c1 = 0, c2 = 0; for (let h = 0; h < H; h++){ c1 += sq(Th[h][0][0]); c2 += sq(Th[h][0][1]); fev.push(c2 / (c1 + c2)); }
    const fev2 = []; let d1 = 0, d2 = 0; for (let h = 0; h < H; h++){ d1 += sq(Th[h][1][0]); d2 += sq(Th[h][1][1]); fev2.push(d2 / (d1 + d2)); }
    const tr = r1.indexOf(Math.min(...r1));
    const cu = E.Su[0][1] / Math.sqrt(E.Su[0][0] * E.Su[1][1]), ce = corr(eps.map(e => e[0]), eps.map(e => e[1]));
    return {N, H, Y:Y0, A:E.A, Su:E.Su, P:E.P, cu, ce, eps, r1, r2, rf, lo1:qb(bo1, .05), hi1:qb(bo1, .95), lo2:qb(bo2, .05), hi2:qb(bo2, .95), fev, fev2, tr, trv:r1[tr],
      sd1:M.sd(eps.map(e => e[0])), sd2:M.sd(eps.map(e => e[1]))};
  },
  steps:[
    {t:'VAR reduzido', d:'resíduos $u_t$ correlacionados', cap:'O VAR(1) estimado por OLS prevê bem, mas os seus resíduos são correlacionados: cada um mistura choques de demanda e de política. Uma resposta a u₂ não tem interpretação econômica.',
     live:R => `\\hat A_1=${mtex(R.A)},\\quad\\operatorname{corr}(\\hat u_1,\\hat u_2)=${tn(R.cu, 2)}`},
    {t:'Cholesky', d:'$\\hat\\Sigma_u=PP\'$', cap:'A decomposição de Cholesky fatora a covariância numa matriz triangular inferior. O zero acima da diagonal é a hipótese: o choque monetário não move a atividade no mesmo trimestre.',
     live:R => `\\hat\\Sigma_u=${mtex(R.Su, 3)}=PP',\\quad P=\\hat B_0^{-1}=${mtex(R.P, 3)}`},
    {t:'Choques estruturais', d:'$\\varepsilon_t=P^{-1}u_t$', cap:'Invertendo P, os resíduos viram dois choques ortogonais e de variância unitária: ε₁ (demanda) e ε₂ (monetário). Agora faz sentido perguntar o que um choque monetário provoca.',
     live:R => `\\operatorname{corr}(\\hat\\varepsilon_1,\\hat\\varepsilon_2)=${tn(Math.abs(R.ce) < 5e-4 ? 0 : R.ce, 3)},\\;\\; \\operatorname{dp}=(${tn(R.sd1, 2)};\\,${tn(R.sd2, 2)})`},
    {t:'Impulso-resposta', d:'$\\Theta_h=\\hat A^hP$', cap:'O choque monetário entra por P e o VAR o propaga: os juros sobem no impacto e voltam devagar; a atividade, zero no impacto por construção, afunda alguns trimestres depois. As bandas de 90% vêm do bootstrap.',
     live:R => `\\Theta_0=(0;\\,${tn(R.r2[0], 2)}),\\;\\;\\min_h\\Theta_{1,h}=${tn(R.trv, 3)}\\text{ em }h=${R.tr}\\;\\;[${tn(R.lo1[R.tr], 3)};\\,${tn(R.hi1[R.tr], 3)}]`},
    {t:'FEVD', d:'quem explica a incerteza', cap:'A decomposição da variância do erro de previsão soma os quadrados das respostas. No impacto, a atividade só depende do próprio choque; com o horizonte, o choque monetário ganha peso.',
     live:R => `\\omega_{12}(h):\\;h{=}1:\\,${tn(100 * R.fev[0], 0)}\\%,\\;h{=}4:\\,${tn(100 * R.fev[3], 0)}\\%,\\;h{=}12:\\,${tn(100 * R.fev[11], 0)}\\%,\\;h{=}20:\\,${tn(100 * R.fev[19], 0)}\\%`}
  ],
  live:R => `\\text{choque monetário de 1 dp}:\\;\\text{juros }+${tn(R.r2[0], 2)}\\text{ p.p.},\\;\\text{hiato }${tn(R.trv, 2)}\\text{ em }h=${R.tr},\\;\\text{FEVD}_{20}=${tn(100 * R.fev[19], 0)}\\%`,
  formula:[
    [[0, '\\mathbf y_t=A_1\\mathbf y_{t-1}+\\mathbf u_t'], '\\qquad', [1, '\\Sigma_u=PP\',\\;P=\\begin{bmatrix}p_{11}&0\\\\p_{21}&p_{22}\\end{bmatrix}'], '\\qquad', [2, '\\boldsymbol\\varepsilon_t=P^{-1}\\mathbf u_t']],
    [[3, '\\Theta_h=A_1^{h}P'], '\\qquad', [4, '\\omega_{kj}(h)=\\dfrac{\\sum_{i<h}\\theta_{kj,i}^2}{\\sum_{i<h}\\sum_l\\theta_{kl,i}^2}']]
  ],
  diagram(K, R){
    const ew = 70, e1 = R.eps.slice(-ew).map(e => e[0]), e2 = R.eps.slice(-ew).map(e => e[1]);
    const ib = {x:552, y:46, w:110, h:80}, ilo = Math.min(...R.lo1, ...R.r2, 0), ihi = Math.max(...R.hi2, ...R.r2);
    const iy = v => ib.y + ib.h - (v - ilo) / (ihi - ilo) * ib.h;
    const hz = [0, 1, 3, 7, 11, 19], fx = i => 556 + i * 18;
    const yT = R.Y.slice(-60);
    return `
      ${K.box({x:10, y:30, w:108, h:62, s:2, n:2})}
      ${K.txt(18, 46, '$ε_1$ demanda', {c:'tmb', a:'start', s:2, n:2})}
      ${K.spark({x:18, y:52, w:92, h:34, data:e1, s:2, n:2})}
      ${K.box({x:10, y:122, w:108, h:62, s:2, n:2, badge:false})}
      ${K.txt(18, 138, '$ε_2$ monetário', {c:'tmb', a:'start', s:2, n:2})}
      ${K.spark({x:18, y:144, w:92, h:34, data:e2, s:2, n:2})}
      ${K.edge([[118, 61], [132, 61], [132, 84], [150, 84]], {s:2})}
      ${K.edge([[118, 153], [138, 153], [138, 120], [150, 120]], {s:2, n:2, hot:[2, 3]})}
      ${K.txt(200, 48, '$P = B_0^{-1}$', {c:'t1', s:1})}
      ${K.box({x:150, y:58, w:100, h:88, s:1, n:1})}
      ${mat2(K, 158, 66, R.P, {cw:42, ch:36, s:1, n:1})}
      ${K.edge([[250, 106], [306, 106]], {s:1, n:1, hot:[1, 2], lbl:'$u_t = Pε_t$', lp:[278, 98]})}
      ${card({x:150, y:196, w:100, h:44, t:'Cholesky', sub:'Σ = PP′', s:1, n:1, badge:false})}
      ${K.edge([[200, 196], [200, 146]], {s:1, dash:true, flow:false})}
      ${K.op({x:320, y:106, r:14, t:'Σ', s:0, n:0})}
      ${K.edge([[334, 106], [420, 106]], {s:0, n:0, hot:[0], lbl:'$y_t$', lp:[372, 98]})}
      ${K.circle(400, 106, 2.8, {c:'solid', s:0, n:0})}
      ${K.edge([[400, 106], [400, 250], [339, 250]], {s:0})}
      ${K.delay({x:301, y:237, t:'$z^{-1}$', s:0, n:0})}
      ${K.edge([[320, 237], [320, 216]], {s:0})}
      ${K.box({x:276, y:150, w:88, h:66, s:0, n:0})}
      ${mat2(K, 284, 158, R.A, {cw:36, ch:25, s:0, n:0, max:.9})}
      ${K.txt(270, 188, '$A_1$', {c:'t1', a:'end', s:0})}
      ${K.edge([[320, 150], [320, 120]], {s:0})}
      ${K.box({x:420, y:62, w:100, h:88, s:0, n:0, badge:false})}
      ${K.txt(426, 76, 'hiato', {c:'tm', a:'start', s:0})}${K.spark({x:426, y:80, w:88, h:26, data:yT.map(v => v[0]), s:0, n:0})}
      ${K.txt(426, 118, 'juros', {c:'tm', a:'start', s:0})}${K.spark({x:426, y:122, w:88, h:24, data:yT.map(v => v[1]), s:0, n:0})}
      ${K.edge([[520, 86], [540, 86]], {s:3})}
      ${K.box({x:540, y:28, w:130, h:112, s:3, n:3})}
      ${K.txt(605, 42, 'IRF a $ε_2$ (90%)', {c:'tc', s:3, n:3})}
      ${K.line(ib.x, f1(iy(0)), ib.x + ib.w, f1(iy(0)), {c:'dsh', s:3})}
      ${bandSvg(R.lo1, R.hi1, {...ib, lo:ilo, hi:ihi}, 3, 3, .22)}
      ${K.curve(K.sv(R.r2, {...ib, lo:ilo, hi:ihi}), {s:3, n:2, hot:[]})}
      ${K.curve(K.sv(R.r1, {...ib, lo:ilo, hi:ihi}), {s:3, n:3})}
      ${K.txt(ib.x + 38, f1(iy(R.r2[6]) - 4), 'juros', {c:'tm', a:'start', s:3})}
      ${K.txt(ib.x + ib.w, f1(iy(R.trv) + 13), 'hiato', {c:'tmb', a:'end', s:3, n:3})}
      ${K.edge([[470, 150], [470, 226], [540, 226]], {s:4})}
      ${K.box({x:540, y:166, w:130, h:114, s:4, n:4})}
      ${K.txt(605, 180, 'FEVD do hiato', {c:'tc', s:4, n:4})}
      ${hz.map((h, i) => `${K.rect(fx(i), 190, 12, 64, {s:4, n:0, rx:1.5, style:'fill:#dfe5ea;stroke:none'})}${K.rect(fx(i), f1(254 - 64 * R.fev[h]), 12, f1(Math.max(.8, 64 * R.fev[h])), {c:'solid', s:4, n:4, rx:1.5})}${K.txt(fx(i) + 6, 266, String(h + 1), {c:'tm', s:4})}`).join('')}
      ${K.txt(605, 277, 'horizonte h', {c:'tm', s:4})}`;
  },
  chart(R){
    const H = R.H;
    return {
      W:520, H:300, x:[0, H - 1], xlabel:'trimestres após o choque monetário',
      panels:[
        {h:.6, ylabel:'resposta a 1 dp de $ε_2$', zero:true, layers:[
          {type:'hline', y:0, s:0, n:0, c:'ghost'},
          {type:'line', data:R.rf, s:0, n:0, w:1.6, dash:true, hot:[0], c:'only', label:'hiato a $u_2$ (sem identificação)'},
          {type:'pt', x:0, y:R.r2[0], s:1, n:1},
          {type:'pt', x:0, y:0, s:1, n:1, text:'zero imposto', a:'start'},
          {type:'band', lo:R.lo2, hi:R.hi2, s:2, n:2, op:.12},
          {type:'line', data:R.r2, s:2, n:2, w:2, label:'juros'},
          {type:'band', lo:R.lo1, hi:R.hi1, s:3, n:3, op:.2, label:'90% bootstrap'},
          {type:'line', data:R.r1, s:3, n:3, w:2.5, hot:[3], label:'hiato'}
        ]},
        {h:.4, ylabel:'FEVD do hiato: parte de $ε_2$', y:[0, Math.ceil(10 * Math.max(...R.fev) + 1) / 10], layers:[
          {type:'bars', data:R.fev, s:4, n:4, wf:.66, label:'choque monetário'},
          {type:'scan', data:R.fev, s:4, n:4}
        ]}
      ],
      readouts:[
        {label:'corr $u$', v:R.cu, dec:2, s:0},
        {label:'vale', v:R.trv, dec:2, s:3},
        {label:'FEVD 20', v:100 * R.fev[19], dec:0, suf:'%', s:4}
      ]
    };
  }
});

/* ===================================================================
   BVAR — prior de Minnesota
   =================================================================== */
LAB.add({
  id:'bvar', ord:40, tipo:'econ', fam:'sys', apps:['macro'], topics:['bvar'],
  name:'BVAR — shrinkage com o prior de Minnesota',
  title:'VAR bayesiano: com poucos dados e muitos coeficientes, o prior puxa cada equação para um passeio aleatório; λ regula a força',
  oque:'Cada coeficiente recebe um prior: média 1 na própria primeira defasagem e 0 no resto (passeio aleatório), com desvio que encolhe com a defasagem e é menor para as outras variáveis. A posterior é uma média ponderada entre OLS e o prior.',
  quando:'VARs com várias séries, muitas defasagens e amostras curtas (macro trimestral), previsão de médio prazo e VARs grandes com dezenas de variáveis.',
  limite:'O resultado depende de hiperparâmetros (λ, θ, d) e da escolha do passeio aleatório como âncora; séries em diferenças pedem média 0. A versão aqui supõe Σ diagonal e conhecida.',
  exec:'real',
  execNote:'Três séries trimestrais sintéticas e persistentes (atividade, inflação e juros) geradas por um VAR(1); estima-se um VAR(4) com só <b>56 observações</b> (13 coeficientes por equação). A posterior é calculada aqui por equação com Σ diagonal, $\\theta=0{,}5$ e $d=1$; λ é <b>escolhido</b> por validação de 1 passo nos 12 trimestres finais do treino. Os 12 seguintes são o teste.',
  summary:'O OLS sozinho espalha 39 coeficientes ruidosos; o prior de Minnesota ancora cada equação num passeio aleatório; a validação escolhe λ, e a posterior, entre os dois, prevê melhor que ambos os extremos.',
  run(seed = 81){
    const k = 3, p = 4, burn = 60, T = 60, H = 12, N = T + H, r = M.rng(seed);
    const A = [[.92, .10, -.12], [.06, .88, .05], [.10, .14, .84]], sd = [.55, .35, .30], mu = [2, 4, 7];
    let d = [0, 0, 0]; const Y = [];
    for (let t = 0; t < N + burn; t++){ d = [0, 1, 2].map(i => M.dot(A[i], d) + sd[i] * M.randn(r)); if (t >= burn) Y.push(d.map((v, i) => mu[i] + v)); }
    const sig = [0, 1, 2].map(i => { const X = [], y = []; for (let t = 1; t < T; t++){ X.push([1, Y[t - 1][i]]); y.push(Y[t][i]); } const b = M.ols(X, y); return Math.sqrt(M.mean(y.map((v, j) => sq(v - M.dot(b, X[j]))))); });
    const reg = t => { const row = [1]; for (let l = 1; l <= p; l++) row.push(...Y[t - l]); return row; };
    const prior = (i, lam) => { const m = [0], v = [1e4 * sq(sig[i])]; for (let l = 1; l <= p; l++) for (let j = 0; j < k; j++){ m.push(l === 1 && j === i ? 1 : 0); v.push(sq(j === i ? lam / l : lam * .5 * sig[i] / (l * sig[j]))); } return {m, v}; };
    const post = (i, lam, t1) => {
      const X = [], y = []; for (let t = p; t < t1; t++){ X.push(reg(t)); y.push(Y[t][i]); }
      const q = X[0].length, Ap = Array.from({length:q}, () => Array(q).fill(0)), bp = Array(q).fill(0), s2 = sq(sig[i]);
      X.forEach((row, n) => { for (let a = 0; a < q; a++){ bp[a] += row[a] * y[n] / s2; for (let b = 0; b < q; b++) Ap[a][b] += row[a] * row[b] / s2; } });
      if (lam === Infinity) return M.solve(Ap, bp);
      const pr = prior(i, lam); for (let a = 0; a < q; a++){ Ap[a][a] += 1 / pr.v[a]; bp[a] += pr.m[a] / pr.v[a]; }
      return M.solve(Ap, bp);
    };
    const lams = [.02, .05, .1, .2, .3, .5, 1, 2, 5, Infinity];
    const val = lams.map(lam => { let s = 0, n = 0; for (let tv = T - 12; tv < T; tv++){ for (let i = 0; i < k; i++){ const b = post(i, lam, tv); s += sq((Y[tv][i] - M.dot(b, reg(tv))) / sig[i]); n++; } } return Math.sqrt(s / n); });
    const vf = val.slice(0, -1), li = vf.indexOf(Math.min(...vf)), lam = lams[li];
    const Bb = [0, 1, 2].map(i => post(i, lam, T)), Bo = [0, 1, 2].map(i => post(i, Infinity, T));
    const fcast = (Bm, rng) => { const ext = Y.slice(0, T).map(v => v.slice()); const out = []; for (let h = 0; h < H; h++){ const t = T + h, x = (() => { const row = [1]; for (let l = 1; l <= p; l++) row.push(...ext[t - l]); return row; })(); const v = Bm.map((b, i) => M.dot(b, x) + (rng ? sig[i] * M.randn(rng) : 0)); ext.push(v); out.push(v); } return out; };
    const fB = fcast(Bb), fO = fcast(Bo), fR = Array.from({length:H}, () => Y[T - 1].slice());
    const rs = M.rng(8), sims = Array.from({length:300}, () => fcast(Bb, rs).map(v => v[0]));
    const lo = Array.from({length:H}, (_, h) => M.quantile(sims.map(s => s[h]), .1)), hi = Array.from({length:H}, (_, h) => M.quantile(sims.map(s => s[h]), .9));
    const test = Y.slice(T), rm = (F, i) => rmse(test.map(v => v[i]), F.map(v => v[i])), avg = F => M.mean([0, 1, 2].map(i => rm(F, i) / sig[i]));
    const pm = prior(0, lam), psd = [0, 1, 2].map(i => prior(i, lam).v.slice(1).map(Math.sqrt));
    const mx = Math.max(...psd.flat()), prH = psd.map(rw => rw.map(v => v / mx));
    const amx = Math.max(...Bo.flat().slice(0).map(Math.abs).filter((_, j) => j % 13 !== 0));
    const absH = B => B.map(b => b.slice(1).map(v => Math.min(1, Math.abs(v) / amx)));
    return {k, p, T, H, N, Y, y1:Y.map(v => v[0]), sig, lam, lams, val, li, Bb, Bo, fB, fO, fR, lo, hi, test,
      rB:rm(fB, 0), rO:rm(fO, 0), rR:rm(fR, 0), aB:avg(fB), aO:avg(fO), aR:avg(fR), pm:pm.m.slice(1), prH, olsH:absH(Bo), posH:absH(Bb), nobs:T - p};
  },
  steps:[
    {t:'Painel curto', d:'VAR(4) por OLS', cap:'Três séries, quatro defasagens: 13 coeficientes por equação e 39 no total, estimados com 56 trimestres. O OLS encaixa o ruído: coeficientes grandes e de sinal trocado nas defasagens longas.',
     live:R => `k=3,\\;p=4\\Rightarrow 1+kp=13\\text{ coef./eq.},\\;\\;T-p=${R.nobs}\\text{ obs.}`},
    {t:'Prior de Minnesota', d:'passeio aleatório como âncora', cap:'Média 1 na própria primeira defasagem e 0 no resto. O desvio do prior cai com a defasagem (λ/l) e é menor para as outras variáveis (θ = 0,5): defasagens longas e cruzadas são puxadas com mais força para zero.',
     live:R => `\\mathbb E[a_{ii,1}]=1,\\;\\;\\operatorname{dp}(a_{ii,l})=\\tfrac{\\lambda}{l},\\;\\;\\operatorname{dp}(a_{ij,l})=\\tfrac{\\lambda\\,\\theta\\,\\sigma_i}{l\\,\\sigma_j},\\;\\theta=0{,}5`},
    {t:'Força do prior λ', d:'validação de 1 passo', cap:'λ pequeno impõe o passeio aleatório; λ grande devolve o OLS. Cada λ da grade é avaliado prevendo um passo à frente nos 12 trimestres finais do treino; vence o menor erro padronizado.',
     live:R => `\\text{RMSE}(\\lambda):\\;${[1, 3, 5, 7, 9].map(j => `${R.lams[j] === Infinity ? '\\infty' : tn(R.lams[j], 2)}\\to${tn(R.val[j], 3)}`).join(',\\;')}\\;\\Rightarrow\\;\\hat\\lambda=${tn(R.lam, 2)}`},
    {t:'Posterior', d:'entre OLS e o prior', cap:'Por equação, a posterior combina precisões: β̄ = (V₀⁻¹ + X′X/σ²)⁻¹(V₀⁻¹β₀ + X′y/σ²). Coeficientes que os dados sustentam sobrevivem; os demais encolhem em direção ao prior.',
     live:R => `a_{11,1}:\\;\\text{OLS }${tn(R.Bo[0][1], 2)}\\to\\bar a=${tn(R.Bb[0][1], 2)}\\;(\\text{prior }1),\\;\\; a_{11,4}:\\;${tn(R.Bo[0][10], 2)}\\to${tn(R.Bb[0][10], 2)}\\;(\\text{prior }0)`},
    {t:'Previsão', d:'BVAR × OLS × passeio', cap:'A previsão iterada do BVAR é mais estável que a do VAR por OLS, que amplifica o ruído dos coeficientes, e mais informativa que o passeio aleatório puro.',
     live:R => `\\text{RMSE}(y_1):\\;\\text{BVAR }${tn(R.rB, 3)},\\;\\text{OLS }${tn(R.rO, 3)},\\;\\text{passeio }${tn(R.rR, 3)}`}
  ],
  live:R => `\\hat\\lambda=${tn(R.lam, 2)}\\quad\\text{RMSE padronizado (3 séries)}:\\;\\text{BVAR }${tn(R.aB, 2)},\\;\\text{OLS }${tn(R.aO, 2)},\\;\\text{passeio }${tn(R.aR, 2)}`,
  formula:[
    [[0, '\\mathbf y_t=\\mathbf c+\\textstyle\\sum_{l=1}^{4}A_l\\mathbf y_{t-l}+\\mathbf u_t'], '\\qquad', [1, 'a_{ij,l}\\sim N\\big(\\delta_{ij}\\mathbf 1_{l=1},\\;(\\lambda\\theta^{\\mathbf 1_{i\\ne j}}\\sigma_i/l\\sigma_j)^2\\big)']],
    [[2, '\\hat\\lambda=\\arg\\min\\text{RMSE}_{val}'], '\\qquad', [3, '\\bar\\beta=(V_0^{-1}+\\sigma_i^{-2}X\'X)^{-1}(V_0^{-1}\\beta_0+\\sigma_i^{-2}X\'\\mathbf y_i)'], '\\quad', [4, '\\hat{\\mathbf y}_{T+h}']]
  ],
  diagram(K, R){
    const T = R.T, win = 40, cw = 11, ch = 13;
    const vb = {x:560, y:46, w:100, h:56}, vv = R.val.slice(0, -1), vlo = Math.min(...vv), vhi = Math.max(...vv);
    const vx = j => vb.x + j / (vv.length - 1) * vb.w, vy = v => vb.y + vb.h - (v - vlo) / ((vhi - vlo) || 1) * vb.h;
    const hist = 20, fb = {x:556, y:176, w:106, h:92}, hv = R.y1.slice(T - hist, T), fv = R.fB.map(v => v[0]), fo = R.fO.map(v => v[0]);
    const lo = Math.min(...hv, ...R.lo, ...fo), hi = Math.max(...hv, ...R.hi, ...fo), split = fb.x + fb.w * hist / (hist + R.H);
    const hb = {x:fb.x, y:fb.y, w:split - fb.x, h:fb.h, lo, hi}, ff = {x:split, y:fb.y, w:fb.x + fb.w - split, h:fb.h, lo, hi};
    const lbl = ['$y_1$', '$y_2$', '$y_3$'];
    return `
      ${K.txt(58, 20, 'painel: 3 séries', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:96, h:136, s:0, n:0})}
      ${[0, 1, 2].map(i => `${K.txt(20, 52 + i * 42, lbl[i], {c:'tm', s:0})}${K.spark({x:32, y:36 + i * 42, w:68, h:34, data:R.Y.slice(T - win, T).map(v => v[i]), s:0, n:0})}`).join('')}
      ${K.txt(58, 180, `T = ${R.T} trimestres`, {c:'tm', s:0})}
      ${K.edge([[106, 140], [124, 140], [124, 210], [140, 210]], {s:0})}
      ${K.box({x:140, y:168, w:144, h:84, s:0, n:0, badge:false})}
      ${K.txt(212, 184, 'OLS · VAR(4)', {c:'t1', s:0})}
      ${K.grid({x:146, y:192, vals:R.olsH, cw, ch, s:0, n:0})}
      ${K.txt(212, 246, '|coeficiente|, eq. × defasagem', {c:'tm', s:0})}
      ${K.txt(212, 20, 'prior de Minnesota', {c:'t1', s:1})}
      ${K.box({x:140, y:28, w:144, h:84, s:1, n:1})}
      ${K.grid({x:146, y:42, vals:R.prH, cw, ch, s:1, n:1})}
      ${K.txt(212, 126, 'dp do prior: cai com $l$', {c:'tm', s:1})}
      ${[1, 2, 3, 4].map(l => K.txt(146 + (l - 1) * 3 * cw + 1.5 * cw, 102, `l=${l}`, {c:'tm', s:1})).join('')}
      ${K.edge([[284, 70], [300, 70]], {s:2})}
      ${card({x:300, y:50, w:56, h:40, t:'$λ$', sub:nf(R.lam, 2), s:2, n:2})}
      ${K.edge([[356, 70], [380, 70], [380, 120]], {s:3})}
      ${K.edge([[284, 210], [380, 210], [380, 150]], {s:3})}
      ${K.op({x:380, y:135, r:15, t:'⊕', fs:17, s:3, n:3})}
      ${K.txt(352, 158, 'precisões', {c:'tm', a:'end', s:3})}
      ${K.edge([[395, 135], [412, 135]], {s:3})}
      ${K.box({x:412, y:92, w:124, h:88, s:3, n:3})}
      ${K.txt(474, 108, 'posterior', {c:'t1', s:3})}
      ${K.grid({x:419, y:116, vals:R.posH, cw:9.2, ch, s:3, n:3})}
      ${K.txt(474, 172, 'entre OLS e prior', {c:'tm', s:3})}
      ${K.edge([[548, 30], [328, 30], [328, 50]], {s:2, dash:true, flow:false, lbl:'$λ$ escolhido', lp:[438, 24]})}
      ${K.box({x:548, y:28, w:122, h:100, s:2, n:2, badge:false})}
      ${K.curve('M' + vv.map((v, j) => f1(vx(j)) + ' ' + f1(vy(v))).join('L'), {s:2, n:2})}
      ${K.circle(f1(vx(R.li)), f1(vy(vv[R.li])), 3.6, {c:'solid', s:2, n:2})}
      ${K.txt(609, 116, 'RMSE de validação × λ', {c:'tm', s:2})}
      ${K.edge([[474, 180], [474, 222], [548, 222]], {s:4})}
      ${K.box({x:548, y:160, w:122, h:120, s:4, n:4})}
      ${K.txt(609, 174 - 4, 'previsão de $y_1$', {c:'tc', s:4, n:4})}
      ${K.spark({...hb, data:hv, s:4, n:0, hot:[]})}
      ${bandSvg(R.lo, R.hi, ff, 4, 4, .2)}
      ${K.curve(K.sv(fo, ff), {s:4, n:0, dash:true, c:'thin', hot:[]})}
      ${K.curve(K.sv(fv, ff), {s:4, n:4})}
      ${K.line(f1(split), fb.y - 2, f1(split), fb.y + fb.h + 2, {c:'dsh', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 32, x1 = R.N - 1, span = x1 - x0, cx = j => x0 + (j + .5) / 12 * span;
    const co = j => R.Bo[0][j + 1], cb = j => R.Bb[0][j + 1];
    return {
      W:520, H:300, x:[x0, x1], xlabel:'painel inferior: coeficientes da equação de $y_1$ (defasagem $l$ · variáveis $y_1, y_2, y_3$)',
      xticks:[1, 2, 3, 4].map(l => [cx((l - 1) * 3 + 1), `l = ${l}`]),
      panels:[
        {h:.56, ylabel:'atividade $y_1$ · trimestres', layers:[
          {type:'line', data:R.y1.slice(x0, T), x0, s:0, c:'obs', w:1.6, label:'observado'},
          {type:'region', from:T - 12.5, to:T - .5, s:2, n:2, text:'validação de λ'},
          {type:'vline', x:T - .5, s:4, n:0, c:'ghost', text:'origem', a:'start'},
          {type:'band', lo:R.lo, hi:R.hi, x0:T, s:4, n:4, op:.16},
          {type:'line', data:[R.y1[T - 1], ...R.fR.map(v => v[0])], x0:T - 1, s:4, col:'#9aa6b2', w:1.3, dash:true, label:'passeio'},
          {type:'line', data:[R.y1[T - 1], ...R.fO.map(v => v[0])], x0:T - 1, s:4, n:0, w:1.5, dash:true, label:'VAR por OLS'},
          {type:'dots', data:R.test.map(v => v[0]), x0:T, s:4, c:'obs', r:2.1},
          {type:'line', data:[R.y1[T - 1], ...R.fB.map(v => v[0])], x0:T - 1, s:4, n:4, w:2.4, hot:[4], label:'BVAR'}
        ]},
        {h:.44, ylabel:'coeficientes: OLS · prior · posterior', y:[Math.min(-.4, ...Array.from({length:12}, (_, j) => Math.min(co(j), cb(j)))) - .1, 1.55], layers:[
          {type:'hline', y:0, s:0, c:'ghost'},
          ...[1, 2, 3].map(l => ({type:'vline', x:x0 + l * 3 / 12 * span, s:0, col:'#c9d2da'})),
          {type:'stems', pts:Array.from({length:12}, (_, j) => [cx(j) - span / 70, co(j)]), s:0, n:0, label:'OLS'},
          {type:'dots', pts:Array.from({length:12}, (_, j) => [cx(j), R.pm[j]]), s:1, n:1, r:3.2, c:'solid', label:'prior'},
          {type:'stems', pts:Array.from({length:12}, (_, j) => [cx(j) + span / 70, cb(j)]), s:3, n:3, hot:[3], label:'posterior'}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\lambda$', v:R.lam, dec:2, s:2},
        {label:'RMSE BVAR', v:R.rB, dec:3, s:4},
        {label:'RMSE OLS', v:R.rO, dec:3, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   DFM — fatores dinâmicos por componentes principais e nowcasting
   =================================================================== */
LAB.add({
  id:'dfm', ord:50, tipo:'econ', fam:'sys', apps:['macro', 'escala'], topics:['dfm'],
  name:'DFM — fator comum de um painel de indicadores',
  title:'Modelo de fatores dinâmicos: 12 séries viram um fator por componentes principais; cargas λᵢ, fator AR(1) e projeção do painel inteiro',
  oque:'Muitas séries se movem juntas porque respondem a poucas forças comuns: $x_{it}=\\lambda_i f_t+e_{it}$. Os componentes principais do painel estimam o fator $f_t$, que segue a sua própria dinâmica (aqui, AR(1)).',
  quando:'Dezenas ou centenas de indicadores (produção, emprego, confiança, crédito) para medir o ciclo, fazer *nowcasting* do PIB e prever com índices de difusão.',
  limite:'PCA assume painel balanceado e pesa todas as séries igualmente; datas de divulgação diferentes (*ragged edge*) e frequências mistas pedem a versão em espaço de estados com filtro de Kalman.',
  exec:'real',
  execNote:'Painel sintético de <b>12 indicadores mensais</b> (180 meses) gerado por um fator AR(1) mais um segundo fator fraco e ruído idiossincrático; uma série tem carga negativa. Padronização, matriz de covariância, <b>autovalores e autovetores por Jacobi</b>, cargas, AR(1) do fator e projeção de 12 meses são calculados aqui; o fator verdadeiro serve de gabarito.',
  summary:'O painel é comprimido pela PCA: o primeiro autovetor pondera as séries, as cargas dizem quanto cada uma segue o ciclo comum, o fator ganha dinâmica AR(1) e, projetado, reconstrói o painel inteiro adiante.',
  run(){
    const n = 12, T = 180, H = 12, burn = 60, r = M.rng(61);
    const lam0 = [.92, .88, .84, .80, .76, -.72, .68, .62, .55, .48, .40, .30], kap = [.05, .1, .3, .35, .1, .1, .4, .3, .2, .1, .3, .2];
    let f = 0, g = 0; const e = Array(n).fill(0), F = [], X0 = [];
    for (let t = 0; t < T + H + burn; t++){
      f = .85 * f + Math.sqrt(1 - .85 * .85) * M.randn(r); g = .5 * g + Math.sqrt(1 - .25) * M.randn(r);
      const row = lam0.map((l, i) => { const sdE = Math.sqrt(Math.max(.05, 1 - l * l - kap[i] * kap[i])); e[i] = .3 * e[i] + sdE * Math.sqrt(1 - .09) * M.randn(r); return l * f + kap[i] * g + e[i]; });
      if (t >= burn){ F.push(f); X0.push(row); }
    }
    const mu = Array.from({length:n}, (_, i) => M.mean(X0.slice(0, T).map(v => v[i]))), sd = Array.from({length:n}, (_, i) => M.sd(X0.slice(0, T).map(v => v[i])));
    const X = X0.map(v => v.map((x, i) => (x - mu[i]) / sd[i])), Xt = X.slice(0, T);
    const C = Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => M.sum(Xt.map(v => v[i] * v[j])) / T));
    const E = eigSym(C); let v1 = E.vec[0]; if (M.sum(v1) < 0) v1 = v1.map(v => -v);
    const share = E.val[0] / M.sum(E.val), ah = E.val[0] / E.val[1];
    const fr = X.map(v => M.dot(v, v1)), fs = M.sd(fr.slice(0, T)), fh = fr.map(v => v / fs);
    const lam = Array.from({length:n}, (_, i) => M.sum(Xt.map((v, t) => v[i] * fh[t])) / T);
    const ft = fh.slice(0, T);
    let sxy = 0, sxx = 0; for (let t = 1; t < T; t++){ sxy += ft[t] * ft[t - 1]; sxx += ft[t - 1] * ft[t - 1]; }
    const phi = sxy / sxx, sig = Math.sqrt(M.mean(ft.slice(1).map((v, t) => sq(v - phi * ft[t]))));
    const ff = Array.from({length:H}, (_, h) => Math.pow(phi, h + 1) * ft[T - 1]), fsd = Array.from({length:H}, (_, h) => sig * Math.sqrt((1 - Math.pow(phi, 2 * (h + 1))) / (1 - phi * phi)));
    const proj = ff.map(fv => lam.map(l => l * fv)), test = X.slice(T);
    const rP = rmse(test.flat(), proj.flat()), r0 = rmse(test.flat(), test.flat().map(() => 0));
    const cF = Math.abs(corr(ft, F.slice(0, T))), avg = X.map(v => M.mean(v)), cA = Math.abs(corr(avg.slice(0, T), F.slice(0, T)));
    const order = lam.map((l, i) => i).sort((a, b) => lam[b] - lam[a]);
    const comm = M.mean(lam.map(l => l * l)), ib = lam.map(Math.abs).indexOf(Math.max(...lam.map(Math.abs)));
    return {n, T, H, N:T + H, X, F, Fs:F.map(v => v * (corr(ft, F.slice(0, T)) < 0 ? -1 : 1)), C, val:E.val, v1, share, ah, fh, lam, phi, sig, ff, fsd, proj, rP, r0, cF, cA, avg, order, comm, ib};
  },
  steps:[
    {t:'Painel', d:'$N=12$ séries padronizadas', cap:'Doze indicadores mensais, cada um com média zero e variância um. A olho, parecem todos diferentes; o comovimento só aparece quando se olha o painel inteiro.',
     live:R => `N=${R.n},\\;T=${R.T},\\;\\text{correlação média entre pares}=${tn((M.sum(R.C.flat()) - R.n) / (R.n * R.n - R.n), 2)}`},
    {t:'Componentes principais', d:'autovetores de $\\hat\\Sigma_X$', cap:'A matriz de covariância 12×12 é decomposta (Jacobi). O primeiro autovalor domina os demais: um único fator explica a maior parte da variação comum.',
     live:R => `\\hat\\mu_1/\\textstyle\\sum\\hat\\mu_j=${tn(100 * R.share, 1)}\\%,\\;\\;\\hat\\mu_1/\\hat\\mu_2=${tn(R.ah, 1)}\\;\\;(\\text{média simples: corr }${tn(R.cA, 2)})`},
    {t:'Cargas λᵢ', d:'fator = combinação ponderada', cap:'O fator é a soma das séries ponderada pelo primeiro autovetor; a carga λᵢ é a regressão de cada série no fator. A série com carga negativa entra com sinal trocado, o que a média simples não faz.',
     live:R => `\\hat\\lambda_{\\max}=${tn(R.lam[R.ib], 2)},\\;\\hat\\lambda_6=${tn(R.lam[5], 2)},\\;\\overline{\\lambda^2}=${tn(R.comm, 2)},\\;\\operatorname{corr}(\\hat f,f)=${tn(R.cF, 3)}`},
    {t:'Fator AR(1)', d:'$f_t=\\phi f_{t-1}+\\eta_t$', cap:'O fator estimado ganha dinâmica própria: um AR(1) por OLS. A projeção decai geometricamente para zero (a média do ciclo), com faixa de 80% que se abre com o horizonte.',
     live:R => `\\hat\\phi=${tn(R.phi, 3)},\\;\\hat\\sigma_\\eta=${tn(R.sig, 3)},\\;\\hat f_T=${tn(R.fh[R.T - 1], 2)}\\to\\hat f_{T+1}=${tn(R.ff[0], 2)}\\to\\hat f_{T+12}=${tn(R.ff[11], 2)}`},
    {t:'Projeção do painel', d:'$\\hat x_{i,T+h}=\\hat\\lambda_i\\hat f_{T+h}$', cap:'Multiplicando o fator projetado pelas cargas, o painel inteiro é previsto de uma vez: é o *nowcasting* da parte comum de cada indicador. O erro fica abaixo da régua (prever a média).',
     live:R => `\\hat x_{1,T+1}=${tn(R.lam[0], 2)}\\cdot${tn(R.ff[0], 2)}=${tn(R.proj[0][0], 2)},\\;\\;\\text{RMSE}=${tn(R.rP, 3)}\\;\\text{vs}\\;${tn(R.r0, 3)}\\;(\\text{média})`}
  ],
  live:R => `\\text{var. expl.}=${tn(100 * R.share, 0)}\\%,\\;\\operatorname{corr}(\\hat f,f)=${tn(R.cF, 2)},\\;\\hat\\phi=${tn(R.phi, 2)},\\;\\text{RMSE }${tn(R.rP, 2)}<${tn(R.r0, 2)}`,
  formula:[
    [[0, '\\mathbf x_t'], '=', [2, '\\Lambda f_t'], '+\\mathbf e_t', '\\qquad', [1, '\\hat\\Sigma_X\\mathbf v_1=\\hat\\mu_1\\mathbf v_1,\\;\\;\\hat f_t\\propto\\mathbf v_1\'\\mathbf x_t']],
    [[3, 'f_t=\\phi f_{t-1}+\\eta_t'], '\\qquad', [4, '\\hat{\\mathbf x}_{T+h}=\\hat\\Lambda\\,\\hat\\phi^{\\,h}\\hat f_T']]
  ],
  diagram(K, R){
    const T = R.T, win = 72, rows = R.order, ry = i => 40 + i * 20.5, ord = rows.map(i => R.lam[i]);
    const cmax = Math.max(...R.C.flat().map(Math.abs)), cv = R.C.map(r => r.map(v => Math.abs(v) / cmax));
    const sv = R.val.map(v => v), smax = sv[0];
    const fb = {x:300, y:128, w:140, h:52}, fF = R.fh.slice(T - win, T), fT = R.Fs.slice(T - win, T), flo = Math.min(...fF, ...fT), fhi = Math.max(...fF, ...fT);
    const pb = {x:484, y:212, w:178, h:58}, hist = 36, ph = R.fh.slice(T - hist, T), plo = Math.min(...ph, ...R.ff.map((v, h) => v - 1.28 * R.fsd[h])), phi = Math.max(...ph, ...R.ff.map((v, h) => v + 1.28 * R.fsd[h]));
    const split = pb.x + pb.w * hist / (hist + R.H), hb = {x:pb.x, y:pb.y, w:split - pb.x, h:pb.h, lo:plo, hi:phi}, fbx = {x:split, y:pb.y, w:pb.x + pb.w - split, h:pb.h, lo:plo, hi:phi};
    const pmx = Math.max(...R.proj.flat().map(Math.abs)), pv = rows.map(i => R.proj.map(p => .5 + .5 * p[i] / pmx));
    return `
      ${K.txt(64, 20, 'painel $x_{it}$, N = 12', {c:'t1', s:0})}
      ${K.box({x:10, y:28, w:112, h:254, s:0, n:0})}
      ${rows.map((i, k) => K.spark({x:18, y:ry(k) - 8, w:96, h:16, data:R.X.slice(T - win, T).map(v => v[i]), s:0, n:0, w2:1.1})).join('')}
      ${K.txt(150, 20, '$λ_i$', {c:'t1', s:2})}
      ${K.line(150, 30, 150, 280, {c:'dsh', s:2})}
      ${rows.map((i, k) => { const l = R.lam[i], w = Math.abs(l) * 24; return K.rect(f1(l >= 0 ? 150 : 150 - w), f1(ry(k) - 4), f1(Math.max(1, w)), 8, {c:'solid', s:2, n:2, rx:1.5, style:l < 0 ? 'fill:#b03a48' : ''}); }).join('')}
      ${K.links(rows.map((_, k) => [176, ry(k)]), [[262, 154]], {s:2, n:2, r:0})}
      ${K.op({x:262, y:154, r:14, t:'Σ', s:2, n:2})}
      ${K.edge([[276, 154], [300, 154]], {s:2})}
      ${K.txt(370, 120, 'fator $f_t$ estimado', {c:'t1', s:2})}
      ${K.box({x:300, y:128, w:140, h:52, s:2, n:2})}
      ${K.spark({...fb, x:306, w:128, y:132, h:44, data:fT, lo:flo, hi:fhi, s:2, n:0, hot:[], c:'ghost'})}
      ${K.spark({...fb, x:306, w:128, y:132, h:44, data:fF, lo:flo, hi:fhi, s:2, n:2})}
      ${K.txt(370, 194, `corr com o verdadeiro: ${nf(R.cF, 3)}`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(294, 20, 'PCA: covariância e autovalores', {c:'t2', s:1})}
      ${K.box({x:196, y:28, w:196, h:72, s:1, n:1})}
      ${K.grid({x:204, y:34, vals:cv, cw:5, ch:5, s:1, n:1})}
      ${K.bars({x:272, y:36, w:112, h:40, data:sv, lo:0, hi:smax, s:1, n:1, gap:.3})}
      ${K.txt(328, 94, `$μ_1$ = ${nf(100 * R.share, 0)}% da variância`, {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[262, 100], [262, 140]], {s:1, dash:true, flow:false, lbl:'$v_1$', lp:[270, 124], la:'start'})}
      ${K.edge([[440, 154], [484, 154]], {s:3})}
      ${card({x:484, y:132, w:96, h:44, t:'AR(1)', sub:`φ = ${nf(R.phi, 3)}`, s:3, n:3})}
      ${K.edge([[580, 154], [600, 154], [600, 192], [532, 192], [532, 176]], {s:3, lbl:'$z^{-1}$', lp:[566, 206]})}
      ${K.edge([[620, 154], [640, 154], [640, 212]], {s:4})}
      ${K.edge([[600, 154], [620, 154]], {s:3, noarrow:true, flow:false})}
      ${K.box({x:476, y:204, w:194, h:76, s:3, n:3, badge:false})}
      ${K.spark({...hb, data:ph, s:3, n:0, hot:[]})}
      ${bandSvg(R.ff.map((v, h) => v - 1.28 * R.fsd[h]), R.ff.map((v, h) => v + 1.28 * R.fsd[h]), fbx, 3, 3, .22)}
      ${K.curve(K.sv(R.ff, fbx), {s:3, n:3})}
      ${K.line(f1(split), pb.y - 2, f1(split), pb.y + pb.h + 2, {c:'dsh', s:3})}
      ${K.txt(573, 294, 'fator projetado · 80%', {c:'tm', s:3})}
      ${K.txt(568, 20, 'painel projetado $λ_i f_{T+h}$', {c:'t2', s:4})}
      ${K.box({x:476, y:28, w:194, h:86, s:4, n:4})}
      ${K.grid({x:484, y:34, vals:pv, cw:14.6, ch:5.6, s:4, n:4})}
      ${K.txt(573, 110, 'h = 1 … 12 →', {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 96, x1 = R.N - 1, nc = x1 - x0 + 1, rows = R.order, lo = -2.6, hi = 2.6, off = lo - 3 * (hi - lo);
    const Mh = rows.map(i => Array.from({length:nc}, (_, j) => { const t = x0 + j; return t < T ? clamp(R.X[t][i], lo, hi) : off; }));
    const Mp = rows.map(i => Array.from({length:nc}, (_, j) => { const t = x0 + j; return t >= T ? clamp(R.proj[t - T][i], lo, hi) : off; }));
    const series = rows.map(i => ({type:'line', data:R.X.slice(x0, T).map(v => v[i]), x0, s:0, col:'#b5bec7', w:.9, c:'thin'}));
    return {
      W:520, H:300, x:[x0, x1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:3},
      panels:[
        {h:.56, ylabel:'séries padronizadas e fator', y:[-3.2, 3.2], layers:[
          ...series,
          {type:'line', data:R.avg.slice(x0, T), x0, s:1, n:1, w:1.6, hot:[1], c:'only', label:'média simples'},
          {type:'line', data:R.X.slice(x0, T).map(v => v[R.ib]), x0, s:2, n:5, w:1.3, hot:[2], c:'only', label:'série de maior carga'},
          {type:'line', data:R.Fs.slice(x0, T), x0, s:2, col:INK, dash:true, w:1.3, label:'fator verdadeiro'},
          {type:'line', data:R.fh.slice(x0, T), x0, s:2, n:2, w:2.2, label:'fator PCA'},
          {type:'band', lo:R.ff.map((v, h) => v - 1.28 * R.fsd[h]), hi:R.ff.map((v, h) => v + 1.28 * R.fsd[h]), x0:T, s:3, n:3, op:.2},
          {type:'line', data:[R.fh[T - 1], ...R.ff], x0:T - 1, s:3, n:3, w:2.4, hot:[3], label:'AR(1)'}
        ]},
        {h:.44, noGrid:true, layers:[
          {type:'heat', M:Mh, min:lo, max:hi, s:0, n:0},
          {type:'heat', M:Mp, min:lo, max:hi, s:4, n:4}
        ]}
      ],
      readouts:[
        {label:'var. expl.', v:100 * R.share, dec:0, suf:'%', s:1},
        {label:'corr', v:R.cF, dec:2, s:2},
        {label:'$\\hat\\phi$', v:R.phi, dec:2, s:3}
      ]
    };
  }
});

})();
