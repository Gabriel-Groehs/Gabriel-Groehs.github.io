/* Laboratório · Estatística clássica: benchmarks e Box-Jenkins (ARIMA)
   Cada LAB.add descreve um modelo: diagrama técnico (K), fórmula (KaTeX), passos, execução (run) e gráfico.
   Exemplar de referência: SARIMA (modelo airline), com estimação real por soma de quadrados condicional. */
(function(){
'use strict';
const {K, M, tn} = LAB;

/* ===================================================================
   SARIMA(0,1,1)(0,1,1)₁₂ — o modelo airline
   =================================================================== */
LAB.add({
  id:'sarima', ord:40, tipo:'estat', fam:'bj', apps:['demanda','macro','energia'], topics:['sarima'],
  name:'SARIMA — o modelo airline',
  title:'SARIMA(0,1,1)(0,1,1)₁₂: duas diferenças e dois filtros de médias móveis sobre o log da série',
  oque:'Um ARIMA com uma camada sazonal multiplicativa: a série em log é diferenciada no lag 1 e no lag 12, e o que sobra é um MA(1)×MA(1) sazonal.',
  quando:'Séries mensais ou trimestrais com tendência e sazonalidade estáveis, variância que cresce com o nível e histórico de alguns anos.',
  limite:'Sazonalidade fixa e um único período; quebras, feriados móveis e múltiplos ciclos pedem regressão dinâmica, TBATS ou modelos de ML.',
  exec:'real',
  execNote:'Série mensal sintética gerada pelo próprio processo airline (θ = −0,38, Θ = −0,58). Os parâmetros são <b>reestimados</b> aqui por soma de quadrados condicional (CSS) sobre os 120 primeiros meses; os 24 finais são o teste.',
  summary:'Log, duas diferenças e o filtro MA(1)×MA(1)₁₂ transformam a série num ruído branco; a previsão refaz o caminho de volta e os pesos ψ abrem o leque de incerteza.',
  run(){
    const r = M.rng(11), N = 144, H = 24, T = N - H, burn = 40, th0 = -.38, TH0 = -.58, sd = .036;
    const e0 = Array.from({length:N + burn}, () => sd * M.randn(r)), z0 = [];
    for (let t = 0; t < N + burn; t++){
      if (t < 13){ z0.push(4.72 + .0095 * t + .11 * Math.sin(2 * Math.PI * t / 12) + .05 * Math.cos(4 * Math.PI * t / 12)); continue; }
      const w = e0[t] + th0 * e0[t - 1] + TH0 * e0[t - 12] + th0 * TH0 * e0[t - 13];
      z0.push(w + z0[t - 1] + z0[t - 12] - z0[t - 13]);
    }
    const z = z0.slice(burn), y = z.map(Math.exp), zt = z.slice(0, T);
    const d1 = zt.map((v, t) => t >= 1 ? v - zt[t - 1] : null);
    const w = zt.map((v, t) => t >= 13 ? v - zt[t - 1] - zt[t - 12] + zt[t - 13] : null);
    const css = (a, b) => { const e = Array(T).fill(0); let s = 0; for (let t = 13; t < T; t++){ e[t] = w[t] - a * e[t - 1] - b * e[t - 12] - a * b * e[t - 13]; s += e[t] * e[t]; } return {s, e}; };
    let best = {s:Infinity};
    for (let a = -.95; a <= .5; a += .01) for (let b = -.95; b <= .5; b += .01){ const c = css(a, b); if (c.s < best.s) best = {s:c.s, a, b, e:c.e}; }
    const th = best.a, TH = best.b, e = best.e, sig = Math.sqrt(best.s / (T - 13));
    const fit = zt.map((v, t) => t >= 13 ? Math.exp(v - e[t]) : null);
    const zf = zt.slice(), ef = e.slice();
    for (let h = 0; h < H; h++){ const t = T + h; ef.push(0); zf.push(th * ef[t - 1] + TH * ef[t - 12] + th * TH * ef[t - 13] + zf[t - 1] + zf[t - 12] - zf[t - 13]); }
    const c = Array(H + 14).fill(0); c[0] = 1; c[1] = th; c[12] = TH; c[13] = th * TH;
    const psi = []; for (let j = 0; j < H; j++) psi.push(c[j] + (psi[j - 1] || 0) + (psi[j - 12] || 0) - (psi[j - 13] || 0));
    const sdh = psi.map((_, h) => sig * Math.sqrt(M.sum(psi.slice(0, h + 1).map(p => p * p))));
    const fz = zf.slice(T), fc = fz.map(Math.exp);
    const band = q => ({lo:fz.map((v, h) => Math.exp(v - q * sdh[h])), hi:fz.map((v, h) => Math.exp(v + q * sdh[h]))});
    const test = y.slice(T), mape = 100 * M.mean(test.map((v, i) => Math.abs(v - fc[i]) / v));
    const mase = M.mase(test, fc, y.slice(0, T), 12);
    const res = e.slice(13), m = M.mean(res), den = M.sum(res.map(v => (v - m) ** 2)), nR = res.length;
    const acfE = k => M.sum(res.slice(k).map((v, i) => (v - m) * (res[i] - m))) / den;
    let Q = 0; for (let k = 1; k <= 24; k++) Q += acfE(k) ** 2 / (nR - k); Q *= nR * (nR + 2);
    const df = 22, wh = (Math.cbrt(Q / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df)), lb = 1 - (window.TS ? TS.normCdf(wh) : .5);
    const wv = w.slice(13), mw = M.mean(wv), dw = M.sum(wv.map(v => (v - mw) ** 2));
    const acfW = Array.from({length:24}, (_, k) => M.sum(wv.slice(k + 1).map((v, i) => (v - mw) * (wv[i] - mw))) / dw);
    return {N, H, T, z, y, d1, w, e, th, TH, sig, fit, fc, b95:band(1.96), b80:band(1.2816), mape, mase, Q, lb, acfW, psi, sdh, zf};
  },
  steps:[
    {t:'Série e log', d:'$z_t=\\ln y_t$', cap:'A série mensal cresce e a amplitude sazonal cresce junto. O logaritmo transforma a sazonalidade multiplicativa em aditiva e estabiliza a variância.',
     live:R => `y_T=${tn(R.y[R.T - 1], 1)}\\;\\Rightarrow\\; z_T=\\ln ${tn(R.y[R.T - 1], 1)}=${tn(R.z[R.T - 1], 4)}`},
    {t:'Diferença regular', d:'$(1-B)$ remove a tendência', cap:'O operador de defasagem B desloca a série um mês. Subtrair a série defasada, (1−B)z, elimina a tendência: o que resta é a variação mensal.',
     live:R => `\\nabla z_T=z_T-z_{T-1}=${tn(R.z[R.T - 1], 4)}-${tn(R.z[R.T - 2], 4)}=${tn(R.d1[R.T - 1], 4)}`},
    {t:'Diferença sazonal', d:'$(1-B^{12})$ remove o ciclo', cap:'A diferença sazonal compara cada mês com o mesmo mês do ano anterior. A série w resultante é estacionária, e a sua ACF tem picos isolados nos lags 1 e 12: a assinatura de um MA(1)×MA(1)₁₂.',
     live:R => `w_T=\\nabla z_T-\\nabla z_{T-12}=${tn(R.w[R.T - 1], 4)}\\quad r_1=${tn(R.acfW[0], 2)},\\; r_{12}=${tn(R.acfW[11], 2)}`},
    {t:'Filtro MA e estimação', d:'$\\hat\\theta,\\hat\\Theta$ por CSS', cap:'Os dois parâmetros são escolhidos para minimizar a soma dos quadrados dos resíduos ε̂. Com os valores estimados, o resíduo passa no teste de Ljung-Box: não sobrou estrutura para modelar.',
     live:R => `\\hat\\theta=${tn(R.th, 2)},\\;\\hat\\Theta=${tn(R.TH, 2)},\\;\\hat\\sigma=${tn(R.sig, 4)},\\;Q_{24}=${tn(R.Q, 1)}\\;(p=${tn(R.lb, 2)})`},
    {t:'Previsão e leque', d:'integra e volta ao nível', cap:'A previsão percorre o caminho inverso: projeta w com os choques conhecidos, soma as duas diferenças de volta e aplica exp. Os pesos ψ acumulam a incerteza a cada passo, o que abre o leque.',
     live:R => `\\hat y_{T+1}=e^{\\hat z_{T+1}}=${tn(R.fc[0], 1)}\\;\\;[${tn(R.b95.lo[0], 1)};\\,${tn(R.b95.hi[0], 1)}]_{95\\%}\\quad\\text{MAPE}=${tn(R.mape, 1)}\\%`}
  ],
  live:R => `\\hat y_{T+h}:\\;${tn(R.fc[0], 0)},\\,${tn(R.fc[1], 0)},\\,${tn(R.fc[2], 0)},\\dots\\quad \\text{MASE}_{12}=${tn(R.mase, 2)}`,
  formula:[
    [[0, 'z_t=\\ln y_t'], '\\qquad', [1, '(1-B)'], [2, '(1-B^{12})'], 'z_t', '=', [3, '(1+\\theta B)(1+\\Theta B^{12})\\,\\varepsilon_t']],
    [[3, '(\\hat\\theta,\\hat\\Theta)=\\arg\\min\\textstyle\\sum_t\\hat\\varepsilon_t^{2}'], '\\qquad', [4, '\\hat y_{T+h}=\\exp(\\hat z_{T+h}),\\;\\; \\operatorname{Var}=\\sigma^2\\textstyle\\sum_{j<h}\\psi_j^{2}']]
  ],
  diagram(K, R){
    const T = R.T, yTr = R.y.slice(0, T), wv = R.w.slice(13), ev = R.e.slice(13);
    const tail = R.y.slice(T - 30, T), lo = Math.min(...tail, ...R.b95.lo), hi = Math.max(...tail, ...R.b95.hi);
    const ob = {x:18, y:198, w:68, h:48, lo, hi}, fb = {x:86, y:198, w:66, h:48, lo, hi};
    const bandD = (() => { const X = i => fb.x + i / (R.H - 1) * fb.w, Y = v => fb.y + fb.h - (v - lo) / (hi - lo) * fb.h; let d = ''; R.b95.hi.forEach((v, i) => { d += (i ? 'L' : 'M') + LAB.f1(X(i)) + ' ' + LAB.f1(Y(v)); }); for (let i = R.H - 1; i >= 0; i--) d += 'L' + LAB.f1(X(i)) + ' ' + LAB.f1(Y(R.b95.lo[i])); return d + 'Z'; })();
    return `
      ${K.txt(58, 26, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:34, w:96, h:72, s:0, n:0})}
      ${K.spark({x:18, y:44, w:80, h:52, data:yTr, s:0, n:0, fill:true})}
      ${K.edge([[106, 70], [122, 70]], {s:0})}
      ${K.box({x:122, y:50, w:66, h:40, t:'ln', sub:'estabiliza', s:0, n:0, badge:false})}
      ${K.edge([[188, 70], [214, 70]], {s:1, lbl:'$z_t$', lp:[198, 62]})}
      ${K.op({x:226, y:70, t:'Σ', s:1, n:1})}
      ${K.edge([[201, 70], [201, 104]], {s:1, flow:false})}
      ${K.delay({x:182, y:104, s:1, n:1, t:'$B$'})}
      ${K.edge([[220, 117], [226, 117], [226, 82]], {s:1})}
      ${K.txt(236, 100, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[238, 70], [318, 70]], {s:1, n:1, hot:[1, 2], lbl:'$∇z_t$', lp:[264, 62]})}
      ${K.op({x:330, y:70, t:'Σ', s:2, n:2})}
      ${K.edge([[292, 70], [292, 104]], {s:2, flow:false})}
      ${K.delay({x:273, y:104, s:2, n:2, t:'$B^{12}$'})}
      ${K.edge([[311, 117], [330, 117], [330, 82]], {s:2})}
      ${K.txt(340, 100, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.txt(201, 148, '$Bz_t=z_{t-1}$', {c:'tm', s:1, n:1, hot:[1]})}
      ${K.txt(296, 148, '$B^{12}z_t=z_{t-12}$', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[342, 70], [372, 70]], {s:2})}
      ${K.txt(428, 26, '$w_t$ estacionária', {c:'t1', s:2})}
      ${K.box({x:372, y:34, w:112, h:72, s:2, n:2})}
      ${K.spark({x:380, y:44, w:96, h:52, data:wv, s:2, n:2})}
      ${K.edge([[484, 70], [500, 70]], {s:2, dash:true, flow:false})}
      ${K.txt(585, 26, 'ACF de $w_t$', {c:'t1', s:2})}
      ${K.box({x:500, y:34, w:170, h:72, s:2, n:2, badge:false})}
      ${K.line(508, 70, 662, 70, {s:2, c:'dsh'})}
      ${K.bars({x:508, y:42, w:154, h:56, data:R.acfW, lo:-.5, hi:.5, signed:true, s:2, n:2})}
      ${K.txt(511.2, 102, '1', {c:'tm', s:2})}${K.txt(511.2 + 11 * 154 / 24, 102, '12', {c:'tm', s:2})}${K.txt(511.2 + 23 * 154 / 24, 102, '24', {c:'tm', s:2})}
      ${K.edge([[428, 106], [428, 186]], {s:3})}
      ${K.box({x:372, y:186, w:112, h:70, t:'MA(1)×MA(1)$_{12}$', sub:[`$θ$ = ${LAB.nf(R.th, 2)}`, `$Θ$ = ${LAB.nf(R.TH, 2)}`], s:3, n:3})}
      ${K.edge([[484, 221], [500, 221]], {s:3})}
      ${K.txt(585, 178, 'resíduo $ε_t$: ruído branco', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:500, y:186, w:170, h:70, s:3, n:3, badge:false})}
      ${K.spark({x:508, y:196, w:100, h:50, data:ev, s:3, n:3})}
      ${K.txt(640, 216, 'Ljung-Box', {c:'tm', s:3})}
      ${K.txt(640, 232, `p = ${LAB.nf(R.lb, 2)}`, {c:'tmb', s:3, n:3})}
      ${K.edge([[372, 221], [340, 221]], {s:4})}
      ${K.box({x:188, y:186, w:152, h:70, t:'Integra', sub:['$(1-B)^{-1}(1-B^{12})^{-1}$', 'repõe nível e sazonalidade'], s:4, n:4})}
      ${K.edge([[188, 221], [160, 221]], {s:4, lbl:'exp', lp:[174, 214]})}
      ${K.txt(85, 178, 'previsão com leque de 95%', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:10, y:186, w:150, h:70, s:4, n:4, badge:false})}
      ${K.spark({...ob, data:tail, s:4, n:0, hot:[]})}
      <path class="rc" d="${bandD}" data-s="4" data-h="" style="--bc:${LAB.col(4)};fill:var(--bc);fill-opacity:.2;stroke:none"/>
      ${K.curve(K.sv(R.fc, fb), {s:4, n:4})}
      ${K.line(86, 194, 86, 250, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T;
    return {
      W:520, H:300, x:[0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.7, ylabel:'passageiros (mil)', layers:[
          {type:'line', data:R.y.slice(0, T), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.fit, s:3, n:3, w:1.3, label:'ajuste 1 passo', hot:[3]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.y.slice(T), x0:T, s:4, c:'obs', r:2, label:'real (teste)'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.3, label:'previsão', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.3, ylabel:'$∇z$ · $w$ · resíduo', layers:[
          {type:'line', data:R.d1, s:1, n:1, w:1.1, hot:[1], c:'only'},
          {type:'line', data:R.w, s:2, n:2, w:1.1, hot:[2], c:'only'},
          {type:'bars', data:R.e.map((v, t) => t >= 13 ? v : null), s:3, n:3, wf:.7}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\theta$', v:R.th, dec:2, s:3},
        {label:'$\\hat\\Theta$', v:R.TH, dec:2, s:3},
        {label:'MAPE', v:R.mape, dec:1, suf:'%', s:4},
        {label:'MASE', v:R.mase, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   Utilidades locais dos laboratórios de benchmarks e Box-Jenkins
   =================================================================== */
const f1 = LAB.f1, col = LAB.col;
const nm = (v, d = 2) => LAB.nf(v, d).replace('-', '−');
const nul = n => Array(Math.max(0, n)).fill(null);
const acfOf = (a, L) => { const m = M.mean(a), n = a.length; let d = 0; a.forEach(v => { d += (v - m) ** 2; }); return Array.from({length:L}, (_, k) => { let s = 0; for (let t = k + 1; t < n; t++) s += (a[t] - m) * (a[t - k - 1] - m); return s / d; }); };
const pacfOf = (a, L) => { const r = [1, ...acfOf(a, L)], out = []; let prev = []; for (let k = 1; k <= L; k++){ let num = r[k], den = 1; for (let j = 1; j < k; j++){ num -= prev[j - 1] * r[k - j]; den -= prev[j - 1] * r[j]; } const p = num / den, cur = []; for (let j = 1; j < k; j++) cur.push(prev[j - 1] - p * prev[k - j - 1]); cur.push(p); prev = cur; out.push(p); } return out; };
const psiOf = (phi, theta, H) => { const psi = [1]; for (let j = 1; j < H; j++){ let v = j <= theta.length ? theta[j - 1] : 0; phi.forEach((f, i) => { if (j - i - 1 >= 0) v += f * psi[j - i - 1]; }); psi.push(v); } return psi; };
const fanSd = (psi, sig) => { let s = 0; return psi.map(p => { s += p * p; return sig * Math.sqrt(s); }); };
const ljung = (res, L, np) => { const m = M.mean(res), n = res.length, den = M.sum(res.map(v => (v - m) ** 2)); let Q = 0; for (let k = 1; k <= L; k++){ let s = 0; for (let t = k; t < n; t++) s += (res[t] - m) * (res[t - k] - m); Q += (s / den) ** 2 / (n - k); } Q *= n * (n + 2); const df = Math.max(1, L - np), wh = (Math.cbrt(Q / df) - (1 - 2 / (9 * df))) / Math.sqrt(2 / (9 * df)); return {Q, df, p:1 - (window.TS ? TS.normCdf(wh) : .5)}; };
const maC = (a, k) => a.map((_, i) => { const h = (k - 1) / 2; if (i < h || i + h >= a.length) return null; let s = 0; for (let j = i - h; j <= i + h; j++) s += a[j]; return s / k; });
/* faixa fechada (lo/hi podem ter nulls) desenhada dentro de uma área b = {x,y,w,h,lo,hi} do diagrama */
const bandD = (lo, hi, b) => { const n = lo.length, X = i => b.x + i / (n - 1) * b.w, Y = v => b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h; const ix = lo.map((v, i) => i).filter(i => lo[i] != null && isFinite(lo[i])); let d = ''; ix.forEach((i, j) => { d += (j ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(hi[i])); }); for (let j = ix.length - 1; j >= 0; j--) d += 'L' + f1(X(ix[j])) + ' ' + f1(Y(lo[ix[j]])); return d + 'Z'; };
const band = (lo, hi, b, s, n, op = .2) => `<path class="rc" d="${bandD(lo, hi, b)}" data-s="${s}" data-h="" style="--bc:${col(n)};fill:var(--bc);fill-opacity:${op};stroke:none"/>`;
/* triângulo de ganho (amplificador), com o vértice na direção do fluxo: 'r' | 'l' | 'u' | 'd' */
const gain = (cx, cy, dir, t, o = {}) => {
  const s = o.s || 0, n = o.n ?? s, hot = o.hot ?? [n], a = o.a || 16, b = o.b || 16;
  const P = {r:[[cx - b, cy - a], [cx + b, cy], [cx - b, cy + a]], l:[[cx + b, cy - a], [cx - b, cy], [cx + b, cy + a]],
    u:[[cx - a, cy + b], [cx, cy - b], [cx + a, cy + b]], d:[[cx - a, cy - b], [cx, cy + b], [cx + a, cy - b]]}[dir];
  const tx = dir === 'r' ? cx - b * .32 : dir === 'l' ? cx + b * .32 : cx, ty = dir === 'u' ? cy + b * .56 : dir === 'd' ? cy - b * .12 : cy + 4;
  const ghost = o.ghost ? ';fill:none;stroke-dasharray:3 3' : '';
  return `<path class="rc gn" d="M${P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}Z" data-s="${s}" data-h="${[].concat(hot).join(' ')}" style="--bc:${col(n)}${ghost}"/>` + (t ? K.txt(f1(tx), f1(ty), t, {c:'tc', s, n}) : '');
};
const dot = (x, y, s, n) => K.circle(x, y, 2.8, {c:'solid', s, n:n ?? s});
/* contorno de limitação do motor: em K.box, título (12,4 px) e subtítulo ficam a 13,2 px de linha de base e as caixas
   de texto da Source Sans 3 se sobrepõem ~2,5 px (o lint acusa). Um subscrito vazio no título ativa o respiro de +3 px. */
const tt = t => t + '$_{}$';

/* ===================================================================
   Benchmarks ingênuos: naive, sazonal ingênuo, drift e média
   =================================================================== */
LAB.add({
  id:'naive', ord:10, tipo:'estat', fam:'bench', apps:['demanda','escala','financas'], topics:['baselines'],
  name:'Benchmarks ingênuos — a régua',
  title:'Naive, sazonal ingênuo, drift e média histórica sobre a mesma série, medidos na mesma escala (MASE)',
  oque:'Quatro regras fixas que quase não estimam nada: repetir o último valor (*naive*), repetir o mesmo mês do último ciclo (sazonal ingênuo), estender a reta entre o primeiro e o último ponto (*drift*) e usar a média histórica.',
  quando:'Sempre: são o piso de desempenho e a escala do erro. O naive é ótimo para passeios aleatórios (preços, câmbio); o sazonal ingênuo, quando a sazonalidade estável domina.',
  limite:'Cada regra captura um só traço da série: o sazonal ingênuo perde o nível quando há tendência, o drift ignora a sazonalidade e a média ignora tudo que não for um nível constante.',
  exec:'real',
  execNote:'Série mensal sintética com tendência, sazonalidade e ruído AR(1). As quatro previsões são calculadas aqui sobre os <b>96 meses de treino</b>; o MASE divide o MAE nos 24 meses de teste pelo MAE do sazonal ingênuo dentro da amostra (barras do painel de baixo).',
  summary:'Quatro operadores sobre a mesma série, quatro previsões e uma só escala: o MASE de cada benchmark é a régua que qualquer modelo deste atlas precisa superar.',
  run(){
    const N = 120, T = 96, H = 24, m = 12;
    const y = M.series({n:N, m, level:100, trend:.36, amp:11, noise:2.2, phi:.5, seed:17, amp2:.3});
    const tr = y.slice(0, T), test = y.slice(T), yT = tr[T - 1], y1 = tr[0], b = (yT - y1) / (T - 1), mu = M.mean(tr);
    const fc = {
      naive:test.map(() => yT),
      snaive:test.map((_, h) => tr[T + h - m * (Math.floor(h / m) + 1)]),
      drift:test.map((_, h) => yT + (h + 1) * b),
      mean:test.map(() => mu)
    };
    const keys = ['naive', 'snaive', 'drift', 'mean'];
    const sdiff = tr.map((v, t) => t >= m ? Math.abs(v - tr[t - m]) : null), scale = M.mean(sdiff.slice(m));
    const mae = {}, mase = {}, cum = {};
    keys.forEach(k => { mae[k] = M.mae(test, fc[k]); mase[k] = mae[k] / scale; let s = 0; cum[k] = test.map((v, h) => (s += Math.abs(v - fc[k][h])) / (h + 1) / scale); });
    const best = keys.reduce((a, k) => mase[k] < mase[a] ? k : a, 'naive');
    return {N, T, H, m, y, tr, test, yT, y1, b, mu, fc, keys, sdiff, scale, mae, mase, cum, best};
  },
  steps:[
    {t:'Série e origem', d:'treino $y_1,\\dots,y_T$', cap:'A série mensal tem tendência e sazonalidade. Os 96 primeiros meses são o treino; a origem T separa os 24 meses de teste, que nenhum benchmark enxerga.',
     live:R => `T=${R.T},\\;\\; y_1=${tn(R.y1, 1)},\\;\\; y_T=${tn(R.yT, 1)},\\;\\; \\bar y=${tn(R.mu, 1)},\\;\\; m=${R.m}`},
    {t:'Naive', d:'repete $y_T$', cap:'O naive (*random walk*) aplica o operador de defasagem $B^h$ ancorado na origem: a previsão de qualquer horizonte é a última observação. É o ótimo para um passeio aleatório.',
     live:R => `\\hat y_{T+h}=y_T=${tn(R.yT, 1)}\\;\\;\\forall h\\qquad \\text{MAE}=${tn(R.mae.naive, 2)}`},
    {t:'Sazonal ingênuo', d:'repete o último ciclo', cap:'O sazonal ingênuo copia o mesmo mês do último ano: o operador $B^{12}$ desloca um ciclo inteiro (faixa destacada) para a frente. Acerta a forma sazonal, mas fica preso ao nível do ano passado.',
     live:R => `\\hat y_{T+1}=\\hat y_{T+13}=y_{T-11}=${tn(R.fc.snaive[0], 1)}\\qquad \\text{MAE}=${tn(R.mae.snaive, 2)}`},
    {t:'Drift', d:'reta do 1º ao último ponto', cap:'O drift é um passeio aleatório com deriva: a inclinação $b$ é a variação média por mês entre a primeira e a última observação (corda tracejada), estendida em linha reta a partir de $y_T$.',
     live:R => `b=\\dfrac{y_T-y_1}{T-1}=\\dfrac{${tn(R.yT, 1)}-${tn(R.y1, 1)}}{${R.T - 1}}=${tn(R.b, 3)}\\qquad \\text{MAE}=${tn(R.mae.drift, 2)}`},
    {t:'Média histórica', d:'$\\bar y$ para todo $h$', cap:'A média histórica dá o mesmo peso a todo o passado. Só é ótima para ruído branco em torno de um nível fixo; com tendência, fica longe do presente.',
     live:R => `\\bar y=\\tfrac{1}{T}\\textstyle\\sum_{t}y_t=${tn(R.mu, 1)}\\qquad \\text{MAE}=${tn(R.mae.mean, 2)}`},
    {t:'Régua MASE', d:'erro ÷ escala in-sample', cap:'O MASE divide o erro de teste por uma escala in-sample: o erro médio $|y_t-y_{t-12}|$ que o sazonal ingênuo comete dentro do treino (barras). Abaixo de 1, o método erra menos fora da amostra do que essa régua erra dentro dela.',
     live:R => `\\text{escala}=${tn(R.scale, 2)}\\quad\\text{MASE: N }${tn(R.mase.naive, 2)},\\;\\text{SN }${tn(R.mase.snaive, 2)},\\;\\text{D }${tn(R.mase.drift, 2)},\\;\\bar y\\;${tn(R.mase.mean, 2)}`}
  ],
  live:R => { const nmz = {naive:'naive', snaive:'sazonal ingênuo', drift:'drift', mean:'média'}; return `\\text{régua a bater: ${nmz[R.best]}},\\;\\;\\text{MASE}=${tn(R.mase[R.best], 2)}`; },
  formula:[
    [[0, 'y_1,\\dots,y_T'], '\\;\\to\\;', [1, '\\hat y^{\\,\\text{N}}_{T+h}=y_T'], '\\quad', [2, '\\hat y^{\\,\\text{SN}}_{T+h}=y_{T+h-m(k+1)},\\;\\;k=\\lfloor\\tfrac{h-1}{m}\\rfloor']],
    [[3, '\\hat y^{\\,\\text{D}}_{T+h}=y_T+h\\,\\tfrac{y_T-y_1}{T-1}'], '\\quad', [4, '\\hat y^{\\,\\text{M}}_{T+h}=\\bar y'], '\\quad', [5, '\\text{MASE}=\\dfrac{\\text{MAE}_{\\text{teste}}}{\\frac{1}{T-m}\\sum_{t>m}|y_t-y_{t-m}|}']]
  ],
  diagram(K, R){
    const rows = [58, 124, 190, 256], nT = 36, n = nT + R.H, tail = R.tr.slice(R.T - nT);
    const all = [...tail, ...R.test, ...R.keys.flatMap(k => R.fc[k])], lo = Math.min(...all), hi = Math.max(...all);
    const gx = 346, gw = 156, X = i => gx + i / (n - 1) * gw, xo = f1(X(nT - .5));
    const ops = [
      {t:'Naive', sub:`$y_T$ = ${nm(R.yT, 1)}`, op:'$B^h$'},
      {t:'Sazonal ingênuo', sub:'repete o último ciclo', op:'$B^{12}$'},
      {t:'Drift', sub:`$b$ = ${nm(R.b, 3)} por mês`, op:'+$hb$'},
      {t:'Média histórica', sub:`$ȳ$ = ${nm(R.mu, 1)}`, op:'$Σ/T$'}
    ];
    const mx = Math.max(...R.keys.map(k => R.mase[k])), bwf = v => v / mx * 100, x1 = f1(528 + bwf(1));
    let s = `
      ${K.txt(62, 104, 'Série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:112, w:108, h:90, s:0, n:0})}
      ${K.spark({x:14, y:122, w:96, h:70, data:R.tr, s:0, n:0, fill:true})}
      ${K.txt(62, 218, `T = ${R.T} · teste ${R.H}`, {c:'tm', s:0, n:0, hot:[0]})}
      ${K.txt(230, 16, 'OPERADOR', {c:'th', s:1})}
      ${K.txt(424, 16, 'CONSTRUÇÃO SOBRE A SÉRIE', {c:'th', s:1})}
      ${K.txt(597, 16, 'MASE NO TESTE', {c:'th', s:5})}
      ${K.line(x1, 28, x1, 284, {c:'dsh', s:5, n:5, hot:[5]})}
      ${K.txt(x1, 296, 'MASE = 1', {c:'tm', s:5})}`;
    ops.forEach((o, i) => {
      const k = i + 1, key = R.keys[i], yc = rows[i], gy = yc - 20, gh = 40, b = {x:gx, y:gy, w:gw, h:gh, lo, hi};
      const Y = v => gy + gh - (v - lo) / ((hi - lo) || 1) * gh;
      const fcp = key === 'mean' ? [...nul(nT), ...R.fc[key]] : [...nul(nT - 1), R.yT, ...R.fc[key]];
      s += K.edge([[116, 157], [128, 157], [128, yc], [140, yc]], {s:k});
      s += K.box({x:140, y:yc - 22, w:122, h:44, t:tt(o.t), sub:o.sub, s:k, n:k});
      s += K.edge([[262, yc], [282, yc]], {s:k});
      s += K.delay({x:282, y:yc - 13, t:o.op, s:k, n:k});
      s += K.edge([[320, yc], [340, yc]], {s:k});
      s += K.box({x:340, y:yc - 25, w:168, h:50, s:k, n:k, badge:false});
      if (key === 'snaive') s += K.rect(f1(X(nT - 12.5)), gy - 2, f1(X(nT - .5) - X(nT - 12.5)), gh + 4, {s:k, n:k, hot:[k], rx:2});
      s += K.line(xo, gy - 2, xo, gy + gh + 2, {c:'dsh', s:k});
      if (key === 'drift') s += K.curve(K.sv([...tail.map((_, j) => R.y1 + (R.T - nT + j) * R.b), ...nul(R.H)], b), {s:k, n:k, dash:true, c:'thin', hot:[]});
      if (key === 'mean') s += K.curve(K.sv([...tail.map(() => R.mu), ...nul(R.H)], b), {s:k, n:k, dash:true, c:'thin', hot:[]});
      s += K.spark({...b, data:[...tail, ...nul(R.H)], s:k, n:0, hot:[]});
      s += K.curve(K.sv([...nul(nT), ...R.test], b), {s:k, col:'#8795a1', dash:true, c:'thin', hot:[]});
      s += K.curve(K.sv(fcp, b), {s:k, n:k});
      if (key === 'naive' || key === 'drift') s += K.circle(f1(X(nT - 1)), f1(Y(R.yT)), 3, {c:'solid', s:k, n:k});
      const bw = bwf(R.mase[key]);
      s += K.rect(528, yc - 7, f1(bw), 14, {c:'solid', s:5, n:k, hot:[5], rx:2});
      s += K.txt(f1(528 + bw + 5), yc + 4, nm(R.mase[key], 2), {c:'tmb', a:'start', s:5, n:k});
      if (key === R.best) s += K.txt(f1(528 + bw + 36), yc + 4, '← melhor', {c:'tm', a:'start', s:5, n:k, hot:[5]});
    });
    return s;
  },
  chart(R){
    const T = R.T, x0 = 48, lbl = ['naive', 'sazonal ingênuo', 'drift', 'média'];
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      origin:{x:T - .5, label:'origem T', s:0},
      panels:[
        {h:.68, ylabel:'vendas (mil un.)', layers:[
          {type:'line', pts:R.tr.slice(x0).map((v, i) => [x0 + i, v]), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'dots', data:R.test, x0:T, s:0, c:'obs', col:'#14202b', r:2, label:'real (teste)'},
          ...R.keys.map((k, i) => k === 'mean'
            ? {type:'line', data:R.fc[k], x0:T, s:i + 1, n:i + 1, w:2, label:lbl[i], hot:[i + 1]}
            : {type:'line', data:[R.yT, ...R.fc[k]], x0:T - 1, s:i + 1, n:i + 1, w:2, label:lbl[i], hot:[i + 1]})
        ]},
        {h:.32, ylabel:'|erro| ÷ escala', layers:[
          {type:'bars', data:R.sdiff.slice(x0).map(v => v / R.scale), x0, s:5, n:5, wf:.55},
          {type:'hline', y:1, s:5, n:5},
          ...R.keys.map((k, i) => ({type:'line', data:R.cum[k], x0:T, s:i + 1, n:i + 1, w:1.6, hot:[i + 1]}))
        ]}
      ],
      readouts:R.keys.map((k, i) => ({label:'MASE ' + ['naive', 'sazonal', 'drift', 'média'][i], v:R.mase[k], dec:2, s:i + 1, n:i + 1}))
    };
  }
});

/* ===================================================================
   AR(p): autorregressivo de ordem 2 com raízes complexas
   =================================================================== */
LAB.add({
  id:'ar', ord:10, tipo:'estat', fam:'bj', apps:['macro','financas','operacoes'], topics:['ar_models'],
  name:'AR(p) — memória dos valores passados',
  title:'AR(2) com raízes complexas: linha de atrasos, pesos φ por MQO e Yule-Walker, previsão que reverte à média',
  oque:'O valor de hoje é uma combinação linear dos $p$ valores anteriores mais um choque, $y_t=c+\\phi_1y_{t-1}+\\dots+\\phi_py_{t-p}+\\varepsilon_t$. A dinâmica inteira está nas raízes do polinômio $\\phi(z)$.',
  quando:'Séries estacionárias e persistentes: hiato do produto, spreads, taxas de utilização, fatores macro de modelos de risco. A PACF que corta no lag $p$ é a assinatura.',
  limite:'Exige estacionariedade (raízes de $\\phi(z)$ fora do círculo unitário). Com $\\phi$ perto de 1 a série vira passeio aleatório; choques com memória finita pedem termos MA.',
  exec:'real',
  execNote:'Série sintética de um AR(2) com $\\phi_1=1{,}05$ e $\\phi_2=-0{,}45$. Os coeficientes são <b>reestimados</b> aqui por MQO condicional e conferidos por Yule-Walker nos 180 primeiros pontos; os 20 finais são o teste.',
  summary:'A saída realimenta a linha de atrasos, os pesos φ somam o passado e as raízes inversas dentro do círculo garantem a reversão: a previsão oscila, amortece e converge para μ, com um leque que se estabiliza.',
  run(){
    const N = 200, H = 20, T = N - H, burn = 100, p1 = 1.05, p2 = -.45, mu0 = 50, c0 = mu0 * (1 - p1 - p2), sd = 1.2;
    const r = M.rng(5), e = Array.from({length:N + burn}, () => sd * M.randn(r)), y0 = [];
    for (let t = 0; t < N + burn; t++) y0.push(t < 2 ? mu0 : c0 + p1 * y0[t - 1] + p2 * y0[t - 2] + e[t]);
    const y = y0.slice(burn), eps = e.slice(burn), tr = y.slice(0, T);
    const X = [], Yv = []; for (let t = 2; t < T; t++){ X.push([1, tr[t - 1], tr[t - 2]]); Yv.push(tr[t]); }
    const [c, a1, a2] = M.ols(X, Yv);
    const ac = acfOf(tr, 12), pc = pacfOf(tr, 12), yw = M.solve([[1, ac[0]], [ac[0], 1]], [ac[0], ac[1]]);
    const fit = tr.map((v, t) => t >= 2 ? c + a1 * tr[t - 1] + a2 * tr[t - 2] : null);
    const res = tr.map((v, t) => t >= 2 ? v - fit[t] : null), rv = res.slice(2), sig = Math.sqrt(M.sum(rv.map(v => v * v)) / (rv.length - 3));
    const mu = c / (1 - a1 - a2), ybar = M.mean(tr), disc = a1 * a1 + 4 * a2;
    let lam, cyc = NaN;
    if (disc < 0){ const md = Math.sqrt(-a2), ang = Math.acos(a1 / (2 * md)); lam = [[md * Math.cos(ang), md * Math.sin(ang)], [md * Math.cos(ang), -md * Math.sin(ang)]]; cyc = 2 * Math.PI / ang; }
    else lam = [[(a1 + Math.sqrt(disc)) / 2, 0], [(a1 - Math.sqrt(disc)) / 2, 0]];
    const lm = Math.max(...lam.map(l => Math.hypot(l[0], l[1])));
    const yf = tr.slice(); for (let h = 0; h < H; h++){ const t = T + h; yf.push(c + a1 * yf[t - 1] + a2 * yf[t - 2]); }
    const fc = yf.slice(T), psi = psiOf([a1, a2], [], H), sdh = fanSd(psi, sig);
    const bd = q => ({lo:fc.map((v, h) => v - q * sdh[h]), hi:fc.map((v, h) => v + q * sdh[h])});
    const test = y.slice(T), rmse = M.rmse(test, fc), lb = ljung(rv, 12, 2);
    const half = Math.log(.5) / Math.log(lm), sdInf = sig * Math.sqrt(M.sum(psiOf([a1, a2], [], 400).map(p => p * p)));
    return {N, H, T, y, tr, eps, c, a1, a2, yw, ac, pc, fit, res, sig, mu, ybar, lam, lm, cyc, fc, psi, sdh, b95:bd(1.96), b80:bd(1.2816), test, rmse, lb, half, sdInf};
  },
  steps:[
    {t:'Linha de atrasos', d:'$B$ guarda o passado', cap:'O choque ε entra no somador e a saída y realimenta uma linha de atrasos: cada bloco B guarda o valor do período anterior. É a forma de filtro recursivo (IIR) do modelo autorregressivo.',
     live:R => `By_T=y_{T-1}=${tn(R.tr[R.T - 2], 2)},\\quad B^2y_T=y_{T-2}=${tn(R.tr[R.T - 3], 2)},\\quad B^3y_T=${tn(R.tr[R.T - 4], 2)}`},
    {t:'Identificação', d:'PACF corta em $p=2$', cap:'A ACF decai como senoide amortecida e a PACF corta depois do lag 2: a assinatura de um AR(2). O terceiro atraso fica tracejado, com peso praticamente nulo.',
     live:R => `r_1=${tn(R.ac[0], 2)},\\; r_2=${tn(R.ac[1], 2)}\\qquad \\alpha_{11}=${tn(R.pc[0], 2)},\\;\\alpha_{22}=${tn(R.pc[1], 2)},\\;\\alpha_{33}=${tn(R.pc[2], 2)}\\;\\;(\\text{banda }\\pm${tn(2 / Math.sqrt(R.T), 2)})`},
    {t:'Estimação', d:'MQO e Yule-Walker', cap:'Os pesos φ saem de mínimos quadrados condicionais (regressão de y nos dois atrasos) e são conferidos pelas equações de Yule-Walker, que usam só as autocorrelações. O resíduo passa no teste de Ljung-Box.',
     live:R => `\\text{MQO: }\\hat\\phi=(${tn(R.a1, 3)};\\,${tn(R.a2, 3)}),\\;\\hat c=${tn(R.c, 2)}\\quad\\text{YW: }(${tn(R.yw[0], 3)};\\,${tn(R.yw[1], 3)})\\quad Q_{12}=${tn(R.lb.Q, 1)}\\;(p=${tn(R.lb.p, 2)})`},
    {t:'Raízes', d:'$\\phi(z)=0$ fora do círculo', cap:'As raízes de $1-\\phi_1z-\\phi_2z^2$ são complexas: as inversas λ ficam dentro do círculo unitário (processo estacionário) e o ângulo delas define um ciclo amortecido. O módulo |λ| é a taxa com que um choque se dissipa.',
     live:R => `|\\lambda|=\\sqrt{-\\hat\\phi_2}=${tn(R.lm, 3)}\\;\\Rightarrow\\;|z|=${tn(1 / R.lm, 2)}>1,\\quad\\text{ciclo}=\\dfrac{2\\pi}{\\arg\\lambda}=${tn(R.cyc, 1)}\\text{ períodos}`},
    {t:'Previsão', d:'reverte à média $\\mu$', cap:'A previsão repete a recursão com os choques futuros zerados: oscila, amortece e converge para $\\mu=c/(1-\\phi_1-\\phi_2)$. Os pesos ψ do choque acumulam variância até o leque se estabilizar.',
     live:R => `\\hat\\mu=\\dfrac{\\hat c}{1-\\hat\\phi_1-\\hat\\phi_2}=${tn(R.mu, 2)}\\quad \\hat y_{T+1}=${tn(R.fc[0], 2)}\\;[${tn(R.b95.lo[0], 1)};\\,${tn(R.b95.hi[0], 1)}]_{95\\%}\\quad\\text{RMSE}=${tn(R.rmse, 2)}`}
  ],
  live:R => `\\hat y_{T+h}\\to\\hat\\mu=${tn(R.mu, 1)},\\quad \\sigma_{h\\to\\infty}=${tn(R.sdInf, 2)},\\quad \\text{meia-vida de um choque}=${tn(R.half, 1)}\\text{ períodos}`,
  formula:[
    [[0, 'B^{k}y_t=y_{t-k}'], '\\quad', [1, '\\alpha_{kk}=0\\;\\;(k>p)'], '\\quad', [2, 'R\\,\\hat\\phi=r\\;\\;\\text{(Yule-Walker)}']],
    [[[0, 2], 'y_t=c+\\phi_1y_{t-1}+\\phi_2y_{t-2}+\\varepsilon_t'], '\\quad', [3, '1-\\phi_1z-\\phi_2z^2=0\\;\\Rightarrow\\;|z|>1'], '\\quad', [4, '\\hat y_{T+h}\\to\\mu=\\tfrac{c}{1-\\phi_1-\\phi_2}']]
  ],
  diagram(K, R){
    const ev = R.eps.slice(R.T - 30, R.T), yv = R.tr.slice(R.T - 110), rv = R.res.slice(R.T - 90), cb = 2 / Math.sqrt(R.T);
    const nT = 24, tail = R.tr.slice(R.T - nT), lo = Math.min(...tail, ...R.b95.lo), hi = Math.max(...tail, ...R.b95.hi);
    const fb = {x:586, y:156, w:80, h:84, lo, hi}, nF = nT + R.H, Xf = i => fb.x + i / (nF - 1) * fb.w, Yf = v => fb.y + fb.h - (v - lo) / (hi - lo) * fb.h;
    const cx = 523, cy = 198, rr = 36, yz = 72, ya = v => yz - v * 26;
    return `
      ${K.txt(55, 32, 'choque $ε_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:40, w:90, h:56, s:0, n:0})}
      ${K.bars({x:16, y:46, w:78, h:44, data:ev, signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[100, 68], [178, 68]], {s:0})}
      ${K.op({x:190, y:68, t:'Σ', s:0, n:0})}
      ${K.edge([[190, 24], [190, 56]], {s:2, n:2, lbl:'$c$', lp:[198, 36], la:'start'})}
      ${K.edge([[202, 68], [330, 68]], {s:0, lbl:'$y_t$', lp:[250, 60]})}
      ${dot(290, 68, 0)}
      ${K.txt(395, 28, 'série $y_t$', {c:'t1', s:0})}
      ${K.box({x:330, y:36, w:130, h:64, s:0, n:0, badge:false})}
      ${K.spark({x:336, y:44, w:118, h:48, data:yv, s:0, n:0})}
      ${K.edge([[290, 68], [290, 206], [271, 206]], {s:0})}
      ${K.delay({x:233, y:193, t:'$B$', s:0, n:0})}
      ${K.edge([[233, 206], [191, 206]], {s:0})}
      ${K.delay({x:153, y:193, t:'$B$', s:0, n:0})}
      ${K.edge([[153, 206], [111, 206]], {s:0})}
      ${K.delay({x:73, y:193, t:'$B$', s:0, n:0})}
      ${K.txt(212, 236, '$y_{t−1}$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.txt(132, 236, '$y_{t−2}$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.txt(52, 236, '$y_{t−3}$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.edge([[73, 206], [52, 206], [52, 168]], {s:1, n:1, dash:true, flow:false})}
      ${gain(52, 152, 'u', '$φ_3$', {s:1, n:1, ghost:true})}
      ${K.edge([[52, 136], [52, 112], [132, 112]], {s:1, n:1, dash:true, noarrow:true, flow:false})}
      ${K.txt(72, 152, '≈ 0', {c:'tmb', a:'start', s:1, n:1})}
      ${dot(212, 206, 2)}${dot(132, 206, 2)}
      ${K.edge([[212, 206], [212, 168]], {s:2})}
      ${K.edge([[132, 206], [132, 168]], {s:2})}
      ${gain(212, 152, 'u', '$φ_1$', {s:2, n:2})}
      ${gain(132, 152, 'u', '$φ_2$', {s:2, n:2})}
      ${K.txt(232, 150, nm(R.a1, 2), {c:'tmb', a:'start', s:2, n:2})}
      ${K.txt(152, 150, nm(R.a2, 2), {c:'tmb', a:'start', s:2, n:2})}
      ${K.edge([[212, 136], [212, 112], [190, 112], [190, 80]], {s:2})}
      ${K.edge([[132, 136], [132, 112], [190, 112], [190, 80]], {s:2})}
      ${K.box({x:312, y:134, w:146, h:56, t:tt('Estimação de $φ$'), sub:[`MQO: ${nm(R.a1, 2)} · ${nm(R.a2, 2)}`, `YW: ${nm(R.yw[0], 2)} · ${nm(R.yw[1], 2)}`], s:2, n:2})}
      ${K.edge([[312, 162], [229, 162]], {s:2, dash:true})}
      ${K.txt(385, 214, 'resíduo $ε_t$ ≈ ruído branco', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:312, y:222, w:146, h:60, s:2, n:2, badge:false})}
      ${K.spark({x:318, y:230, w:82, h:44, data:rv, s:2, n:2})}
      ${K.txt(430, 246, 'Ljung-Box', {c:'tm', s:2})}
      ${K.txt(430, 262, `p = ${nm(R.lb.p, 2)}`, {c:'tmb', s:2, n:2})}
      ${K.txt(574, 20, 'ACF · PACF', {c:'th', s:1})}
      ${K.box({x:476, y:26, w:196, h:80, s:1, n:1})}
      ${K.txt(522, 42, 'ACF', {c:'tm', s:1})}${K.txt(626, 42, 'PACF', {c:'tm', s:1})}
      ${K.line(482, yz, 562, yz, {s:1})}${K.line(586, yz, 666, yz, {s:1})}
      ${K.line(586, f1(ya(cb)), 666, f1(ya(cb)), {c:'dsh', s:1})}${K.line(586, f1(ya(-cb)), 666, f1(ya(-cb)), {c:'dsh', s:1})}
      ${K.bars({x:482, y:46, w:80, h:52, data:R.ac, lo:-1, hi:1, signed:true, s:1, n:1})}
      ${K.bars({x:586, y:46, w:80, h:52, data:R.pc, lo:-1, hi:1, signed:true, s:1, n:1})}
      ${K.txt(574, 122, 'PACF corta no lag $p$ = 2', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.txt(523, 140, 'raízes inversas $λ$', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:476, y:148, w:94, h:100, s:3, n:3})}
      ${K.line(482, cy, 564, cy, {s:3})}${K.line(cx, 154, cx, 242, {s:3})}
      ${K.circle(cx, cy, rr, {s:3, n:3, style:'fill:none'})}
      ${R.lam.map(l => K.circle(f1(cx + rr * l[0]), f1(cy - rr * l[1]), 3.6, {c:'solid', s:3, n:3, hot:[3]})).join('')}
      ${K.txt(cx, 264, `|λ| = ${nm(R.lm, 2)}`, {c:'tm', s:3, n:3, hot:[3]})}
      ${K.txt(cx, 278, `ciclo ≈ ${nm(R.cyc, 1)}`, {c:'tm', s:3})}
      ${K.txt(150, 264, `$φ(B)$ = 1 − ${nm(R.a1, 2)}$B$ + ${nm(-R.a2, 2)}$B^2$`, {c:'t2', s:3, n:3, hot:[3]})}
      ${K.txt(150, 280, `raízes $|z|$ = ${nm(1 / R.lm, 2)} > 1: estacionário`, {c:'tm', s:3})}
      ${K.txt(626, 140, 'previsão → $μ$', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:580, y:148, w:92, h:100, s:4, n:4})}
      ${K.line(fb.x, f1(Yf(R.mu)), fb.x + fb.w, f1(Yf(R.mu)), {c:'dsh', s:4})}
      ${K.spark({...fb, data:[...tail, ...nul(R.H)], s:4, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], fb, 4, 4)}
      ${K.curve(K.sv([...nul(nT - 1), tail[nT - 1], ...R.fc], fb), {s:4, n:4})}
      ${K.line(f1(Xf(nT - .5)), 152, f1(Xf(nT - .5)), 244, {c:'dsh', s:4})}
      ${K.txt(626, 264, `$μ$ = ${nm(R.mu, 1)}`, {c:'tm', s:4, n:4, hot:[4]})}
      ${K.txt(626, 278, `meia-vida ${nm(R.half, 1)}`, {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 60;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'t',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.68, ylabel:'nível', layers:[
          {type:'line', pts:R.tr.slice(x0).map((v, i) => [x0 + i, v]), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'hline', y:R.ybar, s:1, n:1, text:'$ȳ$'},
          {type:'line', pts:R.fit.slice(x0).map((v, i) => [x0 + i, v]), s:2, n:2, w:1.3, label:'ajuste 1 passo', hot:[2]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', col:'#14202b', r:2, label:'real (teste)'},
          {type:'line', data:[R.tr[T - 1], ...R.fc], x0:T - 1, s:4, n:4, w:2.3, label:'previsão', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.32, ylabel:'resíduo $ε_t$ · pesos $ψ_j$', layers:[
          {type:'bars', data:R.res.slice(x0), x0, s:2, n:2, wf:.6},
          {type:'stems', data:R.psi, x0:T, s:3, n:3, signed:true, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\phi_1$', v:R.a1, dec:2, s:2},
        {label:'$\\hat\\phi_2$', v:R.a2, dec:2, s:2},
        {label:'$|\\lambda|$', v:R.lm, dec:2, s:3},
        {label:'RMSE', v:R.rmse, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   MA(q): médias móveis de ordem 2
   =================================================================== */
LAB.add({
  id:'ma', ord:20, tipo:'estat', fam:'bj', apps:['financas','operacoes','macro'], topics:['ma_models'],
  name:'MA(q) — memória dos choques',
  title:'MA(2): uma linha de atrasos de choques, ACF que corta no lag 2 e previsão que vira a média depois de q passos',
  oque:'O valor de hoje é o choque de hoje mais uma combinação dos $q$ choques anteriores, $y_t=\\mu+\\varepsilon_t+\\theta_1\\varepsilon_{t-1}+\\dots+\\theta_q\\varepsilon_{t-q}$. A memória é finita: depois de $q$ períodos, um choque desaparece.',
  quando:'Choques que se propagam por poucos períodos: correções de pedidos, erros de medida, retornos com *bid-ask bounce*, séries sobrediferenciadas. A ACF que corta no lag $q$ é a assinatura.',
  limite:'Não representa persistência longa. Os choques não são observados e precisam ser reconstruídos pela inversão do filtro, o que exige invertibilidade (raízes de $\\theta(z)$ fora do círculo).',
  exec:'real',
  execNote:'Série sintética de um MA(2) com $\\theta_1=0{,}65$ e $\\theta_2=0{,}40$. Nos passos 1 e 2 os choques mostrados são os simulados; no passo 4, $\\theta$ é <b>reestimado</b> por soma de quadrados condicional (CSS) em grade e os choques são reconstruídos pela inversão.',
  summary:'Os choques atravessam uma linha de atrasos com pesos θ: a ACF corta no lag 2, a estimação reconstrói os choques invertendo o filtro, e a previsão usa os dois últimos choques antes de virar a média.',
  run(){
    const N = 240, H = 12, T = N - H, q = 2, t1 = .65, t2 = .4, mu0 = 20, sd = 1;
    const r = M.rng(23), e = Array.from({length:N + 2}, () => sd * M.randn(r));
    const y = Array.from({length:N}, (_, t) => mu0 + e[t + 2] + t1 * e[t + 1] + t2 * e[t]);
    const eps = e.slice(2), mem = eps.map((_, t) => t1 * e[t + 1] + t2 * e[t]);
    const tr = y.slice(0, T), mu = M.mean(tr), z = tr.map(v => v - mu);
    const css = (a, b, keep) => { let e1 = 0, e2 = 0, s = 0; const E = keep ? [] : null; for (let t = 0; t < T; t++){ const et = z[t] - a * e1 - b * e2; s += et * et; e2 = e1; e1 = et; if (keep) E.push(et); } return keep ? {s, E} : s; };
    let best = {s:Infinity};
    for (let a = -.96; a <= .961; a += .04) for (let b = -.96; b <= .961; b += .04){ const s = css(a, b); if (s < best.s) best = {s, a, b}; }
    const a0 = best.a, b0 = best.b;
    for (let a = a0 - .04; a <= a0 + .0401; a += .002) for (let b = b0 - .04; b <= b0 + .0401; b += .002){ const s = css(a, b); if (s < best.s) best = {s, a, b}; }
    const th1 = best.a, th2 = best.b, {E} = css(th1, th2, true), sig = Math.sqrt(best.s / (T - 3));
    const surf = [], lS = [];
    for (let i = 0; i < 7; i++){ const row = []; for (let j = 0; j < 13; j++){ const v = Math.log(css(th1 + (j - 6) * .08, th2 + (3 - i) * .12)); row.push(v); lS.push(v); } surf.push(row); }
    // escala recortada no percentil 80: um único canto explosivo (θ fora da região invertível) não achata o relevo
    const sMin = Math.min(...lS), sQ = [...lS].sort((a, b) => a - b)[Math.floor(.8 * lS.length)];
    const vals = surf.map(rw => rw.map(v => 1 - .92 * Math.min(1, Math.sqrt(Math.max(0, v - sMin) / ((sQ - sMin) || 1)))));
    const fit = tr.map((v, t) => t >= 2 ? v - E[t] : null), res = E.map((v, t) => t >= 2 ? v : null);
    const fc = Array.from({length:H}, (_, h) => mu + (h === 0 ? th1 * E[T - 1] + th2 * E[T - 2] : h === 1 ? th2 * E[T - 1] : 0));
    const psi = [1, th1, th2, ...Array(H).fill(0)].slice(0, H), sdh = fanSd(psi, sig);
    const bd = qq => ({lo:fc.map((v, h) => v - qq * sdh[h]), hi:fc.map((v, h) => v + qq * sdh[h])});
    const ac = acfOf(tr, 12), pc = pacfOf(tr, 12), test = y.slice(T), rmse = M.rmse(test, fc), lb = ljung(E.slice(2), 12, 2);
    const rho1 = (th1 + th1 * th2) / (1 + th1 * th1 + th2 * th2), rho2 = th2 / (1 + th1 * th1 + th2 * th2);
    return {N, H, T, q, y, tr, eps, mem, mu, th1, th2, sig, E, fit, res, fc, sdh, b95:bd(1.96), b80:bd(1.2816), ac, pc, test, rmse, lb, vals, rho1, rho2, grid:13 * 7};
  },
  steps:[
    {t:'Choques', d:'linha de atrasos de $\\varepsilon$', cap:'Os choques ε são ruído branco. A linha de atrasos guarda os dois últimos: diferente do AR, o que circula no filtro são os choques, não os valores da série.',
     live:R => `\\varepsilon_T=${tn(R.eps[R.T - 1], 3)},\\quad \\varepsilon_{T-1}=${tn(R.eps[R.T - 2], 3)},\\quad \\varepsilon_{T-2}=${tn(R.eps[R.T - 3], 3)}\\qquad \\varepsilon_t\\sim\\text{RB}(0,1)`},
    {t:'Filtro MA', d:'pesos $1,\\theta_1,\\theta_2$', cap:'Cada choque atrasado passa por um ganho θ e todos somam com a média μ: é um filtro transversal (FIR), sem realimentação. Por isso todo MA finito é estacionário.',
     live:R => `y_T=\\mu+\\varepsilon_T+0{,}65\\,\\varepsilon_{T-1}+0{,}40\\,\\varepsilon_{T-2}=${tn(R.y[R.T - 1], 2)}`},
    {t:'ACF corta em q', d:'$\\rho_k=0$ para $k>2$', cap:'Dois valores da série só compartilham choques se estiverem a até 2 períodos de distância: a ACF corta depois do lag 2, enquanto a PACF decai alternando de sinal, o espelho do AR.',
     live:R => `r_1=${tn(R.ac[0], 2)},\\;r_2=${tn(R.ac[1], 2)},\\;r_3=${tn(R.ac[2], 2)}\\;\\;(\\pm${tn(2 / Math.sqrt(R.T), 2)})\\qquad \\alpha_{11}=${tn(R.pc[0], 2)},\\;\\alpha_{22}=${tn(R.pc[1], 2)}`},
    {t:'Estimação CSS', d:'inverte o filtro', cap:'Como os choques não são observados, eles são reconstruídos recursivamente, $\\hat\\varepsilon_t=y_t-\\mu-\\theta_1\\hat\\varepsilon_{t-1}-\\theta_2\\hat\\varepsilon_{t-2}$. A grade escolhe o par θ que minimiza a soma dos quadrados: o ponto mais escuro da superfície.',
     live:R => `\\hat\\theta_1=${tn(R.th1, 3)},\\;\\hat\\theta_2=${tn(R.th2, 3)},\\;\\hat\\sigma=${tn(R.sig, 3)}\\quad \\rho_1(\\hat\\theta)=${tn(R.rho1, 2)}\\quad Q_{12}=${tn(R.lb.Q, 1)}\\;(p=${tn(R.lb.p, 2)})`},
    {t:'Previsão', d:'vira $\\mu$ após $q$ passos', cap:'A previsão só usa os dois últimos choques reconstruídos. No passo 3 eles já saíram da memória: a previsão vira a média μ e o intervalo para de crescer.',
     live:R => `\\hat y_{T+1}=\\mu+\\hat\\theta_1\\hat\\varepsilon_T+\\hat\\theta_2\\hat\\varepsilon_{T-1}=${tn(R.fc[0], 2)},\\;\\; \\hat y_{T+2}=${tn(R.fc[1], 2)},\\;\\; \\hat y_{T+3}=\\mu=${tn(R.fc[2], 2)}`}
  ],
  live:R => `\\hat y_{T+h}=\\hat\\mu=${tn(R.mu, 2)}\\;\\;(h>2),\\quad \\sigma_h=\\hat\\sigma\\sqrt{1+\\hat\\theta_1^2+\\hat\\theta_2^2}=${tn(R.sdh[2], 2)}\\quad \\text{RMSE}=${tn(R.rmse, 2)}`,
  formula:[
    [[0, '\\varepsilon_t\\sim\\text{RB}(0,\\sigma^2)'], '\\quad', [1, 'y_t=\\mu+\\varepsilon_t+\\theta_1\\varepsilon_{t-1}+\\theta_2\\varepsilon_{t-2}'], '\\quad', [2, '\\rho_k=0\\;\\;(k>q)']],
    [[3, '\\hat\\varepsilon_t=y_t-\\mu-\\theta_1\\hat\\varepsilon_{t-1}-\\theta_2\\hat\\varepsilon_{t-2},\\;\\;\\min_\\theta\\textstyle\\sum_t\\hat\\varepsilon_t^2'], '\\quad', [4, '\\hat y_{T+h}=\\mu\\;\\;(h>q)']]
  ],
  diagram(K, R){
    const ev = R.eps.slice(R.T - 28, R.T), nT = 40, tail = R.tr.slice(R.T - nT), n = nT + R.H;
    const lo = Math.min(...tail, ...R.b95.lo), hi = Math.max(...tail, ...R.b95.hi), ob = {x:484, y:168, w:180, h:60, lo, hi};
    const X = i => ob.x + i / (n - 1) * ob.w, Y = v => ob.y + ob.h - (v - lo) / (hi - lo) * ob.h;
    const cb = 2 / Math.sqrt(R.T), yz = 75, ya = v => yz - v / .7 * 29, xq = f1(X(nT + R.q - .5));
    return `
      ${K.txt(55, 28, 'choques $ε_t$', {c:'t1', s:0})}
      ${K.box({x:10, y:36, w:90, h:64, s:0, n:0})}
      ${K.bars({x:16, y:44, w:78, h:48, data:ev, signed:true, s:0, n:0, gap:.3})}
      ${K.edge([[100, 68], [172, 68]], {s:0})}
      ${dot(134, 68, 0)}
      ${K.delay({x:172, y:55, t:'$B$', s:0, n:0})}
      ${K.edge([[210, 68], [278, 68]], {s:0})}
      ${dot(244, 68, 0)}
      ${K.delay({x:278, y:55, t:'$B$', s:0, n:0})}
      ${K.edge([[316, 68], [350, 68]], {s:0, noarrow:true})}
      ${dot(350, 68, 0)}
      ${K.txt(134, 56, '$ε_t$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.txt(244, 50, '$ε_{t−1}$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.txt(350, 50, '$ε_{t−2}$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.edge([[134, 68], [134, 124]], {s:1})}
      ${K.edge([[244, 68], [244, 124]], {s:1})}
      ${K.edge([[350, 68], [350, 124]], {s:1})}
      ${gain(134, 140, 'd', '1', {s:1, n:1})}
      ${gain(244, 140, 'd', '$θ_1$', {s:1, n:1})}
      ${gain(350, 140, 'd', '$θ_2$', {s:1, n:1})}
      ${K.txt(262, 146, nm(R.th1, 2), {c:'tmb', a:'start', s:3, n:3})}
      ${K.txt(368, 146, nm(R.th2, 2), {c:'tmb', a:'start', s:3, n:3})}
      ${K.edge([[134, 156], [134, 196], [418, 196]], {s:1})}
      ${K.edge([[244, 156], [244, 196], [418, 196]], {s:1})}
      ${K.edge([[350, 156], [350, 196], [418, 196]], {s:1})}
      ${K.op({x:430, y:196, t:'Σ', s:1, n:1})}
      ${K.edge([[430, 256], [430, 208]], {s:1, lbl:`$μ$ = ${nm(R.mu, 2)}`, lp:[438, 254], la:'start'})}
      ${K.edge([[442, 196], [476, 196]], {s:1, lbl:'$y_t$', lp:[459, 188]})}
      ${K.txt(574, 150, 'saída $y_t$ e previsão', {c:'t1', s:1})}
      ${K.box({x:476, y:158, w:196, h:80, s:1, n:1, badge:false})}
      ${K.spark({...ob, data:[...tail, ...nul(R.H)], s:1, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], ob, 4, 4)}
      ${K.line(ob.x, f1(Y(R.mu)), ob.x + ob.w, f1(Y(R.mu)), {c:'dsh', s:4})}
      ${K.curve(K.sv([...nul(nT - 1), tail[nT - 1], ...R.fc], ob), {s:4, n:4})}
      ${K.line(f1(X(nT - .5)), 164, f1(X(nT - .5)), 232, {c:'dsh', s:4})}
      ${K.line(xq, 164, xq, 232, {c:'dsh', s:4, n:4, hot:[4]})}
      ${K.txt(f1(+xq + 4), 176, '$h > q$', {c:'tm', a:'start', s:4, n:4, hot:[4]})}
      ${K.txt(532, 20, 'ACF · PACF de $y_t$', {c:'th', s:2})}
      ${K.box({x:392, y:26, w:280, h:86, s:2, n:2})}
      ${K.txt(464, 42, 'ACF', {c:'tm', s:2})}${K.txt(608, 42, 'PACF', {c:'tm', s:2})}
      ${K.line(400, yz, 528, yz, {s:2})}${K.line(544, yz, 664, yz, {s:2})}
      ${[cb, -cb].map(v => K.line(400, f1(ya(v)), 528, f1(ya(v)), {c:'dsh', s:2}) + K.line(544, f1(ya(v)), 664, f1(ya(v)), {c:'dsh', s:2})).join('')}
      ${K.bars({x:400, y:46, w:128, h:58, data:R.ac, lo:-.7, hi:.7, signed:true, s:2, n:2})}
      ${K.bars({x:544, y:46, w:120, h:58, data:R.pc, lo:-.7, hi:.7, signed:true, s:2, n:2})}
      ${K.txt(464, 128, 'ACF corta no lag $q$ = 2', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:10, y:200, w:94, h:84, t:tt('inversão'), sub:['$ε_t$ = $y_t$ − $μ$', '− $θ_1ε_{t−1}$', '− $θ_2ε_{t−2}$'], s:3, n:3})}
      ${K.edge([[104, 242], [124, 242]], {s:3, dash:true})}
      ${K.box({x:124, y:210, w:214, h:76, s:3, n:3, badge:false})}
      ${K.grid({x:132, y:217, vals:R.vals, cw:9, ch:9, s:3, n:3})}
      ${K.circle(f1(132 + 6 * 9 + 3.8), f1(217 + 3 * 9 + 3.8), 5.5, {s:3, n:3, hot:[3], style:'fill:none;stroke-width:1.8'})}
      ${K.txt(298, 232, 'mínimo CSS', {c:'t2', s:3})}
      ${K.txt(298, 252, `$θ_1$ = ${nm(R.th1, 2)}`, {c:'tmb', s:3, n:3})}
      ${K.txt(298, 270, `$θ_2$ = ${nm(R.th2, 2)}`, {c:'tmb', s:3, n:3})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 48;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'t',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.66, ylabel:'nível', layers:[
          {type:'region', from:T - R.q - .5, to:T - .5, s:2, n:2, c:'only'},
          {type:'line', pts:R.tr.slice(x0).map((v, i) => [x0 + i, v]), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'hline', y:R.mu, s:1, n:1, text:'$μ$'},
          {type:'line', pts:R.fit.slice(x0).map((v, i) => [x0 + i, v]), s:3, n:3, w:1.3, label:'ajuste 1 passo', hot:[3]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', col:'#14202b', r:2, label:'real (teste)'},
          {type:'line', data:[R.tr[T - 1], ...R.fc], x0:T - 1, s:4, n:4, w:2.3, label:'previsão', hot:[4]},
          {type:'vline', x:T + R.q - .5, s:4, n:4, text:'$h > q$'}
        ]},
        {h:.34, ylabel:'choques $ε_t$ e memória', layers:[
          {type:'bars', data:R.eps.slice(x0, T), x0, s:0, n:0, wf:.6, c:'only'},
          {type:'line', data:R.mem.slice(x0, T), x0, s:1, n:1, w:1.4, c:'only', hot:[1]},
          {type:'bars', data:R.res.slice(x0), x0, s:3, n:3, wf:.6}
        ]}
      ],
      readouts:[
        {label:'$r_1$', v:R.ac[0], dec:2, s:2},
        {label:'$\\hat\\theta_1$', v:R.th1, dec:2, s:3},
        {label:'$\\hat\\theta_2$', v:R.th2, dec:2, s:3},
        {label:'RMSE', v:R.rmse, dec:2, s:4}
      ]
    };
  }
});

/* ===================================================================
   ARIMA(1,1,1) com deriva: diferencia, modela, integra
   =================================================================== */
LAB.add({
  id:'arima', ord:30, tipo:'estat', fam:'bj', apps:['demanda','macro','escala'], topics:['arima'],
  name:'ARIMA(p,d,q) — diferenciar, modelar, integrar',
  title:'ARIMA(1,1,1) com deriva: uma diferença, um ARMA na série diferenciada e um integrador que devolve o nível',
  oque:'Diferencia-se a série até ela ficar estacionária ($d$ vezes), modela-se a diferença com um ARMA($p,q$) e reconstrói-se o nível somando as diferenças previstas: $\\phi(B)(1-B)^d y_t=c+\\theta(B)\\varepsilon_t$.',
  quando:'Séries com tendência estocástica (raiz unitária), sem sazonalidade dominante: indicadores macro, preços, estoques agregados. É o caso geral da família Box-Jenkins.',
  limite:'Com $d\\ge1$ a variância da previsão cresce sem limite; a escolha de $d$ e da constante muda a previsão de longo prazo. Quebras de nível podem ser confundidas com raiz unitária.',
  exec:'real',
  execNote:'Série sintética de um ARIMA(1,1,1) com $\\phi=0{,}55$, $\\theta=0{,}35$ e deriva. $\\phi$, $\\theta$ e a média $\\mu_w$ da diferença são <b>reestimados</b> aqui por CSS em grade nos 156 primeiros pontos; os 24 finais são o teste.',
  summary:'A diferença remove a raiz unitária, o ARMA(1,1) explica a dinâmica de curto prazo da variação e o integrador soma as variações previstas de volta ao nível; os pesos ψ acumulados abrem o leque sem limite.',
  run(){
    const N = 180, H = 24, T = N - H, ph0 = .55, th0 = .35, c0 = .1, sd = 1, burn = 60;
    const r = M.rng(26), e = Array.from({length:N + burn}, () => sd * M.randn(r)), W = [0];
    for (let t = 1; t < N + burn; t++) W.push(c0 + ph0 * W[t - 1] + e[t] + th0 * e[t - 1]);
    const y = []; let acc = 100; W.slice(burn).forEach(v => { acc += v; y.push(acc); });
    const tr = y.slice(0, T), w = tr.map((v, t) => t ? v - tr[t - 1] : null), wv = w.slice(1), muw = M.mean(wv), zc = wv.map(v => v - muw), nW = zc.length;
    const css = (a, b, keep) => { let ep = 0, s = 0; const E = keep ? [0] : null; for (let t = 1; t < nW; t++){ const et = zc[t] - a * zc[t - 1] - b * ep; s += et * et; ep = et; if (keep) E.push(et); } return keep ? {s, E} : s; };
    let best = {s:Infinity};
    for (let a = -.9; a <= .901; a += .03) for (let b = -.9; b <= .901; b += .03){ const s = css(a, b); if (s < best.s) best = {s, a, b}; }
    const a0 = best.a, b0 = best.b;
    for (let a = a0 - .03; a <= a0 + .0301; a += .002) for (let b = b0 - .03; b <= b0 + .0301; b += .002){ const s = css(a, b); if (s < best.s) best = {s, a, b}; }
    const phi = best.a, th = best.b, {E} = css(phi, th, true), sig = Math.sqrt(best.s / (nW - 3));
    const e1 = tr.map((_, t) => t >= 2 ? E[t - 1] : null), fit = tr.map((v, t) => t >= 2 ? v - e1[t] : null);
    const wf = []; let pz = zc[nW - 1];
    for (let h = 0; h < H; h++){ const zz = phi * pz + (h === 0 ? th * E[nW - 1] : 0); wf.push(zz + muw); pz = zz; }
    const fc = []; let lvl = tr[T - 1]; wf.forEach(v => { lvl += v; fc.push(lvl); });
    const psi = psiOf([phi], [th], H), psiS = []; let cs = 0; psi.forEach(p => { cs += p; psiS.push(cs); });
    const sdh = fanSd(psiS, sig), bd = q => ({lo:fc.map((v, h) => v - q * sdh[h]), hi:fc.map((v, h) => v + q * sdh[h])});
    const test = y.slice(T), mase = M.mase(test, fc, tr, 1), mape = 100 * M.mean(test.map((v, i) => Math.abs(v - fc[i]) / v));
    const lb = ljung(E.slice(1), 12, 2), acY = acfOf(tr, 12), acW = acfOf(wv, 12);
    return {N, H, T, y, tr, w, muw, phi, th, sig, e:e1, fit, wf, fc, psi, psiS, sdh, b95:bd(1.96), b80:bd(1.2816), test, mase, mape, lb, acY, acW, psiInf:(1 + th) / (1 - phi), grid:61 * 61};
  },
  steps:[
    {t:'Série I(1)', d:'nível sem âncora', cap:'A série vagueia sem voltar a um nível fixo: a ACF decai devagar, quase linear, a assinatura de uma raiz unitária. Modelar o nível diretamente produziria regressões espúrias.',
     live:R => `r_1(y)=${tn(R.acY[0], 3)},\\;\\; r_{12}(y)=${tn(R.acY[11], 3)}\\quad\\Rightarrow\\;\\text{não estacionária}`},
    {t:'Diferença', d:'$w_t=(1-B)y_t$', cap:'O somador com o atraso B subtrai o valor anterior: $w_t=y_t-y_{t-1}$ é a variação por período. Ela oscila em torno de uma média positiva, a deriva, e já é estacionária.',
     live:R => `w_T=y_T-y_{T-1}=${tn(R.tr[R.T - 1], 2)}-${tn(R.tr[R.T - 2], 2)}=${tn(R.w[R.T - 1], 3)}\\quad r_1(w)=${tn(R.acW[0], 2)},\\;\\bar w=${tn(R.muw, 3)}`},
    {t:'ARMA na diferença', d:'$\\phi,\\theta$ por CSS', cap:'Um ARMA(1,1) descreve a dinâmica que sobrou na variação. A grade de 61 × 61 pares (φ, θ) escolhe o que minimiza a soma dos quadrados; o resíduo vira ruído branco.',
     live:R => `\\hat\\phi=${tn(R.phi, 3)},\\;\\hat\\theta=${tn(R.th, 3)},\\;\\hat\\mu_w=${tn(R.muw, 3)},\\;\\hat\\sigma=${tn(R.sig, 3)}\\quad Q_{12}=${tn(R.lb.Q, 1)}\\;(p=${tn(R.lb.p, 2)})`},
    {t:'Integração', d:'soma as variações', cap:'O integrador é um somador com realimentação: cada nível é o anterior mais a variação prevista. As variações convergem para a deriva, então o nível segue uma reta.',
     live:R => `\\hat y_{T+1}=y_T+\\hat w_{T+1}=${tn(R.tr[R.T - 1], 2)}+${tn(R.wf[0], 3)}=${tn(R.fc[0], 2)}\\quad \\hat w_{T+h}\\to\\hat\\mu_w=${tn(R.muw, 3)}\\quad\\text{MASE}=${tn(R.mase, 2)}`},
    {t:'Leque ψ', d:'incerteza acumulada', cap:'Um choque afeta a variação por pouco tempo (pesos ψ do ARMA), mas fica para sempre no nível (pesos ψ* acumulados, que convergem para (1+θ)/(1−φ)). A variância soma ψ*² e o leque se abre sem limite.',
     live:R => `\\psi^*_\\infty=\\dfrac{1+\\hat\\theta}{1-\\hat\\phi}=${tn(R.psiInf, 2)}\\quad \\sigma_1=${tn(R.sdh[0], 2)},\\;\\sigma_{12}=${tn(R.sdh[11], 2)},\\;\\sigma_{24}=${tn(R.sdh[23], 2)}`}
  ],
  live:R => `\\hat y_{T+24}=${tn(R.fc[23], 1)}\\;\\;[${tn(R.b95.lo[23], 1)};\\,${tn(R.b95.hi[23], 1)}]_{95\\%}\\quad \\text{MAPE}=${tn(R.mape, 1)}\\%,\\;\\text{MASE}=${tn(R.mase, 2)}`,
  formula:[
    [[0, 'y_t\\sim I(1)'], '\\quad', [1, 'w_t=(1-B)\\,y_t'], '\\quad', [2, '(1-\\phi B)(w_t-\\mu_w)=(1+\\theta B)\\,\\varepsilon_t']],
    [[3, '\\hat y_{T+h}=y_T+\\textstyle\\sum_{j=1}^{h}\\hat w_{T+j}'], '\\quad', [4, '\\psi^*_j=\\textstyle\\sum_{i\\le j}\\psi_i,\\;\\;\\operatorname{Var}_h=\\sigma^2\\sum_{j<h}\\psi^{*2}_j']]
  ],
  diagram(K, R){
    const T = R.T, nT = 48, tail = R.tr.slice(T - nT), n = nT + R.H;
    const lo = Math.min(...tail, ...R.b95.lo), hi = Math.max(...tail, ...R.b95.hi), fb = {x:18, y:168, w:188, h:76, lo, hi};
    const Xf = i => fb.x + i / (n - 1) * fb.w, nP = 24, ps = R.psi.slice(0, nP), pS = R.psiS.slice(0, nP);
    const pmax = Math.max(...pS) * 1.06, pmin = Math.min(0, ...ps);
    return `
      ${K.txt(50, 26, 'série $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:34, w:84, h:60, s:0, n:0})}
      ${K.spark({x:14, y:42, w:72, h:44, data:R.tr, s:0, n:0, fill:true})}
      ${K.edge([[92, 64], [148, 64]], {s:1})}
      ${dot(118, 64, 1)}
      ${K.edge([[118, 64], [118, 98]], {s:1, flow:false})}
      ${K.delay({x:99, y:98, t:'$B$', s:1, n:1})}
      ${K.edge([[137, 111], [160, 111], [160, 76]], {s:1})}
      ${K.txt(170, 98, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.op({x:160, y:64, t:'Σ', s:1, n:1})}
      ${K.edge([[172, 64], [206, 64]], {s:1, lbl:'$w_t$', lp:[189, 56]})}
      ${K.txt(261, 26, '$w_t$ = $∇y_t$', {c:'t1', s:1})}
      ${K.box({x:206, y:34, w:110, h:60, s:1, n:1, badge:false})}
      ${K.spark({x:212, y:42, w:98, h:44, data:R.w.slice(1), s:1, n:1})}
      ${K.txt(261, 108, `$w̄$ = ${nm(R.muw, 3)} (deriva)`, {c:'tm', s:1, n:1, hot:[1]})}
      ${K.edge([[316, 64], [346, 64]], {s:2})}
      ${K.box({x:346, y:26, w:154, h:76, t:tt('ARMA(1,1)'), sub:['$(1−φB)w_t = (1+θB)ε_t$', `$φ$ = ${nm(R.phi, 2)} · $θ$ = ${nm(R.th, 2)}`, `grade ${Math.round(Math.sqrt(R.grid))} × ${Math.round(Math.sqrt(R.grid))} · CSS`], s:2, n:2})}
      ${K.edge([[500, 64], [520, 64]], {s:2})}
      ${K.txt(596, 26, 'resíduo $ε_t$', {c:'t1', s:2})}
      ${K.box({x:520, y:34, w:152, h:60, s:2, n:2, badge:false})}
      ${K.spark({x:526, y:42, w:74, h:44, data:R.e.slice(2), s:2, n:2})}
      ${K.txt(637, 60, 'Ljung-Box', {c:'tm', s:2})}
      ${K.txt(637, 76, `p = ${nm(R.lb.p, 2)}`, {c:'tmb', s:2, n:2})}
      ${K.edge([[400, 102], [400, 194]], {s:3, lbl:'$ŵ_{T+h}$', lp:[406, 150], la:'start'})}
      ${K.op({x:400, y:206, t:'Σ', s:3, n:3})}
      ${K.edge([[388, 206], [214, 206]], {s:3, lbl:'$ŷ_{T+h}$', lp:[300, 198]})}
      ${dot(352, 206, 3)}
      ${K.edge([[352, 206], [352, 248], [381, 248]], {s:3})}
      ${K.delay({x:381, y:235, t:'$B$', s:3, n:3})}
      ${K.edge([[419, 248], [440, 248], [440, 206], [412, 206]], {s:3})}
      ${K.txt(400, 278, '$y_{t−1}$ realimenta', {c:'tm', s:3})}
      ${K.txt(282, 232, 'integrador $(1−B)^{−1}$', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.txt(282, 248, '$y_t = y_{t−1} + w_t$', {c:'tm', s:3})}
      ${K.txt(112, 152, 'previsão do nível $y_t$', {c:'t1', s:3})}
      ${K.box({x:10, y:160, w:204, h:92, s:3, n:3, badge:false})}
      ${K.spark({...fb, data:[...tail, ...nul(R.H)], s:3, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], fb, 4, 4)}
      ${K.curve(K.sv([...nul(nT - 1), tail[nT - 1], ...R.fc], fb), {s:3, n:3, hot:[3, 4]})}
      ${K.line(f1(Xf(nT - .5)), 164, f1(Xf(nT - .5)), 248, {c:'dsh', s:3})}
      ${K.txt(112, 268, 'leque de 95% cresce com $h$', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.txt(574, 140, 'pesos $ψ_j$ (ARMA) e $ψ^*_j$ (ARIMA)', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:476, y:148, w:196, h:104, s:4, n:4})}
      ${K.bars({x:484, y:158, w:180, h:84, data:pS, lo:pmin, hi:pmax, s:4, n:4, gap:.22})}
      ${K.bars({x:484, y:158, w:180, h:84, data:ps, lo:pmin, hi:pmax, s:4, n:2, gap:.7})}
      ${K.txt(574, 266, `$ψ^*_j$ → (1+θ)/(1−φ) = ${nm(R.psiInf, 2)}`, {c:'tm', s:4, n:4, hot:[4]})}
      ${K.txt(574, 286, 'largas: $ψ^*$ · finas: $ψ$', {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 72;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'t',
      origin:{x:T - .5, label:'origem T', s:3},
      panels:[
        {h:.64, ylabel:'nível $y_t$', layers:[
          {type:'line', pts:R.tr.slice(x0).map((v, i) => [x0 + i, v]), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'line', pts:R.fit.slice(x0).map((v, i) => [x0 + i, v]), s:2, n:2, w:1.3, label:'ajuste 1 passo', hot:[2]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.14, label:'95%'},
          {type:'band', lo:R.b80.lo, hi:R.b80.hi, x0:T, s:4, n:4, op:.22},
          {type:'dots', data:R.test, x0:T, s:3, c:'obs', col:'#14202b', r:2, label:'real (teste)'},
          {type:'line', data:[R.tr[T - 1], ...R.fc], x0:T - 1, s:3, n:3, w:2.3, label:'previsão', hot:[3, 4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.36, ylabel:'$w_t$ · resíduo · $ŵ$', layers:[
          {type:'line', pts:R.w.slice(x0).map((v, i) => [x0 + i, v]), s:1, n:1, w:1.1, c:'only', hot:[1]},
          {type:'bars', data:R.e.slice(x0), x0, s:2, n:2, wf:.6},
          {type:'hline', y:R.muw, s:3, n:3},
          {type:'line', data:[R.w[T - 1], ...R.wf], x0:T - 1, s:3, n:3, w:1.8, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\phi$', v:R.phi, dec:2, s:2},
        {label:'$\\hat\\theta$', v:R.th, dec:2, s:2},
        {label:'MAPE', v:R.mape, dec:1, suf:'%', s:3},
        {label:'$\\sigma_{24}/\\sigma_1$', v:R.sdh[23] / R.sdh[0], dec:1, s:4}
      ]
    };
  }
});

/* ---------- dados reais (dados-macro.js): Banco Central e Tesouro; índice 0 = jan/2012 ---------- */
const MAC = window.LAB_MACRO;
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAno = i => MESES[i % 12] + '/' + (12 + Math.floor(i / 12));

/* ===================================================================
   ARIMAX / função de transferência com erro ARIMA(1,1,0): repasse da Selic
   =================================================================== */
LAB.add({
  id:'arimax', ord:50, tipo:'estat', fam:'bj', apps:['financas','macro','causal'], topics:['arimax'],
  name:'ARIMAX — regressor com função de transferência',
  title:'Repasse da Selic aos juros do crédito: ganho, memória e previsão condicionada ao cenário de Selic (dados reais do Banco Central)',
  oque:'O regressor $x_t$ entra por uma função de transferência $\\omega_0B^b/(1-\\delta B)$ (ganho, atraso puro e decaimento) e o que sobra é um erro ARIMA: $\\nabla y_t=c+v(B)\\nabla x_t+\\eta_t$.',
  quando:'Quando uma causa observável age aos poucos: Selic nos juros do crédito, câmbio na inflação, juros na inadimplência. Serve para risco de taxa de juros e *stress testing*.',
  limite:'Prever $y$ exige o futuro de $x$, e a incerteza do cenário não entra no intervalo. O modelo mede associação: a Selic também reage à economia. Séries com tendência precisam ser diferenciadas, senão a regressão é espúria.',
  exec:'real',
  execNote:'<b>Dados reais</b> do Banco Central (SGS): Selic (4189) e taxa média de juros do crédito, total (20714), mensais desde jan/2012. Os 12 últimos meses são o teste. A sazonalidade da taxa sai por médias mensais do treino; $b$ e $\\delta$ vêm de uma grade, e $c$, $\\omega_0$ e $\\phi$ de Cochrane-Orcutt. O MAE é a média de 17 origens de 12 meses, com reestimação em cada uma e a Selic realizada como cenário.',
  summary:'A Selic passa por um filtro com ganho e memória e explica boa parte da variação dos juros do crédito. O repasse estimado é perto de 1 para 1, e a previsão responde ao cenário de Selic escolhido.',
  run(){
    const y = MAC.taxa, N = y.length, x = MAC.selic.slice(0, N), H = 12, T = N - H, s0 = 9;
    const d = a => a.map((v, t) => t ? v - a[t - 1] : 0), dy0 = d(y), dx = d(x);
    const zOf = (b, de, a) => { const z = []; a.forEach((_, t) => z.push((t - b >= 1 ? a[t - b] : 0) + de * (t ? z[t - 1] : 0))); return z; };
    /* estima tudo só com os n primeiros meses */
    const estima = (n, bs, ds) => {
      const mt = M.mean(dy0.slice(1, n)), saz = M.range(12).map(m => M.mean(M.range(n).filter(t => t && t % 12 === m).map(t => dy0[t])) - mt), dy = dy0.map((v, t) => v - saz[t % 12]);
      const co = z => {
        let phi = 0, be = [0, 0], eta;
        for (let it = 0; it < 6; it++){
          let a = 0, b = 0, c = 0, g = 0, h = 0; const k = 1 - phi;
          for (let t = s0 + 1; t < n; t++){ const v = z[t] - phi * z[t - 1], w = dy[t] - phi * dy[t - 1]; a += k * k; b += k * v; c += v * v; g += k * w; h += v * w; }
          const D = a * c - b * b; be = [(c * g - b * h) / D, (a * h - b * g) / D, a / D];
          eta = dy.map((v, t) => v - be[0] - be[1] * z[t]); let nu = 0, de = 0;
          for (let t = s0 + 1; t < n; t++){ nu += eta[t] * eta[t - 1]; de += eta[t - 1] ** 2; } phi = nu / de;
        }
        let sse = 0; for (let t = s0 + 1; t < n; t++) sse += (eta[t] - phi * eta[t - 1]) ** 2; return {phi, be, eta, sse};
      };
      let o = null; const porB = [];
      bs.forEach(b => { let m = Infinity; ds.forEach(q => { const z = zOf(b, q, dx), c = co(z); if (c.sse < m) m = c.sse; if (!o || c.sse < o.sse) o = {...c, b, d:q, z}; }); porB.push(m); });
      const prever = xf => { const zz = zOf(o.b, o.d, d([...x.slice(0, n), ...xf])); let L = y[n - 1]; return xf.map((_, h) => (L += o.be[0] + o.be[1] * zz[n + h] + o.phi ** (h + 1) * o.eta[n - 1] + saz[(n + h) % 12])); };
      const semX = () => { let L = y[n - 1]; return M.range(H).map(h => (L += mt + saz[(n + h) % 12])); };
      return {...o, porB, saz, dy, prever, semX};
    };
    const bs = M.range(7), ds = M.range(48).map(q => q / 50), nG = bs.length * ds.length, A = estima(T, bs, ds), {b, d:de, phi, be, eta, z, saz} = A;
    const dm = M.mean(A.dy.slice(s0 + 1, T)), sst = M.sum(A.dy.slice(s0 + 1, T).map(v => (v - dm) ** 2)), r2b = A.porB.map(v => 1 - v / sst);
    const w0 = be[1], sig = Math.sqrt(A.sse / (T - s0 - 1 - 5)), seW = sig * Math.sqrt(be[2]);
    const eps = eta.map((v, t) => t > s0 ? v - phi * eta[t - 1] : null), fit = y.map((v, t) => t > s0 && t < T ? v - eps[t] : null);
    const vj = M.range(13).map(j => j < b ? 0 : w0 * de ** (j - b)), ac = []; vj.reduce((s, v) => { ac.push(s + v); return s + v; }, 0);
    const xB = x.slice(T), xA = xB.map(v => v + 2), fcB = A.prever(xB), fcA = A.prever(xA);
    const rol = M.range(17).map(i => T - 48 + 3 * i).map(n => { const o = estima(n, [b], M.range(19).map(q => q / 20)), te = y.slice(n, n + H); return [M.mae(te, o.prever(x.slice(n, n + H))), M.mae(te, o.semX()), o.be[1] / (1 - o.d)]; });
    const psi = M.range(H).map(j => M.sum(M.range(j + 1).map(i => phi ** i))), sdh = fanSd(psi, sig);
    const bd = q => ({lo:fcB.map((v, h) => v - q * sdh[h]), hi:fcB.map((v, h) => v + q * sdh[h])}), test = y.slice(T);
    const x0 = T - 60, ef = []; let L = y[x0]; for (let t = x0; t < T; t++){ if (t > x0) L += be[0] + w0 * z[t] + saz[t % 12]; ef.push(L); }
    return {N, H, T, x, y, b, d:de, phi, c:be[0], w0, seW, sig, eps, fit, r2b, vj, ac, ganho:w0 / (1 - de), xB, xA, fcB, fcA, b95:bd(1.96), b80:bd(1.2816), test,
      mae:M.mean(rol.map(r => r[0])), mae0:M.mean(rol.map(r => r[1])), gMin:Math.min(...rol.map(r => r[2])), gMax:Math.max(...rol.map(r => r[2])), ganhaX:rol.filter(r => r[0] < r[1]).length, nO:rol.length, um:M.mae(test, fcB), delta:fcA[H - 1] - fcB[H - 1], nG, x0, ef, r2:r2b[b]};
  },
  steps:[
    {t:'Atraso $b$', d:'quando a reação começa', cap:'Os juros do crédito e a Selic têm tendência, então os dois entram em diferenças (∇). Para cada atraso de 0 a 6 meses, o modelo é reestimado: o $R^2$ é maior sem atraso puro. A reação começa no próprio mês.',
     live:R => `R^2(b):\\;\\;b=0\\!:\\,${tn(R.r2b[0], 2)}\\quad b=1\\!:\\,${tn(R.r2b[1], 2)}\\quad b=2\\!:\\,${tn(R.r2b[2], 2)}\\quad b=3\\!:\\,${tn(R.r2b[3], 2)}\\;\\Rightarrow\\;\\hat b=${R.b}`},
    {t:'Transferência', d:'ganho $\\omega_0$, memória $\\delta$', cap:'O filtro $1/(1-\\delta B)$ guarda memória das altas passadas. Cada 1 p.p. a mais na Selic move os juros em $\\omega_0$ no mês, e o efeito seguinte decai à taxa δ. A soma é o repasse de longo prazo, próximo de 1 para 1 e estável quando se muda a amostra.',
     live:R => `\\hat\\omega_0=${tn(R.w0, 2)}\\;(\\pm${tn(R.seW, 2)}),\\;\\;\\hat\\delta=${tn(R.d, 2)}\\qquad\\text{repasse}=\\dfrac{\\hat\\omega_0}{1-\\hat\\delta}=${tn(R.ganho, 2)}\\;\\;(${tn(R.gMin, 2)}\\text{ a }${tn(R.gMax, 2)}\\text{ em }${R.nO}\\text{ origens})`},
    {t:'Erro ARIMA(1,1,0)', d:'o que a Selic não explica', cap:'O que sobra, $\\eta_t$, é um AR(1) sobre as diferenças. Aqui φ sai perto de zero: a própria diferença já tirou a memória, e o choque ε resume spread, inadimplência e concorrência, que o modelo não vê.',
     live:R => `\\hat c=${tn(R.c, 3)},\\;\\;\\hat\\phi=${tn(R.phi, 2)},\\;\\;\\hat\\sigma=${tn(R.sig, 2)}\\text{ p.p.},\\;\\;R^2=${tn(R.r2, 2)}\\quad(${R.nG}\\text{ pares }(b,\\delta))`},
    {t:'Cenários de Selic', d:'realizada e +2 p.p.', cap:'Para prever os juros é preciso fixar o futuro da Selic. O cenário base usa a Selic que de fato ocorreu, para avaliar o modelo. O de alta soma 2 p.p. a partir do primeiro mês previsto.',
     live:R => `x_{T+1}:\\;${tn(R.xB[0], 2)}\\%\\text{ (base)}\\quad ${tn(R.xA[0], 2)}\\%\\text{ (alta)}\\qquad x_{T+12}:\\;${tn(R.xB[11], 2)}\\%\\quad ${tn(R.xA[11], 2)}\\%`},
    {t:'Previsão condicional', d:'juros dado o cenário', cap:'A previsão acumula a deriva, a sazonalidade e o efeito filtrado da Selic. No cenário de alta, os juros sobem aos poucos até quase todo o choque. O intervalo só carrega a incerteza do erro. Em 17 origens, conhecer a Selic corta o erro médio de 12 meses pela metade; na última, mostrada no gráfico, os juros subiram mais do que ela explica.',
     live:R => `\\hat y_{T+12}=${tn(R.fcB[11], 1)}\\%\\quad\\text{alta}-\\text{base}=+${tn(R.delta, 2)}\\text{ p.p.}\\quad\\text{MAE médio}:\\;${tn(R.mae, 2)}\\text{ com Selic},\\;${tn(R.mae0, 2)}\\text{ sem}`}
  ],
  live:R => `\\text{Selic +2 p.p.}\\;\\Rightarrow\\;{\\text{juros: }{+}${tn(2 * R.ac[0], 2)}\\text{ no 1º mês},\\;{+}${tn(2 * R.ac[2], 2)}\\text{ no 3º},\\;{+}${tn(R.delta, 2)}\\text{ em 12 meses}}`,
  formula:[
    [[[1, 2], '\\nabla y_t=c+v(B)\\,\\nabla x_t+\\eta_t'], '\\qquad', [1, 'v(B)=\\dfrac{\\omega_0B^{b}}{1-\\delta B}'], '\\qquad', [0, '\\hat b=\\arg\\max_b R^2(b)']],
    [[2, '(1-\\phi B)\\,\\eta_t=\\varepsilon_t'], '\\qquad', [3, 'x_{T+h}\\in\\{\\text{base},\\,+2\\}'], '\\qquad', [4, '\\hat y_{T+h}=y_T+\\textstyle\\sum_{j\\le h}\\widehat{\\nabla y}_{T+j}']]
  ],
  diagram(K, R){
    const T = R.T, nT = 36, n = nT + R.H, xt = R.x.slice(T - nT, T);
    const xlo = Math.min(...xt, ...R.xA), xhi = Math.max(...xt, ...R.xA), xb = {x:14, y:38, w:98, h:48, lo:xlo, hi:xhi};
    const yt = R.y.slice(T - nT, T), ylo = Math.min(...yt, ...R.b95.lo, ...R.fcA), yhi = Math.max(...yt, ...R.b95.hi, ...R.fcA);
    const pb = {x:498, y:154, w:166, h:100, lo:ylo, hi:yhi}, Xp = i => pb.x + i / (n - 1) * pb.w, Xx = i => xb.x + i / (n - 1) * xb.w;
    return `
      ${K.txt(63, 22, 'Selic $x_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:30, w:110, h:64, s:0, n:0})}
      ${K.spark({...xb, data:[...xt, ...nul(R.H)], s:0, n:0, hot:[]})}
      ${K.line(f1(Xx(nT - .5)), 34, f1(Xx(nT - .5)), 90, {c:'dsh', s:3})}
      ${K.curve(K.sv([...nul(nT - 1), xt[nT - 1], ...R.xB], xb), {s:3, n:3})}
      ${K.curve(K.sv([...nul(nT - 1), xt[nT - 1], ...R.xA], xb), {s:3, n:3, dash:true})}
      ${K.edge([[118, 62], [136, 62]], {s:0})}
      ${K.delay({x:136, y:49, t:'$∇B^b$', s:0, n:0})}
      ${K.txt(155, 42, `$b$ = ${R.b}`, {c:'tmb', s:0, n:0})}
      ${K.edge([[174, 62], [198, 62]], {s:1})}
      ${K.op({x:210, y:62, t:'Σ', s:1, n:1})}
      ${K.edge([[222, 62], [290, 62]], {s:1, lbl:'$z_t$', lp:[272, 54]})}
      ${dot(252, 62, 1)}
      ${K.edge([[252, 62], [252, 90]], {s:1, flow:false})}
      ${K.delay({x:233, y:90, t:'$δB$', s:1, n:1})}
      ${K.edge([[233, 103], [210, 103], [210, 74]], {s:1})}
      ${gain(306, 62, 'r', '$ω_0$', {s:1, n:1})}
      ${K.txt(306, 38, nm(R.w0, 2), {c:'tmb', s:1, n:1})}
      ${K.edge([[322, 62], [418, 62]], {s:1, lbl:'$v(B)∇x_t$', lp:[370, 54]})}
      ${K.op({x:430, y:62, t:'Σ', s:1, n:1})}
      ${K.edge([[430, 22], [430, 50]], {s:1, lbl:'$c$', lp:[438, 34], la:'start'})}
      ${K.edge([[442, 62], [468, 62]], {s:1})}
      ${K.delay({x:468, y:49, t:'$∇^{−1}$', s:1, n:1})}
      ${K.edge([[506, 62], [522, 62]], {s:1})}
      ${K.txt(597, 22, 'juros do crédito $y_t$', {c:'t1', s:0})}
      ${K.box({x:522, y:30, w:150, h:64, s:0, n:0, badge:false})}
      ${K.spark({x:528, y:38, w:138, h:48, data:R.y.slice(0, T), s:0, n:0})}
      ${K.box({x:386, y:122, w:88, h:44, t:tt('$1/(1−φB)$'), sub:`$φ$ = ${nm(R.phi, 2)}`, s:2, n:2})}
      ${K.edge([[430, 122], [430, 74]], {s:2, lbl:'$η_t$', lp:[438, 102], la:'start'})}
      ${K.edge([[430, 196], [430, 166]], {s:2})}
      ${K.box({x:386, y:196, w:88, h:48, s:2, n:2, badge:false})}
      ${K.spark({x:392, y:202, w:76, h:36, data:R.eps.slice(T - 70, T), s:2, n:2})}
      ${K.txt(430, 258, 'choque $ε_t$', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.txt(74, 124, '$R^2$ por atraso $b$', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.box({x:8, y:132, w:132, h:68, s:0, n:0, badge:false})}
      ${K.bars({x:16, y:140, w:116, h:44, data:R.r2b.map(v => Math.max(0, v)), lo:0, hi:Math.max(...R.r2b) * 1.05, s:0, n:0})}
      ${R.r2b.map((_, i) => K.txt(f1(16 + (i + .5) * 116 / 7), 195, String(i), {c:'tm', s:0})).join('')}
      ${K.txt(74, 214, 'meses de atraso', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.txt(228, 132, 'resposta ao impulso $v_j$', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:156, y:140, w:144, h:60, s:1, n:1, badge:false})}
      ${K.bars({x:164, y:148, w:128, h:44, data:R.vj, lo:0, hi:Math.max(...R.vj) * 1.05, s:1, n:1})}
      ${K.txt(228, 214, `repasse total = ${nm(R.ganho, 2)}`, {c:'tm', s:1, n:1, hot:[1]})}
      ${K.box({x:8, y:228, w:352, h:60, t:tt('Cochrane-Orcutt em grade ($b$, $δ$)'), sub:[`$b$ = ${R.b} · $δ$ = ${nm(R.d, 2)} · $ω_0$ = ${nm(R.w0, 2)} · $c$ = ${nm(R.c, 3)}`, `$φ$ = ${nm(R.phi, 2)} · $σ$ = ${nm(R.sig, 2)} · ${R.nG} pares avaliados`], s:2, n:2})}
      ${K.edge([[597, 94], [597, 128]], {s:4})}
      ${K.box({x:490, y:128, w:182, h:134, s:4, n:4, badge:false})}
      ${K.txt(581, 146, 'previsão condicional', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.spark({...pb, data:[...yt, ...nul(R.H)], s:4, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], pb, 4, 4)}
      ${K.line(f1(Xp(nT - .5)), 152, f1(Xp(nT - .5)), 256, {c:'dsh', s:4})}
      ${K.curve(K.sv([...nul(nT - 1), yt[nT - 1], ...R.fcB], pb), {s:4, n:4})}
      ${K.curve(K.sv([...nul(nT - 1), yt[nT - 1], ...R.fcA], pb), {s:4, n:4, dash:true})}
      ${K.txt(581, 278, 'tracejada: Selic +2 p.p.', {c:'tm', s:4, n:4, hot:[4]})}`;
  },
  chart(R){
    const T = R.T, x0 = R.x0, cut = a => a.slice(x0, T).map((v, i) => [x0 + i, v]).filter(p => p[1] != null);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:M.range(R.N).filter(t => t >= x0 && t % 12 === 0).map(t => [t, mesAno(t)]),
      origin:{x:T - .5, label:'origem T', s:3},
      panels:[
        {h:.62, ylabel:'juros do crédito (% a.a.)', layers:[
          {type:'line', pts:cut(R.y), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'line', data:R.ef, x0, s:1, n:1, w:1.4, label:'só Selic e sazonalidade', hot:[1]},
          {type:'line', pts:cut(R.fit), s:2, n:2, w:1.2, label:'ajuste 1 passo', hot:[2]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.15, label:'95%'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', col:'#14202b', r:2, label:'real'},
          {type:'line', data:[R.y[T - 1], ...R.fcA], x0:T - 1, s:4, n:4, w:1.8, dash:true, label:'Selic +2 p.p.'},
          {type:'line', data:[R.y[T - 1], ...R.fcB], x0:T - 1, s:4, n:4, w:2.3, label:'cenário base', hot:[4]}
        ]},
        {h:.38, ylabel:'Selic (% a.a.)', layers:[
          {type:'line', pts:cut(R.x), s:0, n:0, w:1.6},
          {type:'line', data:[R.x[T - 1], ...R.xA], x0:T - 1, s:3, n:3, w:1.6, dash:true},
          {type:'line', data:[R.x[T - 1], ...R.xB], x0:T - 1, s:3, n:3, w:1.8, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\omega_0$', v:R.w0, dec:2, s:1},
        {label:'Repasse', v:R.ganho, dec:2, s:1},
        {label:'MAE com Selic', v:R.mae, dec:2, s:4},
        {label:'MAE sem', v:R.mae0, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   SARIMAX(0,1,1)(0,1,1)₁₂ com Selic e IPCA: inadimplência das famílias
   =================================================================== */
LAB.add({
  id:'sarimax', ord:55, tipo:'estat', fam:'bj', apps:['financas','macro'], topics:['sarimax'],
  name:'SARIMAX — sazonalidade e variáveis exógenas juntas',
  title:'SARIMAX(0,1,1)(0,1,1)₁₂ para a inadimplência das famílias, com Selic e IPCA defasados (dados reais do Banco Central)',
  oque:'Uma regressão cujo erro é um SARIMA: $y_t=\\beta^{\\top}x_t+\\eta_t$, com $\\eta_t$ seguindo um SARIMA$(p,d,q)(P,D,Q)_m$. Sem $x_t$, volta a ser o SARIMA; sem a parte sazonal, é a regressão com erros ARIMA.',
  quando:'Séries sazonais com causas macroeconômicas: inadimplência com Selic e IPCA, crédito com renda, carga com atividade. É a base usual de projeção *forward-looking* (IFRS 9) e de *stress testing*.',
  limite:'O efeito de $x$ é linear e fixo no tempo, e mede associação, não causa. Prever exige o futuro de $x$: defasagens longas ajudam, porque parte dele já é conhecida, mas além delas é preciso um cenário.',
  exec:'real',
  execNote:'<b>Dados reais</b> do Banco Central (SGS): inadimplência PF com recursos livres (21112), Selic (4189) e IPCA em 12 meses (13522). As defasagens são escolhidas por AIC no treino e os coeficientes saem juntos por soma de quadrados condicional (CSS). O MASE é a média de 17 origens de 12 meses, com coeficientes reestimados em cada uma; as defasagens ficam fixas, o que favorece um pouco o modelo.',
  summary:'A Selic de 6 meses atrás e o IPCA de 4 meses atrás explicam parte da inadimplência, o SARIMA cuida da tendência e da sazonalidade que sobram, e a previsão soma as duas partes.',
  run(){
    const I0 = 12, y = MAC.inad.slice(I0), N = y.length, H = 12, T = N - H, lag = (a, k) => y.map((_, t) => a[t + I0 - k]);
    const dd = a => a.map((v, t) => t >= 13 ? v - a[t - 1] - a[t - 12] + a[t - 13] : 0);
    const inv = (a, p, q, n) => { const e = new Float64Array(n), r = p * q; for (let t = 13; t < n; t++) e[t] = a[t] - p * e[t - 1] - q * e[t - 12] - r * e[t - 13]; return e; };
    const wy = dd(y);
    /* para cada (θ, Θ), β sai exato por mínimos quadrados nas séries filtradas */
    const ajuste = (X, n) => {
      const wx = X.map(dd), dot = (a, b) => { let s = 0; for (let t = 13; t < n; t++) s += a[t] * b[t]; return s; };
      const at = (p, q) => {
        const fy = inv(wy, p, q, n), F = wx.map(a => inv(a, p, q, n)); let b = [], v = [];
        if (F.length === 1){ const a = dot(F[0], F[0]); b = [dot(F[0], fy) / a]; v = [1 / a]; }
        if (F.length === 2){ const a = dot(F[0], F[0]), c = dot(F[1], F[1]), d = dot(F[0], F[1]), g = dot(F[0], fy), h = dot(F[1], fy), D = a * c - d * d; b = [(c * g - d * h) / D, (a * h - d * g) / D]; v = [c / D, a / D]; }
        const e = fy.map((u, t) => u - b.reduce((s, w, j) => s + w * F[j][t], 0)); return {p, q, b, v, e, s:dot(e, e)};
      };
      let o = {s:Infinity}; const testa = (p, q) => { const c = at(Math.max(-.98, Math.min(.98, p)), Math.max(-.98, Math.min(.98, q))); if (c.s < o.s) o = c; };
      for (let p = -.9; p <= .91; p += .15) for (let q = -.9; q <= .31; q += .15) testa(p, q);
      for (const h of [.05, .015]){ const {p, q} = o; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i || j) testa(p + i * h, q + j * h); }
      const m = n - 13; o.sig = Math.sqrt(o.s / (m - 2 - X.length)); o.aic = m * Math.log(o.s / m) + 2 * (2 + X.length); o.X = X; return o;
    };
    const aicS = M.range(13).map(k => ajuste([lag(MAC.selic, k)], T).aic), kS = aicS.indexOf(Math.min(...aicS));
    const aicI = M.range(13).map(k => ajuste([lag(MAC.selic, kS), lag(MAC.ipca12, k)], T).aic), kI = aicI.indexOf(Math.min(...aicI));
    const XS = lag(MAC.selic, kS), XI = lag(MAC.ipca12, kI), X = [XS, XI];
    const prever = (o, n, xf) => {
      const z = y.slice(0, n).map((v, t) => v - o.b.reduce((s, w, j) => s + w * o.X[j][t], 0)), e = Array.from(o.e);
      for (let h = 0; h < H; h++){ const t = n + h; e.push(0); z.push(z[t - 1] + z[t - 12] - z[t - 13] + o.p * e[t - 1] + o.q * e[t - 12] + o.p * o.q * e[t - 13]); }
      return {eta:z, y:M.range(H).map(h => z[n + h] + o.b.reduce((s, w, j) => s + w * xf[j][h], 0))};
    };
    /* futuro dos regressores: o que a origem conhece (por causa da defasagem) e, depois disso, o último valor repetido */
    const fut = (a, k, n) => M.range(H).map(h => a[Math.min(n + h + I0 - k, n + I0 - 1)]);
    const xOp = [fut(MAC.selic, kS, T), fut(MAC.ipca12, kI, T)], xRe = X.map(a => a.slice(T, N)), xCh = [xOp[0].map((v, h) => v + (h >= kS ? 3 : 0)), xOp[1]];
    const A = ajuste(X, T), S = ajuste([], T), P = prever(A, T, xOp), fc = P.y, eta = P.eta, fcR = prever(A, T, xRe).y, fcC = prever(A, T, xCh).y, fc0 = prever(S, T, []).y;
    const esc = n => { let s = 0; for (let t = 12; t < n; t++) s += Math.abs(y[t] - y[t - 12]); return s / (n - 12); }, ms = (f, n) => M.mae(y.slice(n, n + H), f) / esc(n);
    const origens = M.range(17).map(i => T - 48 + 3 * i), rol = origens.map(n => { const a = ajuste(X, n), s = ajuste([], n);
      return [ms(prever(s, n, []).y, n), ms(prever(a, n, [fut(MAC.selic, kS, n), fut(MAC.ipca12, kI, n)]).y, n), ms(prever(a, n, X.map(v => v.slice(n, n + H))).y, n)]; });
    const c = Array(H + 14).fill(0); c[0] = 1; c[1] = A.p; c[12] = A.q; c[13] = A.p * A.q;
    const psi = []; for (let j = 0; j < H; j++) psi.push(c[j] + (psi[j - 1] || 0));
    const sdh = fanSd(psi, A.sig), b95 = {lo:fc.map((v, h) => v - 1.96 * sdh[h]), hi:fc.map((v, h) => v + 1.96 * sdh[h])};
    const med = X.map(a => M.mean(a.slice(0, T))), ef = y.map((_, t) => A.b[0] * (XS[t] - med[0]) + A.b[1] * (XI[t] - med[1]));
    const efF = xOp[0].map((v, h) => A.b[0] * (v - med[0]) + A.b[1] * (xOp[1][h] - med[1])), efC = efF.map((v, h) => v + A.b[0] * (xCh[0][h] - xOp[0][h]));
    const w = dd(eta.slice(0, T)), e = Array.from(A.e), fit = y.map((v, t) => t >= 13 && t < T ? v - e[t] : null);
    return {I0, N, H, T, y, test:y.slice(T), XS, XI, kS, kI, aicS, aicI, dAic:S.aic - A.aic, b1:A.b[0], b2:A.b[1], se:A.v.map(v => A.sig * Math.sqrt(v)), th:A.p, TH:A.q, sig:A.sig, sig0:S.sig,
      eta, w, e, fit, ef, efF, efC, xOp, fc, fcR, fcC, fc0, b95, acfW:acfOf(w.slice(13), 14), lb:ljung(e.slice(13), 24, 2),
      um:[ms(fc0, T), ms(fc, T), ms(fcR, T)], mv:[0, 1, 2].map(k => M.mean(rol.map(r => r[k]))), nO:origens.length, ganha:rol.filter(r => r[1] < r[0]).length};
  },
  steps:[
    {t:'Série e exógenas', d:'inadimplência, Selic, IPCA', cap:'A inadimplência das famílias tem ciclo longo e sazonalidade. As candidatas a explicá-la são a Selic e o IPCA em 12 meses, defasados: o aperto no bolso leva meses até virar atraso acima de 90 dias.',
     live:R => `\\text{${mesAno(R.T + R.I0 - 1)}}:\\;\\;y_T=${tn(R.y[R.T - 1], 2)}\\%\\qquad \\text{Selic}=${tn(MAC.selic[R.T + R.I0 - 1], 2)}\\%\\qquad \\text{IPCA}_{12}=${tn(MAC.ipca12[R.T + R.I0 - 1], 2)}\\%`},
    {t:'Efeito de $x$', d:'o X: $\\beta^{\\top}x_t$', cap:'O AIC testa defasagens de 0 a 12 meses. Para a Selic vence a de 6, com 3 e 8 meses logo atrás; para o IPCA, a de 4, com efeito menor e menos certo. Cada variável passa por um ganho: quantos pontos de inadimplência vêm de 1 p.p. a mais. O que sobra é $\\eta_t$.',
     live:R => `\\hat\\beta_{\\text{Selic}}=${tn(R.b1, 3)}\\;(\\pm${tn(R.se[0], 3)}),\\;\\text{lag }${R.kS}\\qquad \\hat\\beta_{\\text{IPCA}}=${tn(R.b2, 3)}\\;(\\pm${tn(R.se[1], 3)}),\\;\\text{lag }${R.kI}`},
    {t:'Diferenças em $\\eta_t$', d:'o I e o S: $d=1,\\;D=1$', cap:'O que sobrou ainda tem tendência e ciclo anual. As diferenças nos lags 1 e 12 os removem. É o mesmo caminho do SARIMA, só que aplicado ao erro da regressão, e não à série bruta.',
     live:R => `w_T=\\nabla\\nabla_{12}\\hat\\eta_T=${tn(R.w[R.T - 1], 3)}\\qquad r_1=${tn(R.acfW[0], 2)},\\;\\; r_{12}=${tn(R.acfW[11], 2)}`},
    {t:'Estimação', d:'$\\hat\\beta,\\hat\\theta,\\hat\\Theta$ de uma vez', cap:'Os quatro coeficientes minimizam juntos a soma dos quadrados do choque ε. Com Selic e IPCA, o desvio-padrão do choque cai e o AIC melhora em relação ao SARIMA puro.',
     live:R => `\\hat\\theta=${tn(R.th, 2)},\\;\\hat\\Theta=${tn(R.TH, 2)}\\quad \\hat\\sigma:\\;${tn(R.sig0, 3)}\\to${tn(R.sig, 3)}\\quad \\Delta\\text{AIC}=-${tn(R.dAic, 1)}\\quad Q_{24}=${tn(R.lb.Q, 1)}\\;(p=${tn(R.lb.p, 2)})`},
    {t:'Futuro de $x$', d:'conhecido ou cenário', cap:'Aqui a defasagem ajuda: a Selic que afeta os próximos 6 meses já aconteceu. Depois disso, a previsão repete o último valor. Num estresse de +3 p.p. logo após a origem, a inadimplência só reage no 7º mês.',
     live:R => `x_{T+1..T+${R.kS}}\\text{: Selic conhecida}\\qquad +3\\text{ p.p. em }T{+}1\\;\\Rightarrow\\;+${tn(3 * R.b1, 2)}\\text{ p.p. de inadimplência a partir de }T{+}${R.kS + 1}`},
    {t:'Previsão', d:'$\\hat\\beta^{\\top}x_{T+h}+\\hat\\eta_{T+h}$', cap:'A previsão soma o efeito das exógenas e a previsão SARIMA do erro. Numa só origem o acaso pesa; por isso a comparação é a média de 17 origens. As exógenas reduzem o erro mesmo usando só o que se sabia na data.',
     live:R => `\\text{MASE médio}:\\;${tn(R.mv[0], 2)}\\text{ sem }x,\\;\\;${tn(R.mv[1], 2)}\\text{ com }x\\text{ da origem},\\;\\;${tn(R.mv[2], 2)}\\text{ com }x\\text{ realizado}`}
  ],
  live:R => `{\\hat y_{T+12}=${tn(R.fc[11], 2)}\\%\\;[${tn(R.b95.lo[11], 2)};\\,${tn(R.b95.hi[11], 2)}]}\\quad\\allowbreak{\\text{melhor que sem }x\\text{ em }${R.ganha}\\text{ de }${R.nO}\\text{ origens}}`,
  formula:[
    [[0, 'y_t'], '=', [1, '\\beta_1\\,\\text{Selic}_{t-6}+\\beta_2\\,\\text{IPCA}_{t-4}'], '+\\;\\eta_t', '\\qquad', [2, '(1-B)(1-B^{12})\\,\\eta_t'], '=', [3, '(1+\\theta B)(1+\\Theta B^{12})\\,\\varepsilon_t']],
    [[3, '(\\hat\\beta,\\hat\\theta,\\hat\\Theta)=\\arg\\min\\textstyle\\sum_t\\hat\\varepsilon_t^{2}'], '\\qquad', [5, '\\hat y_{T+h}='], [4, '\\hat\\beta^{\\top}x_{T+h}'], [5, '+\\;\\hat\\eta_{T+h}']]
  ],
  diagram(K, R){
    const T = R.T, nT = 36, n = nT + R.H, yt = R.y.slice(T - nT, T), lo = Math.min(...yt, ...R.b95.lo), hi = Math.max(...yt, ...R.b95.hi);
    const pb = {x:16, y:196, w:172, h:82, lo, hi}, Xp = i => pb.x + i / (n - 1) * pb.w;
    return `
      ${K.txt(54, 22, `Selic$_{t−${R.kS}}$`, {c:'t1', s:0})}
      ${K.box({x:8, y:30, w:92, h:52, s:0, n:0})}
      ${K.spark({x:14, y:36, w:80, h:40, data:R.XS.slice(0, T), s:0, n:0})}
      ${K.txt(54, 102, `IPCA$_{t−${R.kI}}$`, {c:'t1', s:0})}
      ${K.box({x:8, y:110, w:92, h:52, s:0, n:0, badge:false})}
      ${K.spark({x:14, y:116, w:80, h:40, data:R.XI.slice(0, T), s:0, n:0})}
      ${K.edge([[100, 56], [116, 56]], {s:1})}
      ${gain(132, 56, 'r', 'β₁', {s:1, n:1})}
      ${K.txt(134, 32, nm(R.b1, 2), {c:'tmb', s:1, n:1})}
      ${K.edge([[100, 136], [116, 136]], {s:1})}
      ${gain(132, 136, 'r', 'β₂', {s:1, n:1})}
      ${K.txt(134, 112, nm(R.b2, 2), {c:'tmb', s:1, n:1})}
      ${K.edge([[148, 56], [178, 56]], {s:1})}
      ${K.edge([[148, 136], [190, 136], [190, 68]], {s:1})}
      ${K.op({x:190, y:56, t:'Σ', s:1, n:1})}
      ${K.edge([[202, 56], [264, 56]], {s:1, lbl:'$β′x_t$', lp:[230, 48]})}
      ${K.op({x:276, y:56, t:'Σ', s:1, n:1})}
      ${K.txt(262, 74, '−', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.box({x:208, y:110, w:84, h:52, s:0, n:0, badge:false})}
      ${K.spark({x:214, y:116, w:72, h:40, data:R.y.slice(0, T), s:0, n:0, fill:true})}
      ${K.txt(250, 176, 'inadimplência $y_t$', {c:'t1', s:0})}
      ${K.edge([[276, 110], [276, 68]], {s:1})}
      ${K.txt(286, 84, '+', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.edge([[288, 56], [352, 56]], {s:2, lbl:'$η_t$', lp:[306, 48]})}
      ${dot(325, 56, 2)}
      ${K.edge([[325, 56], [325, 92]], {s:2, flow:false})}
      ${K.delay({x:306, y:92, t:'$B$', s:2, n:2})}
      ${K.edge([[344, 105], [364, 105], [364, 68]], {s:2})}
      ${K.op({x:364, y:56, t:'Σ', s:2, n:2})}
      ${K.txt(374, 84, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.edge([[376, 56], [434, 56]], {s:2, lbl:'$∇η_t$', lp:[390, 48]})}
      ${dot(407, 56, 2)}
      ${K.edge([[407, 56], [407, 92]], {s:2, flow:false})}
      ${K.delay({x:388, y:92, t:'$B^{12}$', s:2, n:2})}
      ${K.edge([[426, 105], [446, 105], [446, 68]], {s:2})}
      ${K.op({x:446, y:56, t:'Σ', s:2, n:2})}
      ${K.txt(456, 84, '−', {c:'tmb', s:2, n:2, hot:[2]})}
      ${K.txt(394, 138, 'SARIMA sobre o erro $η_t$', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.edge([[458, 56], [496, 56]], {s:2})}
      ${K.txt(584, 22, '$w_t$ estacionária', {c:'t1', s:2})}
      ${K.box({x:496, y:30, w:176, h:52, s:2, n:2})}
      ${K.spark({x:504, y:36, w:160, h:40, data:R.w.slice(13), s:2, n:2})}
      ${K.edge([[584, 82], [584, 108]], {s:3})}
      ${K.box({x:496, y:108, w:176, h:46, t:'MA(1)×MA(1)$_{12}$', sub:`$θ$ = ${nm(R.th)} · $Θ$ = ${nm(R.TH)}`, s:3, n:3})}
      ${K.edge([[584, 154], [584, 186]], {s:3, lbl:'choque $ε_t$', lp:[626, 174]})}
      ${K.box({x:496, y:186, w:176, h:52, s:3, n:3, badge:false})}
      ${K.spark({x:504, y:192, w:96, h:40, data:R.e.slice(13), s:3, n:3})}
      ${K.txt(636, 208, 'Ljung-Box', {c:'tm', s:3})}
      ${K.txt(636, 224, `p = ${nm(R.lb.p)}`, {c:'tmb', s:3, n:3})}
      ${K.box({x:384, y:250, w:288, h:42, t:'$β$, $θ$ e $Θ$ estimados juntos (CSS)', sub:`$σ$ do choque: ${nm(R.sig0, 3)} sem $x$ → ${nm(R.sig, 3)} com $x$`, s:3, n:3, badge:false})}
      ${K.edge([[496, 212], [464, 212]], {s:5})}
      ${K.box({x:324, y:188, w:140, h:48, t:'Prevê $η_{T+h}$', sub:'desfaz as diferenças', s:5, n:5, badge:false})}
      ${K.edge([[324, 212], [292, 212]], {s:5})}
      ${K.op({x:280, y:212, t:'Σ', s:5, n:5})}
      ${K.box({x:212, y:250, w:136, h:42, t:'$β′x_{T+h}$', sub:'Selic e IPCA futuros', s:4, n:4})}
      ${K.edge([[280, 250], [280, 224]], {s:4})}
      ${K.edge([[268, 212], [196, 212]], {s:5, lbl:'$ŷ_{T+h}$', lp:[230, 204]})}
      ${K.txt(102, 180, 'previsão e faixa de 95%', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:8, y:188, w:188, h:104, s:5, n:5})}
      ${K.spark({...pb, data:[...yt, ...nul(R.H)], s:5, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], pb, 5, 5)}
      ${K.line(f1(Xp(nT - .5)), 194, f1(Xp(nT - .5)), 284, {c:'dsh', s:5})}
      ${K.curve(K.sv([...nul(nT - 1), yt[nT - 1], ...R.fc], pb), {s:5, n:5})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 72, cut = a => a.slice(x0, T).map((v, i) => [x0 + i, v]).filter(p => p[1] != null);
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'mês',
      xticks:M.range(R.N).filter(t => t >= x0 && t % 12 === 0).map(t => [t, mesAno(t + R.I0)]),
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.64, ylabel:'inadimplência PF (%)', layers:[
          {type:'line', pts:cut(R.y), s:0, n:0, c:'obs', label:'observado'},
          {type:'line', pts:cut(R.eta), s:1, n:1, w:1.3, c:'only', hot:[1, 2]},
          {type:'line', pts:cut(R.fit), s:3, n:3, w:1.3, label:'ajuste 1 passo', hot:[3]},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:5, n:5, op:.15, label:'95%'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:2, label:'real (teste)'},
          {type:'line', data:R.fc0, x0:T, s:5, n:2, w:1.5, dash:true, label:'SARIMA sem $x$', hot:[5]},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.3, label:'SARIMAX', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.36, ylabel:'efeito $β′x_t$ (p.p.)', layers:[
          {type:'bars', data:R.ef.slice(x0, T), x0, signed:true, s:1, n:1, wf:.6},
          {type:'line', pts:cut(R.w), s:2, n:2, w:1.5, c:'only', hot:[2]},
          {type:'bars', data:R.efF, x0:T, signed:true, s:4, n:4, wf:.6},
          {type:'line', data:R.efC, x0:T, s:4, n:4, w:1.5, dash:true, label:'Selic +3 p.p. em $T$+1', hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\beta$ Selic', v:R.b1, dec:2, s:1},
        {label:'$\\hat\\beta$ IPCA', v:R.b2, dec:2, s:1},
        {label:'MASE sem $x$', v:R.mv[0], dec:2, s:5, n:2},
        {label:'MASE com $x$', v:R.mv[1], dec:2, s:5}
      ]
    };
  }
});

/* ===================================================================
   ARFIMA(0,d,0): diferenciação fracionária e memória longa
   =================================================================== */
LAB.add({
  id:'arfima', ord:60, tipo:'estat', fam:'bj', apps:['energia','financas','operacoes'], topics:['long_memory'],
  name:'ARFIMA — memória longa e diferença fracionária',
  title:'ARFIMA(0,d,0): d estimado pelo log-periodograma (GPH), filtro (1−B)^d com pesos hiperbólicos e previsão que volta devagar',
  oque:'Um ARIMA em que a ordem de integração $d$ é fracionária. O operador $(1-B)^d$ vira um filtro com infinitos pesos $\\pi_k$ que decaem hiperbolicamente, e a ACF decai como $k^{2d-1}$, muito mais devagar que a de um ARMA.',
  quando:'Séries que não são passeios aleatórios mas lembram choques por muito tempo: vazões de rios (Hurst), volatilidade realizada, tráfego de redes, inflação. Diagnóstico: ACF lenta e periodograma que explode nas baixas frequências.',
  limite:'Quebras estruturais e mudanças de nível imitam memória longa e enganam o estimador de $d$. O GPH tem variância alta em amostras curtas; a verossimilhança exata é mais eficiente.',
  exec:'real',
  execNote:'Série sintética de vazão gerada por um ARFIMA(0; 0,38; 0) via representação MA(∞) truncada em 900 pesos, com semente fixa cuja origem cai longe da média. Aqui, $d$ é <b>reestimado</b> por GPH (regressão do log-periodograma nas $m=n^{0,6}$ frequências mais baixas), a série é filtrada por $(1-B)^{\\hat d}$ e a previsão usa a forma AR(∞). O AR(1) de comparação ($d=0$) usa $\\hat\\phi=r_1$.',
  summary:'O periodograma revela d, a diferença fracionária branqueia a série sem apagar sua memória, e a previsão volta à média em ritmo hiperbólico, enquanto o AR(1) de mesma autocorrelação no lag 1 esquece em poucos passos.',
  run(){
    const d0 = .38, N = 700, H = 60, T = N - H, K0 = 900;
    const r = M.rng(17), e = Array.from({length:N + K0}, () => M.randn(r));
    const ps0 = [1]; for (let j = 1; j < K0; j++) ps0.push(ps0[j - 1] * (j - 1 + d0) / j);
    const y = []; for (let t = 0; t < N; t++){ let s = 0; for (let j = 0; j < K0; j++) s += ps0[j] * e[t + K0 - j]; y.push(100 + 8 * s); }
    const tr = y.slice(0, T), ybar = M.mean(tr), zc = tr.map(v => v - ybar), m = Math.floor(Math.pow(T, .6));
    const gph = []; for (let j = 1; j <= m; j++){ const lam = 2 * Math.PI * j / T; let re = 0, im = 0; for (let t = 0; t < T; t++){ re += zc[t] * Math.cos(lam * t); im -= zc[t] * Math.sin(lam * t); } gph.push([Math.log(4 * Math.sin(lam / 2) ** 2), Math.log((re * re + im * im) / (2 * Math.PI * T))]); }
    const gx = M.mean(gph.map(p => p[0])), gy = M.mean(gph.map(p => p[1])), slope = M.sum(gph.map(p => (p[0] - gx) * (p[1] - gy))) / M.sum(gph.map(p => (p[0] - gx) ** 2)), dh = -slope, icpt = gy - slope * gx;
    const pi = [1]; for (let k = 1; k < T + H; k++) pi.push(pi[k - 1] * (k - 1 - dh) / k);
    const u = zc.map((_, t) => { let s = 0; for (let k = 0; k <= t; k++) s += pi[k] * zc[t - k]; return s; });
    const sig = M.sd(u.slice(60));
    const zf = zc.slice(); for (let h = 0; h < H; h++){ const t = T + h; let s = 0; for (let k = 1; k <= t; k++) s -= pi[k] * zf[t - k]; zf.push(s); }
    const fc = zf.slice(T).map(v => v + ybar);
    const psi = [1]; for (let j = 1; j < H; j++) psi.push(psi[j - 1] * (j - 1 + dh) / j);
    const sdh = fanSd(psi, sig), bd = q => ({lo:fc.map((v, h) => v - q * sdh[h]), hi:fc.map((v, h) => v + q * sdh[h])});
    const ac = acfOf(tr, 40), phA = ac[0], fcA = Array.from({length:H}, (_, h) => ybar + phA ** (h + 1) * zc[T - 1]);
    const acTh = [dh / (1 - dh)]; for (let k = 2; k <= 40; k++) acTh.push(acTh[k - 2] * (k - 1 + dh) / (k - dh));
    const acU = acfOf(u.slice(60), 20), test = y.slice(T), rmse = M.rmse(test, fc), rmseA = M.rmse(test, fcA);
    const wts = Array.from({length:150}, (_, j) => -pi[j + 1]), lowf = maC(tr, 31);
    const keep = (fc[19] - ybar) / (fc[0] - ybar), keepA = (fcA[19] - ybar) / (fcA[0] - ybar);
    return {N, H, T, y, tr, ybar, m, gph, dh, icpt, slope, hurst:dh + .5, pi, u, sig, fc, sdh, b95:bd(1.96), b80:bd(1.2816), ac, phA, fcA, acTh, acU, test, rmse, rmseA, wts, lowf, keep, keepA};
  },
  steps:[
    {t:'Memória longa', d:'ACF hiperbólica', cap:'A vazão passa décadas acima ou abaixo da média. A ACF amostral (barras) decai muito mais devagar que a de um AR(1) com a mesma autocorrelação no lag 1 (curva tracejada): é memória longa, não um ARMA.',
     live:R => `r_1=${tn(R.ac[0], 2)},\\;r_{10}=${tn(R.ac[9], 2)},\\;r_{40}=${tn(R.ac[39], 2)}\\quad\\text{vs. AR(1): }\\hat\\phi^{10}=${tn(R.phA ** 10, 3)},\\;\\hat\\phi^{40}=${tn(R.phA ** 40, 5)}`},
    {t:'GPH', d:'$d$ pelo log-periodograma', cap:'Nas baixas frequências o periodograma explode como $\\lambda^{-2d}$. Regredindo o log do periodograma no log de $4\\sin^2(\\lambda/2)$ nas $m$ menores frequências, a inclinação é $-d$ (Geweke e Porter-Hudak).',
     live:R => `m=\\lfloor n^{0,6}\\rfloor=${R.m}\\quad\\text{inclinação}=${tn(R.slope, 3)}\\;\\Rightarrow\\;\\hat d=${tn(R.dh, 3)},\\;\\; H=\\hat d+\\tfrac12=${tn(R.hurst, 2)}`},
    {t:'Pesos π', d:'expansão de $(1-B)^d$', cap:'A expansão binomial de $(1-B)^d$ é um filtro com infinitos atrasos. Com $d$ fracionário os pesos são negativos e decaem como $k^{-1-d}$: lentos demais para um ARMA, rápidos o bastante para a série não ser um passeio aleatório.',
     live:R => `\\pi_1=-\\hat d=${tn(R.pi[1], 3)},\\;\\pi_2=${tn(R.pi[2], 3)},\\;\\pi_{10}=${tn(R.pi[10], 4)},\\;\\pi_{100}=${tn(R.pi[100], 5)}`},
    {t:'Série filtrada', d:'$u_t$ vira ruído branco', cap:'Aplicando o filtro com $\\hat d$ a toda a história disponível, a série fracionariamente diferenciada $u_t$ não tem mais autocorrelação: a memória longa inteira estava em um único parâmetro.',
     live:R => `u_t=(1-B)^{\\hat d}(y_t-\\bar y):\\;\\; r_1(u)=${tn(R.acU[0], 3)},\\;r_2(u)=${tn(R.acU[1], 3)}\\;\\;(\\pm${tn(2 / Math.sqrt(R.T - 60), 2)}),\\;\\;\\hat\\sigma_u=${tn(R.sig, 2)}`},
    {t:'Previsão', d:'$\\hat d$ × $d=0$', cap:'A previsão ARFIMA usa a forma AR(∞): todos os pesos $\\pi_k$ sobre a história inteira. Ela volta à média em ritmo hiperbólico, enquanto o AR(1) com o mesmo $r_1$ ($d=0$) esquece o estado atual em poucos passos.',
     live:R => `\\dfrac{\\hat y_{T+20}-\\bar y}{\\hat y_{T+1}-\\bar y}:\\;\\text{ARFIMA }${tn(100 * R.keep, 0)}\\%\\;\\text{vs. AR(1) }${tn(100 * R.keepA, 3)}\\%\\quad \\text{RMSE}_{60}:\\;${tn(R.rmse, 2)}\\;\\text{vs.}\\;${tn(R.rmseA, 2)}`}
  ],
  live:R => `\\hat d=${tn(R.dh, 2)}\\;(H=${tn(R.hurst, 2)})\\quad \\text{RMSE ARFIMA}=${tn(R.rmse, 2)}\\;\\;\\text{vs.}\\;\\;\\text{AR(1)}=${tn(R.rmseA, 2)}`,
  formula:[
    [[0, '\\rho_k\\sim C\\,k^{2d-1}'], '\\quad', [1, '\\log I(\\lambda_j)=c-d\\,\\log\\!\\big(4\\sin^2\\tfrac{\\lambda_j}{2}\\big)+u_j'], '\\quad', [2, '(1-B)^d=\\textstyle\\sum_{k\\ge0}\\pi_kB^k,\\;\\;\\pi_k=\\pi_{k-1}\\tfrac{k-1-d}{k}']],
    [[3, 'u_t=(1-B)^{\\hat d}\\,(y_t-\\bar y)'], '\\quad', [4, '\\hat y_{T+h}=\\bar y-\\textstyle\\sum_{k\\ge1}\\pi_k\\,(\\hat y_{T+h-k}-\\bar y)']]
  ],
  diagram(K, R){
    const T = R.T, gxs = R.gph.map(p => p[0]), gys = R.gph.map(p => p[1]);
    const gx0 = Math.min(...gxs), gx1 = Math.max(...gxs), gy0 = Math.min(...gys), gy1 = Math.max(...gys), gb = {x:492, y:34, w:168, h:68};
    const GX = v => gb.x + (v - gx0) / (gx1 - gx0) * gb.w, GY = v => gb.y + gb.h - (v - gy0) / (gy1 - gy0) * gb.h;
    const ab = {x:490.2, y:142, w:171.6, h:58, lo:-.1, hi:1};
    const nT = 60, tail = R.tr.slice(T - nT), n = nT + R.H, flo = Math.min(...tail, ...R.b95.lo), fhi = Math.max(...tail, ...R.b95.hi);
    const fb = {x:488, y:238, w:176, h:48, lo:flo, hi:fhi}, Xf = i => fb.x + i / (n - 1) * fb.w, Yf = v => fb.y + fb.h - (v - flo) / (fhi - flo) * fb.h;
    const pk = R.pi.slice(1, 57), ucb = 2 / Math.sqrt(T - 60), uz = 250, ua = v => uz - v / .5 * 26;
    return `
      ${K.txt(66, 26, 'vazão $y_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:34, w:116, h:62, s:0, n:0})}
      ${K.spark({x:14, y:42, w:104, h:46, data:R.tr.slice(T - 240), s:0, n:0})}
      ${K.txt(66, 114, `$H$ = $d$ + ½ = ${nm(R.hurst, 2)}`, {c:'tm', s:1, n:1, hot:[1]})}
      ${K.txt(270, 30, '$(1−B)^d$ = $Σ π_k B^k$', {c:'t1', s:2})}
      ${K.edge([[124, 65], [160, 65]], {s:2})}
      ${dot(142, 65, 2)}
      ${K.delay({x:160, y:52, t:'$B$', s:2, n:2})}
      ${K.edge([[198, 65], [234, 65]], {s:2})}
      ${dot(216, 65, 2)}
      ${K.delay({x:234, y:52, t:'$B$', s:2, n:2})}
      ${K.edge([[272, 65], [308, 65]], {s:2})}
      ${dot(290, 65, 2)}
      ${K.delay({x:308, y:52, t:'$B$', s:2, n:2})}
      ${K.edge([[346, 65], [376, 65]], {s:2, noarrow:true})}
      ${dot(364, 65, 2)}
      ${K.txt(394, 69, '⋯', {c:'t1', s:2})}
      ${[142, 216, 290, 364].map((x, k) => K.edge([[x, 65], [x, 104]], {s:2, lbl:`$π_${k}$`, lp:[x + 5, 90], la:'start'})).join('')}
      ${K.box({x:130, y:104, w:280, h:56, s:2, n:2, badge:false})}
      ${K.bars({x:136, y:110, w:268, h:44, data:pk, lo:R.pi[1] * 1.04, hi:0, signed:true, s:2, n:2, gap:.3})}
      ${K.txt(402, 136, 'cauda ∝ $k^{−1−d}$', {c:'tm', a:'end', s:2})}
      ${K.txt(402, 150, `$π_1$ = −$d$ = ${nm(R.pi[1], 2)}`, {c:'tmb', a:'end', s:2, n:2})}
      ${K.edge([[270, 160], [270, 178]], {s:2})}
      ${K.op({x:270, y:188, r:10, t:'Σ', s:2, n:2})}
      ${K.edge([[270, 198], [270, 216]], {s:3, lbl:'$u_t$', lp:[276, 210], la:'start'})}
      ${K.box({x:140, y:216, w:260, h:68, s:3, n:3})}
      ${K.spark({x:150, y:224, w:144, h:52, data:R.u.slice(T - 200), s:3, n:3})}
      ${K.line(308, uz, 392, uz, {s:3})}
      ${K.line(308, f1(ua(ucb)), 392, f1(ua(ucb)), {c:'dsh', s:3})}${K.line(308, f1(ua(-ucb)), 392, f1(ua(-ucb)), {c:'dsh', s:3})}
      ${K.bars({x:308, y:224, w:84, h:52, data:R.acU, lo:-.5, hi:.5, signed:true, s:3, n:3})}
      ${K.txt(350, 234, 'ACF de $u_t$', {c:'tm', s:3})}
      ${K.txt(68, 244, 'série filtrada', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.txt(68, 258, '≈ ruído branco', {c:'tm', s:3})}
      ${K.txt(576, 20, `GPH: inclinação −$d$ ⇒ $d$ = ${nm(R.dh, 2)}`, {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:480, y:26, w:192, h:84, s:1, n:1})}
      ${R.gph.map(p => K.circle(f1(GX(p[0])), f1(GY(p[1])), 1.9, {s:1, n:1})).join('')}
      ${K.curve(`M${f1(GX(gx0))} ${f1(GY(R.icpt + R.slope * gx0))}L${f1(GX(gx1))} ${f1(GY(R.icpt + R.slope * gx1))}`, {s:1, n:1})}
      ${K.txt(496, 104, 'log $λ^2$ →', {c:'tm', a:'start', s:1})}
      ${K.txt(576, 128, 'ACF: hiperbólica × AR(1)', {c:'t2', s:0, n:0, hot:[0]})}
      ${K.box({x:480, y:134, w:192, h:74, s:0, n:0})}
      ${K.bars({x:488, y:142, w:176, h:58, data:R.ac, lo:-.1, hi:1, s:0, n:0, gap:.3})}
      ${K.curve(K.sv(R.ac.map((_, k) => R.phA ** (k + 1)), ab), {s:0, n:0, dash:true, c:'thin', col:'#5f6b77', hot:[]})}
      ${K.curve(K.sv(R.acTh, ab), {s:1, n:1})}
      ${K.txt(576, 226, 'previsão: $d$ × $d$ = 0', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:480, y:232, w:192, h:60, s:4, n:4})}
      ${K.line(fb.x, f1(Yf(R.ybar)), fb.x + fb.w, f1(Yf(R.ybar)), {c:'dsh', s:4})}
      ${K.spark({...fb, data:[...tail, ...nul(R.H)], s:4, n:0, hot:[]})}
      ${band([...nul(nT), ...R.b95.lo], [...nul(nT), ...R.b95.hi], fb, 4, 4, .16)}
      ${K.curve(K.sv([...nul(nT - 1), tail[nT - 1], ...R.fcA], fb), {s:4, col:'#5f6b77', dash:true, c:'thin', hot:[]})}
      ${K.curve(K.sv([...nul(nT - 1), tail[nT - 1], ...R.fc], fb), {s:4, n:4})}
      ${K.line(f1(Xf(nT - .5)), 236, f1(Xf(nT - .5)), 288, {c:'dsh', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 150;
    return {
      W:520, H:300, x:[x0, R.N - 1], xlabel:'ano',
      origin:{x:T - .5, label:'origem T', s:4},
      panels:[
        {h:.56, ylabel:'vazão $y_t$', layers:[
          {type:'line', pts:R.tr.slice(x0).map((v, i) => [x0 + i, v]), s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'line', pts:R.lowf.slice(x0).map((v, i) => [x0 + i, v]), s:1, n:1, w:2, c:'only', hot:[1]},
          {type:'hline', y:R.ybar, s:0, n:0},
          {type:'band', lo:R.b95.lo, hi:R.b95.hi, x0:T, s:4, n:4, op:.15, label:'95%'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', col:'#14202b', r:1.6, label:'real'},
          {type:'line', data:[R.tr[T - 1], ...R.fcA], x0:T - 1, s:4, n:0, w:1.6, dash:true, col:'#5f6b77', label:'AR(1), $d$ = 0'},
          {type:'line', data:[R.tr[T - 1], ...R.fc], x0:T - 1, s:4, n:4, w:2.3, label:'ARFIMA', hot:[4]}
        ]},
        {h:.2, ylabel:'peso de $y_{T−j}$', layers:[
          {type:'bars', pts:R.wts.map((v, j) => [T - 1 - j, v]), s:2, n:2, wf:.7},
          {type:'pt', x:T - 1, y:R.phA, s:2, n:0, r:3, text:'AR(1)', a:'end'}
        ]},
        {h:.24, ylabel:'$u_t$ filtrada', layers:[
          {type:'bars', pts:R.u.slice(x0).map((v, i) => [x0 + i, v]), s:3, n:3, wf:.7}
        ]}
      ],
      readouts:[
        {label:'$\\hat d$', v:R.dh, dec:2, s:1},
        {label:'Hurst', v:R.hurst, dec:2, s:1},
        {label:'RMSE ARFIMA', v:R.rmse, dec:2, s:4, n:4},
        {label:'RMSE AR(1)', v:R.rmseA, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   Análise de intervenção: pulso, degrau e rampa sobre um AR(1)
   =================================================================== */
LAB.add({
  id:'intervention', ord:70, tipo:'estat', fam:'bj', apps:['causal','demanda','macro'], topics:['intervention'],
  name:'Análise de intervenção — pulso, degrau e rampa',
  title:'Três eventos conhecidos sobre um ruído AR(1): efeitos estimados por GLS em grade e o contrafactual sem os eventos',
  oque:'Eventos com data conhecida entram como variáveis indicadoras filtradas por funções de transferência (Box e Tiao): um **pulso** com decaimento, um **degrau** permanente e uma **rampa** até um novo patamar, somados a um ruído ARIMA.',
  quando:'Greves, mudanças de regra, campanhas, pandemia: sempre que um evento conhecido deixa marca na série e é preciso medir o efeito ou impedir que ele contamine a identificação do ARIMA.',
  limite:'O efeito é medido contra o que o modelo projetaria sem o evento, supondo que nada mais mudou. A forma do efeito (pulso, degrau, rampa) é uma hipótese; sem série de controle, a leitura causal é frágil.',
  exec:'real',
  execNote:'Série mensal sintética com nível 100, ruído AR(1) ($\\phi=0{,}55$) e três eventos: pulso em $T_1=30$ ($\\omega_P=-18$, $\\delta=0{,}6$), degrau em $T_2=62$ ($+12$) e rampa de 12 meses em $T_3=88$ ($+14$). Os efeitos são <b>reestimados</b> aqui por mínimos quadrados generalizados em quase-diferenças, com $\\delta$ e $\\phi$ em grade.',
  summary:'Cada evento vira um insumo indicador, seu filtro de transferência dá a forma do efeito e o ruído AR(1) leva o resto; subtraindo os efeitos estimados, sobra o contrafactual, a série sem os eventos.',
  run(){
    const N = 120, T1 = 30, T2 = 62, T3 = 88, L = 12, mu0 = 100, wP0 = -18, dl0 = .6, wS0 = 12, wR0 = 14, ph0 = .55, sd = 2, burn = 50;
    const r = M.rng(53), Nt = []; let v = 0;
    for (let t = 0; t < N + burn; t++){ v = ph0 * v + sd * M.randn(r); if (t >= burn) Nt.push(v); }
    const P = M.range(N).map(t => t === T1 ? 1 : 0), S = M.range(N).map(t => t >= T2 ? 1 : 0), Rm = M.range(N).map(t => t < T3 ? 0 : Math.min(1, (t - T3 + 1) / L));
    const tc = d => { const a = []; let z = 0; P.forEach(p => { z = d * z + p; a.push(z); }); return a; };
    const tP = tc(dl0), trueE = M.range(N).map(t => wP0 * tP[t] + wS0 * S[t] + wR0 * Rm[t]), y = trueE.map((e, t) => mu0 + e + Nt[t]);
    const fitG = (d, phi) => { const Xp = tc(d), X = [], Yv = []; for (let t = 1; t < N; t++){ X.push([1 - phi, Xp[t] - phi * Xp[t - 1], S[t] - phi * S[t - 1], Rm[t] - phi * Rm[t - 1]]); Yv.push(y[t] - phi * y[t - 1]); } const bta = M.ols(X, Yv); let sse = 0; X.forEach((row, i) => { sse += (Yv[i] - M.dot(row, bta)) ** 2; }); return {bta, sse, X, Xp}; };
    let best = null, nG = 0;
    for (let d = 0; d <= .9501; d += .05) for (let phi = -.3; phi <= .9501; phi += .05){ nG++; const g = fitG(d, phi); if (!best || g.sse < best.sse) best = {...g, d, phi}; }
    const d0 = best.d, p0 = best.phi;
    for (let d = Math.max(0, d0 - .05); d <= Math.min(.98, d0 + .0501); d += .01) for (let phi = p0 - .05; phi <= p0 + .0501; phi += .01){ const g = fitG(d, phi); if (g.sse < best.sse) best = {...g, d, phi}; }
    const {bta, d, phi, X, Xp} = best, [mu, wP, wS, wR] = bta, s2 = best.sse / (N - 1 - 6);
    const A = Array.from({length:4}, () => Array(4).fill(0)); X.forEach(row => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) A[i][j] += row[i] * row[j]; });
    const se = [0, 1, 2, 3].map(j => Math.sqrt(s2 * M.solve(A, [0, 1, 2, 3].map(i => i === j ? 1 : 0))[j]));
    const eP = Xp.map(x => wP * x), eS = S.map(x => wS * x), eR = Rm.map(x => wR * x), eT = M.range(N).map(t => eP[t] + eS[t] + eR[t]);
    const cf = y.map((x, t) => x - eT[t]), nH = cf.map(x => x - mu), eps = nH.map((x, t) => t ? x - phi * nH[t - 1] : null).slice(1);
    const lossP = M.sum(eP), gainEnd = eS[N - 1] + eR[N - 1];
    return {N, T1, T2, T3, L, y, P, S, Rm, trueE, mu, wP, wS, wR, d, phi, sig:Math.sqrt(s2), se, tP:wP / se[1], tS:wS / se[2], tR:wR / se[3], eP, eS, eR, eT, cf, eps, lossP, gainEnd, nG};
  },
  steps:[
    {t:'Série e eventos', d:'datas $T_1,T_2,T_3$', cap:'A série mensal oscila em torno de um nível, com memória AR(1), e três eventos de data conhecida deixam marcas. Sem modelá-los, o ARIMA confundiria as marcas com dinâmica.',
     live:R => `\\bar y_{t<T_1}=${tn(M.mean(R.y.slice(0, R.T1)), 2)},\\quad y_{T_1}=${tn(R.y[R.T1], 2)},\\quad \\bar y_{t\\ge T_3+L}=${tn(M.mean(R.y.slice(R.T3 + R.L)), 2)}`},
    {t:'Pulso', d:'$\\omega_P/(1-\\delta B)$', cap:'Uma greve derruba a série em $T_1$ e o efeito some aos poucos: o pulso $P_t$ passa por um ganho $\\omega_P$ e por um filtro recursivo com taxa δ (mudança temporária, TC).',
     live:R => `\\hat\\omega_P=${tn(R.wP, 2)}\\;(t=${tn(R.tP, 1)}),\\;\\;\\hat\\delta=${tn(R.d, 2)}\\;\\Rightarrow\\;\\text{efeito em }T_1+3:\\;${tn(R.eP[R.T1 + 3], 2)}`},
    {t:'Degrau', d:'$\\omega_S\\,S_t$', cap:'Uma mudança de regra em $T_2$ desloca o nível de forma permanente: o degrau $S_t$ vale 1 a partir da data, multiplicado pelo ganho $\\omega_S$ (mudança de nível, LS).',
     live:R => `\\hat\\omega_S=${tn(R.wS, 2)}\\;\\;(\\text{e.p. }${tn(R.se[2], 2)},\\;t=${tn(R.tS, 1)})`},
    {t:'Rampa', d:'$\\omega_R\\,R_t$', cap:'Um novo canal de vendas, a partir de $T_3$, sobe o nível gradualmente durante 12 meses até um novo patamar: a rampa $R_t$ vai de 0 a 1, multiplicada por $\\omega_R$.',
     live:R => `\\hat\\omega_R=${tn(R.wR, 2)}\\;\\;(\\text{e.p. }${tn(R.se[3], 2)},\\;t=${tn(R.tR, 1)}),\\quad R_t=\\min\\!\\big(1,\\tfrac{t-T_3+1}{12}\\big)`},
    {t:'Ruído e contrafactual', d:'GLS e série sem eventos', cap:'O ruído $N_t$ segue um AR(1): a estimação é feita em quase-diferenças (GLS) e a grade escolhe δ e φ. Subtraindo os efeitos estimados, sobra o contrafactual: o que a série teria feito sem os eventos.',
     live:R => `\\hat\\mu=${tn(R.mu, 2)},\\;\\hat\\phi=${tn(R.phi, 2)},\\;\\hat\\sigma=${tn(R.sig, 2)}\\quad \\textstyle\\sum_t\\hat e^{P}_t=${tn(R.lossP, 1)},\\;\\;\\text{efeito final}=${tn(R.gainEnd, 1)}`}
  ],
  live:R => `y_T-\\hat y^{\\,\\text{cf}}_T=${tn(R.eT[R.N - 1], 2)}\\quad(\\hat\\omega_S+\\hat\\omega_R)\\qquad \\text{perda acumulada do pulso}=${tn(R.lossP, 1)}`,
  formula:[
    [[0, 'y_t=\\mu+\\textstyle\\sum_i\\frac{\\omega_i(B)}{\\delta_i(B)}I_{i,t}+N_t'], '\\quad', [1, '\\dfrac{\\omega_P}{1-\\delta B}P^{(T_1)}_t'], '\\quad', [2, '\\omega_S\\,S^{(T_2)}_t'], '\\quad', [3, '\\omega_R\\,R^{(T_3)}_t']],
    [[4, '(1-\\phi B)N_t=\\varepsilon_t,\\qquad \\hat y^{\\,\\text{cf}}_t=y_t-\\textstyle\\sum_i\\hat e_{i,t}']]
  ],
  diagram(K, R){
    const rows = [48, 118, 188], N = R.N, lo = Math.min(...R.y, ...R.cf), hi = Math.max(...R.y, ...R.cf);
    const yb = {x:440, y:86, w:224, h:64, lo, hi}, cb = {x:440, y:192, w:224, h:90, lo, hi};
    const XY = (b, i) => f1(b.x + i / (N - 1) * b.w);
    const sig = (yc, k) => {
      const b = yc + 12, t = yc - 12;
      return k === 0 ? `M14 ${b}L44 ${b}L44 ${t}L50 ${t}L50 ${b}L86 ${b}` : k === 1 ? `M14 ${b}L48 ${b}L48 ${t}L86 ${t}` : `M14 ${b}L42 ${b}L68 ${t}L86 ${t}`;
    };
    const lbl = ['pulso $P_t$', 'degrau $S_t$', 'rampa $R_t$'], gl = ['$ω_P$', '$ω_S$', '$ω_R$'], Ts = [R.T1, R.T2, R.T3];
    let s = '';
    rows.forEach((yc, i) => {
      const k = i + 1;
      s += K.txt(50, yc - 26, lbl[i], {c:'t2', s:k, n:k, hot:[k]});
      s += K.box({x:8, y:yc - 20, w:84, h:40, s:k, n:k, badge:false});
      s += K.curve(sig(yc, i), {s:k, n:k});
      s += K.edge([[92, yc], [108, yc]], {s:k});
      s += gain(124, yc, 'r', gl[i], {s:k, n:k});
      s += K.line(XY(yb, Ts[i]), yb.y - 4, XY(yb, Ts[i]), yb.y + yb.h + 4, {c:'dsh', s:k, n:k, hot:[k], style:`stroke:${col(k)}`});
    });
    s += `
      ${K.edge([[140, 48], [164, 48]], {s:1})}
      ${K.op({x:176, y:48, t:'Σ', s:1, n:1})}
      ${K.edge([[188, 48], [316, 48], [316, 106]], {s:1})}
      ${dot(212, 48, 1)}
      ${K.edge([[212, 48], [212, 70]], {s:1, flow:false})}
      ${K.delay({x:193, y:70, t:'$δB$', s:1, n:1})}
      ${K.edge([[193, 83], [176, 83], [176, 60]], {s:1})}
      ${K.txt(266, 40, `${nm(R.wP, 1)} · $δ$ = ${nm(R.d, 2)}`, {c:'tmb', s:1, n:1})}
      ${K.edge([[140, 118], [304, 118]], {s:2})}
      ${K.txt(230, 110, `${R.wS >= 0 ? '+' : ''}${nm(R.wS, 1)}`, {c:'tmb', s:2, n:2})}
      ${K.edge([[140, 188], [316, 188], [316, 130]], {s:3})}
      ${K.txt(230, 180, `${R.wR >= 0 ? '+' : ''}${nm(R.wR, 1)}`, {c:'tmb', s:3, n:3})}
      ${K.op({x:316, y:118, t:'Σ', s:1, n:1})}
      ${K.edge([[328, 118], [368, 118]], {s:1, lbl:'efeitos', lp:[348, 110]})}
      ${K.op({x:380, y:118, t:'Σ', s:0, n:0})}
      ${K.edge([[380, 80], [380, 106]], {s:0, lbl:`$μ$ = ${nm(R.mu, 1)}`, lp:[372, 92], la:'end'})}
      ${K.edge([[392, 118], [432, 118]], {s:0, lbl:'$y_t$', lp:[412, 110]})}
      ${K.txt(552, 70, 'série $y_t$ e eventos', {c:'t1', s:0})}
      ${K.box({x:432, y:78, w:240, h:80, s:0, n:0})}
      ${K.spark({...yb, data:R.y, s:0, n:0, hot:[]})}
      ${K.box({x:340, y:160, w:80, h:40, t:tt('$1/(1−φB)$'), sub:`$φ$ = ${nm(R.phi, 2)}`, s:4, n:4})}
      ${K.edge([[380, 160], [380, 130]], {s:4, lbl:'$N_t$', lp:[388, 148], la:'start'})}
      ${K.edge([[380, 230], [380, 200]], {s:4})}
      ${K.box({x:340, y:230, w:80, h:42, s:4, n:4, badge:false})}
      ${K.spark({x:346, y:236, w:68, h:30, data:R.eps, s:4, n:4})}
      ${K.txt(380, 288, 'choque $ε_t$', {c:'t2', s:4})}
      ${K.box({x:8, y:226, w:300, h:58, t:tt('GLS em grade ($δ$, $φ$)'), sub:[`$δ$ = ${nm(R.d, 2)} · $φ$ = ${nm(R.phi, 2)} · $σ$ = ${nm(R.sig, 2)}`, `${R.nG} pares + refino · erros-padrão GLS`], s:4, n:4})}
      ${K.txt(552, 176, 'observado × contrafactual', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:432, y:184, w:240, h:106, s:4, n:4, badge:false})}
      ${band(R.y.map((x, t) => Math.min(x, R.cf[t])), R.y.map((x, t) => Math.max(x, R.cf[t])), cb, 4, 4, .22)}
      ${K.spark({...cb, data:R.y, s:4, n:0, hot:[]})}
      ${K.curve(K.sv(R.cf, cb), {s:4, n:4, dash:true})}`;
    return s;
  },
  chart(R){
    const N = R.N, lo = R.y.map((x, t) => Math.min(x, R.cf[t])), hi = R.y.map((x, t) => Math.max(x, R.cf[t]));
    return {
      W:520, H:300, x:[0, N - 1], xlabel:'mês',
      panels:[
        {h:.62, ylabel:'nível $y_t$', layers:[
          {type:'vline', x:R.T1, s:1, n:1, text:'pulso'},
          {type:'vline', x:R.T2, s:2, n:2, text:'degrau'},
          {type:'vline', x:R.T3, s:3, n:3, text:'rampa'},
          {type:'band', lo, hi, x0:0, s:4, n:4, op:.22, label:'efeito estimado'},
          {type:'line', data:R.y, s:0, c:'obs', col:'#14202b', label:'observado'},
          {type:'line', data:R.cf, s:4, n:4, w:1.8, dash:true, label:'contrafactual'}
        ]},
        {h:.38, ylabel:'efeitos $ê_{i,t}$', layers:[
          {type:'line', data:R.trueE, s:4, n:0, w:1.4, dash:true, col:'#5f6b77', label:'efeito verdadeiro'},
          {type:'line', data:R.eP, s:1, n:1, w:1.8, hot:[1]},
          {type:'line', data:R.eS, s:2, n:2, w:1.8, hot:[2]},
          {type:'line', data:R.eR, s:3, n:3, w:1.8, hot:[3]},
          {type:'line', data:R.eT, s:4, n:4, w:2.2, label:'soma estimada', hot:[4]}
        ]}
      ],
      readouts:[
        {label:'$\\hat\\omega_P$', v:R.wP, dec:1, s:1},
        {label:'$\\hat\\omega_S$', v:R.wS, dec:1, s:2},
        {label:'$\\hat\\omega_R$', v:R.wR, dec:1, s:3},
        {label:'$\\hat\\delta$', v:R.d, dec:2, s:1}
      ]
    };
  }
});

})();
