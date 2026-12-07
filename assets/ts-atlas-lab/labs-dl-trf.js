/* Laboratório · Deep learning: Transformers e modelos fundacionais
   Padrão neural honesto (como o LSTM de labs-dl-seq.js): o que dá para calcular de verdade é calculado
   (atenção por produto escalar, softmax, tokenização, FFT, cabeças lineares por mínimos quadrados,
   regressão quantílica, EM da mistura); projeções e camadas internas são fixas e declaradas em execNote.
   Nenhum número exibido vem de um checkpoint real (Chronos, TimesFM, Moirai, Lag-Llama). */
(function(){
'use strict';
const {K, M, tn} = LAB;
const f1 = LAB.f1, nf = LAB.nf, col = LAB.col;

/* ---------- utilidades comuns ---------- */
const softmax = a => { let m = -Infinity; for (const v of a) if (v > m) m = v; const e = a.map(v => Math.exp(v - m)), s = M.sum(e); return e.map(v => v / s); };
const gelu = z => .5 * z * (1 + Math.tanh(.7978845608 * (z + .044715 * z * z * z)));
const lnorm = v => { const m = M.mean(v), s = Math.sqrt(M.mean(v.map(u => (u - m) ** 2)) + 1e-5); return v.map(u => (u - m) / s); };
const rmat = (r, m, n, sc) => Array.from({length:m}, () => Array.from({length:n}, () => sc * M.randn(r)));
const mv = (A, x) => A.map(row => M.dot(row, x));
const hcyc = (t, p) => [Math.sin(2 * Math.PI * t / p), Math.cos(2 * Math.PI * t / p)];
/* média por blocos a×b de uma matriz (para miniaturas e mapas de calor) */
const pool = (Mx, a, b) => Array.from({length:Math.floor(Mx.length / a)}, (_, i) => Array.from({length:Math.floor(Mx[0].length / b)}, (_, j) => { let s = 0; for (let u = 0; u < a; u++) for (let v = 0; v < b; v++) s += Mx[i * a + u][j * b + v]; return s / (a * b); }));
/* normaliza uma matriz para 0..1 (por máximo, ou min-máx) */
const norm01 = (A, mm) => { const v = A.flat().filter(z => z != null), lo = mm ? Math.min(...v) : 0, hi = Math.max(...v); return A.map(r => r.map(z => z == null ? null : (z - lo) / ((hi - lo) || 1))); };
/* ridge com várias saídas (intercepto na 1ª coluna, sem penalidade) */
function ridgeMulti(X, Y, lam){
  const p = X[0].length, q = Y[0].length, A = Array.from({length:p}, () => Array(p).fill(0)), B = Array.from({length:p}, () => Array(q).fill(0));
  X.forEach((row, t) => { for (let i = 0; i < p; i++){ const ri = row[i]; if (!ri) continue; for (let j = 0; j < p; j++) A[i][j] += ri * row[j]; for (let k = 0; k < q; k++) B[i][k] += ri * Y[t][k]; } });
  for (let i = 1; i < p; i++) A[i][i] += lam;
  return Array.from({length:q}, (_, k) => M.solve(A, B.map(r => r[k])));
}
/* atributos data-s / data-h / --bc para SVG escrito à mão (o.style entra dentro do mesmo atributo) */
const at = o => { const s = o.s || 0, n = o.n ?? s, hot = o.hot ?? [n]; return `data-s="${s}" data-h="${[].concat(hot).join(' ')}" style="--bc:${o.col || col(n)}${o.style ? ';' + o.style : ''}"`; };
/* mapa de calor compacto (sem vãos), M[i][j] em 0..1; null = posição mascarada */
function hm(o){
  const R = o.M.length, C = o.M[0].length, cw = o.w / C, ch = o.h / R, g = o.gap ?? 0;
  let s = `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" style="fill-opacity:.06"/>`;
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++){
    const v = o.M[i][j], x = f1(o.x + j * cw), y = f1(o.y + i * ch), w = f1(Math.max(.4, cw - g + .15)), h = f1(Math.max(.4, ch - g + .15));
    if (v == null) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:#dfe6ec;fill-opacity:1"/>`;
    else if (v > .02) s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill-opacity:${(.08 + .92 * Math.min(1, v)).toFixed(2)};transition-delay:${(j * 9 + i * 5) % 700}ms"/>`;
  }
  return `<g class="gd ${o.c || ''}" ${at(o)}>${s}</g>`;
}
/* leque (faixa) dentro do diagrama */
function fanPath(lo, hi, b){
  const n = lo.length, X = i => b.x + (n === 1 ? 0 : i / (n - 1)) * b.w, Y = v => b.y + b.h - (Math.max(b.lo, Math.min(b.hi, v)) - b.lo) / ((b.hi - b.lo) || 1) * b.h;
  let d = ''; hi.forEach((v, i) => { d += (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v)); }); for (let i = n - 1; i >= 0; i--) d += 'L' + f1(X(i)) + ' ' + f1(Y(lo[i])); return d + 'Z';
}
const fan = (lo, hi, b, o) => `<path class="rc" d="${fanPath(lo, hi, b)}" ${at(Object.assign({hot:[]}, o, {style:`fill:var(--bc);fill-opacity:${o.op ?? .2};stroke:none`}))}/>`;
/* pontos (valores reais) dentro do diagrama */
const dotsD = (data, b, o) => { const n = data.length; return `<g class="nr" ${at(Object.assign({hot:[]}, o))}>${data.map((v, i) => `<circle cx="${f1(b.x + (n === 1 ? 0 : i / (n - 1)) * b.w)}" cy="${f1(b.y + b.h - (v - b.lo) / ((b.hi - b.lo) || 1) * b.h)}" r="${o.r || 1.6}" style="transition-delay:${i * 25}ms"/>`).join('')}</g>`; };

/* ===================================================================
   Transformer — bloco de atenção sobre a série horária
   =================================================================== */
LAB.add({
  id:'transformer', ord:10, tipo:'dl', fam:'trf', apps:['energia','demanda','operacoes'], topics:['attention','transformer_block','positional_encoding'],
  name:'Transformer — atenção sobre a série',
  title:'Um bloco Transformer completo: embedding e posição, QKᵀ/√d, softmax, duas cabeças, resíduo, LayerNorm e FFN',
  oque:'Cada hora vira um token (valor, tipo de dia e codificação posicional). A autoatenção compara consultas e chaves por produto escalar e devolve, para cada posição, uma média ponderada dos valores; resíduos, LayerNorm e uma FFN por posição completam o bloco.',
  quando:'Séries longas com dependências distantes (a mesma hora de ontem, da semana passada), muitas séries para treino global e covariáveis de calendário conhecidas no futuro.',
  limite:'Custo $O(L^2)$ na janela e muitos dados para aprender as projeções; em benchmarks univariados, modelos lineares simples costumam empatar. Compare sempre com o sazonal ingênuo.',
  exec:'hibrida',
  execNote:'A atenção roda de verdade: softmax(QKᵀ/√d) entre <b>24 consultas</b> do horizonte (valor mascarado; só posição e tipo de dia) e <b>168 chaves</b> horárias. As projeções são <b>fixas e declaradas</b>: a cabeça 1 lê as componentes diárias da posição (24, 12, 8 e 6 h) e o tipo de dia, a cabeça 2 a componente lenta (336 h); FFN com pesos sorteados (semente fixa). Só a <b>cabeça linear</b> é treinada (ridge), como correção do canal de valor do fluxo residual.',
  summary:'Os tokens somam valor, tipo de dia e posição; a cabeça 1 encontra a mesma hora em dias do mesmo tipo, a cabeça 2 o nível das últimas horas; resíduo, LayerNorm e FFN refinam cada consulta, e a cabeça linear emite as 24 horas de uma vez.',
  run(){
    const N = 600, H = 24, T = N - H, C = 168, y = LAB.cargaHoraria(N, 5);
    const mu = M.mean(y.slice(0, T)), sd = M.sd(y.slice(0, T)), x = y.map(v => (v - mu) / sd);
    const P = [24, 12, 8, 6, 336], D = 3 + 2 * P.length;
    const pe = t => P.flatMap(p => hcyc(t, p)), wk = t => (Math.floor(t / 24) % 7 >= 5 ? 1 : -1);
    /* projeções fixas: cabeça 1 = componentes diárias (A), lenta (B) e tipo de dia (E); cabeça 2 = lenta, nítida (CL) */
    const A = 4, B = 0.5, E = 3, CL = 100, dk1 = 11, dk2 = 2;
    const g1 = Math.sqrt(A * Math.sqrt(dk1)), g1b = Math.sqrt(B * Math.sqrt(dk1)), ge = Math.sqrt(E * Math.sqrt(dk1)), g2 = Math.sqrt(CL * Math.sqrt(dk2));
    const pq1 = z => [z[2] * ge, ...z.slice(3).map((v, i) => v * (i < 8 ? g1 : g1b))], pq2 = z => z.slice(11).map(v => v * g2);
    const r = M.rng(17), W1 = rmat(r, 24, D, .9 / Math.sqrt(D)), W2 = rmat(r, D, 24, .9 / Math.sqrt(24));
    const tokC = t => [x[t], 1, wk(t), ...pe(t)], tokF = t => [0, 0, wk(t), ...pe(t)];
    /* chaves (instantes observados) e consultas (instantes mascarados) projetadas uma vez por instante */
    const K1 = [], K2 = [], Q1 = [], Q2 = [];
    for (let t = 0; t < N; t++){ const zc = tokC(t), zf = tokF(t); K1.push(pq1(zc)); K2.push(pq2(zc)); Q1.push(pq1(zf)); Q2.push(pq2(zf)); }
    const s1 = 1 / Math.sqrt(dk1), s2 = 1 / Math.sqrt(dk2);
    const block = (t0, keep) => {
      const vals = x.slice(t0 - C, t0);
      return Array.from({length:H}, (_, h) => {
        const z = tokF(t0 + h), a = Q1[t0 + h], b = Q2[t0 + h], S1 = new Array(C), S2 = new Array(C);
        for (let j = 0; j < C; j++){ const k = K1[t0 - C + j]; let s = 0; for (let d = 0; d < dk1; d++) s += a[d] * k[d]; S1[j] = s * s1; const k2 = K2[t0 - C + j]; S2[j] = (b[0] * k2[0] + b[1] * k2[1]) * s2; }
        const al1 = softmax(S1), al2 = softmax(S2), o1 = M.dot(al1, vals), o2 = M.dot(al2, vals);
        const rr = z.map((v, i) => v + (i === 0 ? o1 : i === 1 ? o2 : 0)), hv = lnorm(rr);
        const f = mv(W2, mv(W1, hv).map(gelu)), u = lnorm(hv.map((v, i) => v + f[i]));
        return keep ? {u, o1, o2, hv, f, z, S1, al1, al2} : {u, o1};
      });
    };
    /* só a cabeça é treinada: ŷ = r⁽⁰⁾ + wᵀu + b, ridge sobre as origens do histórico (a cada 4 h) */
    const X = [], Yv = [];
    for (let t0 = C; t0 + H <= T; t0 += 4) block(t0).forEach((o, h) => { X.push([1, ...o.u]); Yv.push(x[t0 + h] - o.o1); });
    const beta = M.ols(X, Yv, 20, true);
    const F = block(T, true), fc = F.map(o => (o.o1 + M.dot(beta, [1, ...o.u])) * sd + mu);
    const test = y.slice(T), snaive = y.slice(T - 24, T), mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    const att1 = F.map(o => o.o1 * sd + mu), att2 = F.map(o => o.o2 * sd + mu);
    const S1 = F.map(o => o.S1), al1 = F.map(o => o.al1), al2 = F.map(o => o.al2), f0 = F[0];
    const lagW = [24, 48, 72, 96, 120, 144, 168].map(L => al1[0][C - L]);
    return {N, H, T, C, D, y, x, ctx:x.slice(T - C, T), fc, test, snaive, mae, maeN, F, f0, beta, mu, sd, A, B, E, CL, att1, att2,
      S1, al1, al2, lagW, same:M.sum(lagW), maeA:M.mae(att1, test), fN:Math.sqrt(M.sum(f0.f.map(v => v * v))), nRows:X.length, wkT:f0.z[2]};
  },
  steps:[
    {t:'Tokens', d:'valor, dia e posição', cap:'Cada hora da semana passada vira um vetor de 13 dimensões: valor padronizado, indicador de observado, tipo de dia (útil ou fim de semana) e codificação posicional (senos e cossenos de 24, 12, 8, 6 e 336 h; o período mais longo excede a janela, para que posições distantes não se confundam). As 24 horas do horizonte entram sem valor: só posição e tipo de dia, que são conhecidos.',
     live:R => `z_{T-1}=[\\,${tn(R.x[R.T - 1], 2)},\\;1,\\;${R.wkT > 0 ? '+1' : '-1'},\\;\\sin\\tfrac{2\\pi t}{24},\\;\\cos\\tfrac{2\\pi t}{24},\\dots]\\in\\mathbb R^{${R.D}},\\quad z_{T+h}=[\\,0,\\;0,\\;\\dots]`},
    {t:'Q, K e escores', d:'$QK^\\top/\\sqrt{d_k}$', cap:'As projeções geram consultas (das 24 horas futuras) e chaves (das 168 horas observadas). O produto escalar escalado por √d mede a afinidade de cada par: alto quando as horas do relógio coincidem e o tipo de dia é o mesmo, por isso o padrão se repete a cada 24 h.',
     live:R => { const s = R.S1[0]; return `S_{1,j}=\\tfrac{q_{T+1}\\cdot k_j}{\\sqrt{11}}\\in[${tn(Math.min(...s), 1)};\\;${tn(Math.max(...s), 1)}],\\quad d_k=11`; }},
    {t:'Softmax', d:'pesos que somam 1', cap:'O softmax por linha transforma afinidades em pesos positivos que somam 1. Diferenças pequenas de escore viram pesos muito diferentes: a cabeça 1 põe quase toda a massa na mesma hora de dias do mesmo tipo.',
     live:R => { const a = R.lagW; return `α^{(1)}_{T+1}:\\;\\ell{=}24\\!:${tn(a[0], 2)},\\;48\\!:${tn(a[1], 2)},\\;72\\!:${tn(a[2], 2)},\\;168\\!:${tn(a[6], 2)}\\quad\\textstyle\\sum_k α_{24k}=${tn(R.same, 2)}`; }},
    {t:'Multi-cabeça', d:'duas leituras em paralelo', cap:'Uma segunda cabeça, com outras projeções, olha para as horas mais recentes (o nível atual). Cada cabeça multiplica seus pesos pelos valores V; as saídas são concatenadas e projetadas por W_O de volta ao fluxo residual.',
     live:R => `o^{(1)}_{T+1}=α^{(1)}V=${tn(R.att1[0], 1)}\\;\\text{MW},\\quad o^{(2)}_{T+1}=α^{(2)}V=${tn(R.att2[0], 1)}\\;\\text{MW}\\;\\;(α^{(2)}\\text{ na última hora}=${tn(R.al2[0][R.C - 1], 2)})`},
    {t:'Resíduo, LN e FFN', d:'soma, normaliza, refina', cap:'A conexão residual soma a saída da atenção ao token; a LayerNorm reescala o vetor; a FFN (13 → 24 → 13, GELU) processa cada posição isoladamente, sem misturar horas; um segundo resíduo e outra LayerNorm fecham o bloco.',
     live:R => `r=z+\\text{MHA},\\;\\;h=\\text{LN}(r),\\;\\;\\|\\text{FFN}(h)\\|=${tn(R.fN, 2)},\\;\\;u=\\text{LN}(h+\\text{FFN}(h))\\in\\mathbb R^{${R.D}}`},
    {t:'Cabeça e previsão', d:'24 horas de uma vez', cap:`A cabeça lê o canal de valor do fluxo residual e soma uma correção linear de u. É a única parte treinada aqui: ridge sobre as saídas do bloco em todas as origens do histórico.`,
     live:R => `\\hat y_{T+1}=${tn(R.fc[0], 1)},\\;\\dots,\\;\\hat y_{T+24}=${tn(R.fc[23], 1)}\\quad\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs}\\;${tn(R.maeN, 2)}\\;\\text{(sazonal)}`}
  ],
  live:R => `\\text{MAE}_{\\text{Transformer}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{só atenção}}=${tn(R.maeA, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad${R.mae < R.maeN ? `(${tn(100 * (1 - R.mae / R.maeN), 0)}\\%\\text{ menor})` : '\\text{(a régua sazonal vence neste dia)}'}`,
  formula:[
    [[0, 'z_t=W_e\\,x_t+PE_t'], '\\;\\to\\;', [1, 'S=\\dfrac{QK^{\\top}}{\\sqrt{d_k}}+M'], '\\;\\to\\;', [2, 'α=\\operatorname{softmax}(S)'], '\\;\\to\\;', [3, '\\text{MHA}=[α^{(1)}V\\,\\|\\,α^{(2)}V]\\,W_O']],
    [[4, 'h=\\text{LN}(z+\\text{MHA}),\\;\\;u=\\text{LN}\\big(h+W_2\\,\\text{GELU}(W_1h)\\big)'], '\\quad', [5, '\\hat y_{T+h}=r^{(0)}_{T+h}+w^{\\top}u_{T+h}+b']]
  ],
  diagram(K, R){
    const C = R.C, peB = {x:14, y:104, w:84, h:36};
    const pes = [24, 12, 336].map(p => Array.from({length:C + 1}, (_, i) => Math.sin(2 * Math.PI * (R.T - C + i) / p)));
    const Smat = norm01(pool(R.S1, 2, 4), true), A1 = norm01(pool(R.al1, 1, 3)), A2 = norm01(pool(R.al2, 1, 3));
    const Qm = R.F.map(o => o.z.slice(2).map(v => (v + 1) / 2));
    const Km = pool(Array.from({length:11}, (_, d) => Array.from({length:C}, (_, j) => { const t = R.T - C + j; if (d === 0) return Math.floor(t / 24) % 7 >= 5 ? 1 : 0; const p = [24, 24, 12, 12, 8, 8, 6, 6, 168, 168][d - 1]; return (Math.sin(2 * Math.PI * t / p + (d % 2 ? 0 : Math.PI / 2)) + 1) / 2; })), 1, 3);
    const tail = R.y.slice(R.T - 48, R.T), lo = Math.min(...tail, ...R.fc, ...R.test) - 2, hi = Math.max(...tail, ...R.fc, ...R.test) + 2;
    const fb = {x:16, y:218, w:170, h:64, lo, hi}, cut = fb.x + fb.w * 48 / 71;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    const toks = Array.from({length:8}, (_, i) => i < 6
      ? K.rect(150, f1(49 + i * 9.5), 14, 7, {s:0, n:0, hot:[0], rx:2})
      : `<rect class="rc" x="150" y="${f1(49 + i * 9.5)}" width="14" height="7" rx="2" ${at({s:0, n:0, hot:[0], style:'stroke-dasharray:2 1.5;fill:#fff'})}/>`).join('');
    const ffnI = K.npos(572, 246, 5, 12), ffnH = K.npos(514, 246, 8, 8.4), ffnO = K.npos(456, 246, 5, 12);
    return `
      ${K.txt(56, 20, 'janela $x_t$ · 168 h', {c:'t1', s:0})}
      ${K.box({x:8, y:26, w:96, h:48, s:0, n:0})}
      ${K.spark({x:14, y:32, w:84, h:36, data:R.ctx, s:0, n:0, fill:true})}
      ${K.txt(56, 92, 'posição $PE_t$', {c:'t1', s:0})}
      ${K.box({x:8, y:98, w:96, h:48, s:0, n:0, badge:false})}
      ${pes.map((d, i) => K.curve(K.sv(d, {...peB, lo:-1.15, hi:1.15}), {s:0, n:0, c:'thin', hot:[0], style:i === 2 ? 'stroke-width:1.6' : i === 1 ? 'stroke-opacity:.55' : ''})).join('')}
      ${K.edge([[104, 50], [126, 50], [126, 75]], {s:0})}
      ${K.edge([[104, 122], [126, 122], [126, 97]], {s:0})}
      ${K.op({x:126, y:86, r:11, t:'+', s:0, n:0})}
      ${K.edge([[137, 86], [150, 86]], {s:0})}
      ${toks}
      ${K.txt(157, 138, '$z_t$', {c:'tmb', s:0, n:0, hot:[0]})}
      ${K.txt(157, 155, '168', {c:'tm', s:0})}
      ${K.txt(157, 166, '+ 24', {c:'tm', s:0})}
      ${K.plate({x:176, y:12, w:394, h:164, s:1})}
      ${K.edge([[164, 86], [182, 86]], {s:1})}
      ${K.box({x:182, y:30, w:38, h:120, s:1, n:1})}
      ${K.txt(201, 43, '$W_K$', {c:'tc', s:1, n:1, hot:[1]})}
      ${K.txt(201, 82, '$W_Q$', {c:'tc', s:1, n:1, hot:[1]})}
      ${K.txt(201, 132, '$W_V$', {c:'tc', s:3, n:3, hot:[3]})}
      ${K.edge([[220, 39], [256, 39]], {s:1})}
      ${K.edge([[220, 78], [234, 78]], {s:1})}
      ${K.box({x:256, y:28, w:80, h:22, s:1, n:1, badge:false})}
      ${hm({x:260, y:31, w:72, h:16, M:Km, s:1, n:1})}
      ${K.txt(340, 43, '$K^⊤$', {c:'tmb', a:'start', s:1, n:1, hot:[1]})}
      ${K.box({x:234, y:56, w:20, h:44, s:1, n:1, badge:false, rx:4})}
      ${hm({x:237, y:58, w:14, h:40, M:Qm, s:1, n:1})}
      ${K.txt(244, 114, '$Q$', {c:'tmb', s:1, n:1, hot:[1]})}
      <rect class="rc" x="261" y="61" width="80" height="44" rx="8" ${at({s:3, n:3, hot:[3], style:'fill:none;stroke-dasharray:3 2'})}/>
      ${K.box({x:256, y:56, w:80, h:44, s:1, n:1, badge:false})}
      ${hm({x:260, y:58, w:72, h:40, M:Smat, s:1, n:1})}
      ${K.txt(298, 118, '$S=QK^⊤/√d$', {c:'tmb', s:1, n:1, hot:[1]})}
      ${K.txt(296, 143, 'atenção multi-cabeça', {c:'th', s:1})}
      ${K.txt(296, 156, 'h = 2 · 24 × 168', {c:'tm', s:1})}
      ${K.edge([[336, 78], [349, 78]], {s:2})}
      ${K.op({x:360, y:78, r:11, t:'σ', s:2, n:2})}
      ${K.txt(360, 62, 'softmax', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[371, 78], [384, 78]], {s:2})}
      ${K.txt(398, 52, 'cabeça 1 · sazonal', {c:'t2', a:'start', s:2, n:2, hot:[2]})}
      ${K.box({x:384, y:56, w:80, h:44, s:2, n:2})}
      ${hm({x:388, y:58, w:72, h:40, M:A1, s:2, n:2})}
      ${K.edge([[360, 89], [360, 138], [384, 138]], {s:3})}
      ${K.txt(424, 112, 'cabeça 2 · local', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:384, y:116, w:80, h:44, s:3, n:3, badge:false})}
      ${hm({x:388, y:118, w:72, h:40, M:A2, s:3, n:3})}
      ${K.edge([[201, 30], [201, 20], [486, 20], [486, 68]], {s:3, lbl:'$V$', lp:[452, 16]})}
      ${K.edge([[201, 150], [201, 168], [486, 168], [486, 148]], {s:3, lbl:'$V$', lp:[452, 164]})}
      ${K.edge([[464, 78], [476, 78]], {s:3, flow:false})}
      ${K.edge([[464, 138], [476, 138]], {s:3, flow:false})}
      ${K.op({x:486, y:78, r:10, t:'×', s:3, n:3})}
      ${K.op({x:486, y:138, r:10, t:'×', s:3, n:3})}
      ${K.edge([[496, 78], [508, 78]], {s:3})}
      ${K.edge([[496, 138], [508, 138]], {s:3})}
      ${K.box({x:508, y:58, w:52, h:100, t:'concat', sub:['$W_O$'], s:3, n:3})}
      ${K.edge([[164, 52], [170, 52], [170, 6], [612, 6], [612, 97]], {s:4, dash:true})}
      ${K.txt(592, 18, 'resíduo', {c:'tm', a:'end', s:4, n:4, hot:[4]})}
      ${K.edge([[560, 108], [601, 108]], {s:4})}
      ${K.op({x:612, y:108, r:11, t:'+', s:4, n:4})}
      ${K.edge([[612, 119], [612, 132]], {s:4})}
      ${K.box({x:588, y:132, w:48, h:22, t:'LN', s:4, n:4, rx:5})}
      ${K.edge([[612, 154], [612, 250], [598, 250]], {s:4})}
      ${K.edge([[612, 186], [400, 186], [400, 235]], {s:4, dash:true})}
      ${K.txt(424, 182, 'resíduo', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.plate({x:432, y:198, w:166, h:94, label:'FFN · GELU · 13→24→13', s:4, c:'tint'})}
      ${K.links(ffnI, ffnH, {s:4, n:4})}${K.links(ffnH, ffnO, {s:4, n:4})}
      ${K.neurons(ffnI, {s:4, n:4, r:4})}${K.neurons(ffnH, {s:4, n:4, r:3.4})}${K.neurons(ffnO, {s:4, n:4, r:4})}
      ${K.edge([[432, 246], [411, 246]], {s:4})}
      ${K.op({x:400, y:246, r:11, t:'+', s:4, n:4})}
      ${K.edge([[389, 246], [378, 246]], {s:4})}
      ${K.box({x:330, y:235, w:48, h:22, t:'LN', s:4, n:4, badge:false, rx:5})}
      ${K.edge([[330, 246], [310, 246]], {s:5, lbl:'$u$', lp:[320, 240]})}
      ${K.box({x:214, y:224, w:96, h:44, t:'Linear · ridge', sub:'$r^{(0)}$ + $w^⊤u$', s:5, n:5})}
      ${K.edge([[214, 246], [194, 246]], {s:5})}
      ${K.txt(101, 212, 'previsão das 24 h', {c:'t2', s:5, n:5, hot:[5]})}
      ${K.box({x:8, y:200, w:186, h:90, s:5, n:5, badge:false})}
      ${K.spark({...tb, data:tail, s:5, n:0, hot:[]})}
      ${dotsD(R.test, hb, {s:5, n:0})}
      ${K.curve(K.sv(R.fc, hb), {s:5, n:5})}
      ${K.line(f1(cut), 216, f1(cut), 284, {s:5, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, C = R.C, x0 = T - C;
    const full = (A, pad) => A.map(r => [...r, ...Array(24).fill(pad)]);
    const smin = Math.min(...R.S1.flat()), cl = Array(96).fill('');
    return {
      W:520, H:300, x:[x0 - .5, T + 23.5], xlabel:'hora',
      xticks:[[x0, '−168 h'], [T - 120, '−120'], [T - 72, '−72'], [T - 24, '−24'], [T, '0'], [T + 23, '+24']],
      origin:{x:T - .5, label:'origem', s:5},
      panels:[
        {h:.56, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', w:1.5, label:'observado'},
          {type:'line', data:R.att2, x0:T, s:3, n:3, w:1.6, c:'only', label:'cabeça 2 (nível)'},
          {type:'line', data:R.att1, x0:T, s:4, n:2, w:1.5, dash:true, label:'só atenção', hot:[4]},
          {type:'line', data:R.snaive, x0:T, s:5, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:5, c:'obs', r:1.9, label:'real'},
          {type:'line', data:R.fc, x0:T, s:5, n:5, w:2.3, label:'Transformer', hot:[5]},
          {type:'scan', data:R.fc, x0:T, s:5, n:5}
        ]},
        {h:.44, y:[0, 1], noGrid:true, ylabel:'atenção: 24 consultas (linhas) × 192 posições', layers:[
          {type:'heat', M:pool(full(R.S1, smin), 2, 2), min:smin, colLbl:cl, s:1, n:1, c:'only', hot:[1]},
          {type:'heat', M:pool(full(R.al1, 0), 1, 2), min:0, colLbl:cl, s:2, n:2, c:'only', hot:[2]},
          {type:'heat', M:pool(full(R.al2, 0), 2, 2), min:0, colLbl:cl, s:3, n:3, c:'only', hot:[3]},
          {type:'heat', M:pool(full(R.al1, 0), 1, 2), min:0, colLbl:cl, s:4, n:2, hot:[]}
        ]}
      ],
      readouts:[
        {label:'$Σα_{24k}$', v:R.same, dec:2, s:2},
        {label:'MAE', v:R.mae, dec:2, s:5, n:5},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:5, n:0}
      ]
    };
  }
});

/* FFT radix-2 iterativa (in place); inv = true faz a inversa já dividida por n */
function fft(re, im, inv){
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++){ let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j){ let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1){
    const ang = 2 * Math.PI / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang), hl = len >> 1;
    for (let i = 0; i < n; i += len){ let cr = 1, ci = 0; for (let k = 0; k < hl; k++){ const a = i + k, b = a + hl, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  if (inv) for (let i = 0; i < n; i++){ re[i] /= n; im[i] /= n; }
}

/* ===================================================================
   Informer e Autoformer — atenção eficiente para janelas longas
   =================================================================== */
LAB.add({
  id:'informer', ord:20, tipo:'dl', fam:'trf', apps:['energia','operacoes'], topics:['efficient_attention'],
  name:'Informer e Autoformer — atenção eficiente',
  title:'ProbSparse escolhe as u consultas ativas; a auto-correlação por FFT escolhe os k atrasos dominantes: custo O(L log L)',
  oque:'Duas respostas ao custo $O(L^2)$ da atenção. O **Informer** mede a esparsidade de cada consulta e só calcula a atenção completa das $u=c\\ln L$ mais informativas. O **Autoformer** troca a atenção pela **auto-correlação** via FFT e agrega cópias da série deslocadas pelos atrasos dominantes.',
  quando:'Janelas longas (centenas a milhares de passos) com periodicidades fortes: carga horária, tráfego, sensores. A decomposição embutida ajuda quando há tendência.',
  limite:'Modelos lineares simples (DLinear) igualaram esses Transformers em vários benchmarks; PatchTST e iTransformer os superaram depois. Compare sempre com o sazonal ingênuo sob o mesmo protocolo.',
  exec:'hibrida',
  execNote:'Tudo o que aparece é calculado aqui: a medida M(q, K) com <b>U = 32 chaves sorteadas</b> por consulta, a seleção das <b>u = 32</b> consultas ativas, a atenção completa (só para conferir a escolha pela divergência KL) e a <b>auto-correlação por FFT</b> (radix-2, L = 512). As projeções W_Q, W_K, W_V são <b>fixas</b> (sorteadas); a previsão usa o mecanismo do Autoformer sem pesos treinados (Q = K = V = componente sazonal), com atrasos candidatos τ ≥ 24 h para que o Roll só use valores observados.',
  summary:'O ProbSparse mostra que poucas consultas concentram a informação da atenção; a auto-correlação por FFT encontra os períodos dominantes em O(L log L), e a soma das cópias deslocadas, ponderada por softmax, mais a tendência, produz a previsão.',
  run(){
    const L = 512, H = 24, T = 576, N = T + H, y = LAB.cargaHoraria(N, 11), w0 = T - L;
    const mu = M.mean(y.slice(w0, T)), sd = M.sd(y.slice(w0, T)), x = y.map(v => (v - mu) / sd);
    /* ---- Informer: tokens, projeções fixas, medida de esparsidade com U chaves amostradas ---- */
    const d = 8, r = M.rng(23), WQ = rmat(r, d, d, .4 / Math.sqrt(d)), WK = rmat(r, d, d, .4 / Math.sqrt(d)), WV = rmat(r, d, d, 1 / Math.sqrt(d));
    WQ[0][0] += 1; WK[0][0] += 1;   /* o canal de valor domina Q·K: picos e vales tendem a ser as consultas ativas */
    const Z = Array.from({length:L}, (_, i) => { const t = w0 + i; return [x[t], 3 * (x[t] - x[t - 1]), ...hcyc(t, 24), ...hcyc(t, 12), ...hcyc(t, 168)]; });
    const Q = Z.map(z => mv(WQ, z)), Kk = Z.map(z => mv(WK, z)), V = Z.map(z => mv(WV, z)), sc = 1 / Math.sqrt(d);
    const c = 5, U = Math.ceil(c * Math.log(L)), u = U, rs = M.rng(41);
    const Msp = Q.map(q => { let mx = -Infinity, sm = 0; for (let s = 0; s < U; s++){ const j = Math.floor(rs() * L), v = M.dot(q, Kk[j]) * sc; if (v > mx) mx = v; sm += v; } return mx - sm / L; });
    const order = Msp.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]), act = new Set(order.slice(0, u).map(o => o[1]));
    const meanV = Array.from({length:d}, (_, k) => M.mean(V.map(v => v[k])));
    const attRow = i => softmax(Kk.map(k => M.dot(Q[i], k) * sc));
    /* atenção completa só para comparar: divergência KL de cada consulta em relação à uniforme (a premissa do Informer) */
    const KL = [], actRows = {};
    for (let i = 0; i < L; i++){ const a = attRow(i); KL.push(M.sum(a.map(v => v > 0 ? v * Math.log(v * L) : 0))); if (act.has(i)) actRows[i] = a; }
    const klT = M.sum(KL), klAct = M.sum([...act].map(i => KL[i])) / klT, klOr = M.sum([...KL].sort((a, b) => b - a).slice(0, u)) / klT;
    const rr = M.rng(5), rset = new Set(); while (rset.size < u) rset.add(Math.floor(rr() * L)); const klRnd = M.sum([...rset].map(i => KL[i])) / klT;
    const pairsFull = L * L, pairsSparse = L * U + u * L, pairsFFT = Math.round(L * Math.log2(L));
    /* ---- Autoformer: decomposição (MA 25 com bordas repetidas), auto-correlação por FFT, top-k atrasos ---- */
    const xs = y.slice(w0, T), pad = [...Array(12).fill(xs[0]), ...xs, ...Array(12).fill(xs[L - 1])];
    const trend = xs.map((_, i) => M.mean(pad.slice(i, i + 25))), seas = xs.map((v, i) => v - trend[i]);
    const ms = M.mean(seas), re = seas.map(v => v - ms), im = Array(L).fill(0);
    fft(re, im, false); const pr = re.map((v, i) => v * v + im[i] * im[i]), pi = Array(L).fill(0); fft(pr, pi, true);
    const Rt = pr.map(v => v / pr[0]);
    const k = Math.floor(Math.log(L)), cand = []; for (let tau = H; tau <= L / 2; tau++) cand.push([Rt[tau], tau]);
    cand.sort((a, b) => b[0] - a[0]); const top = cand.slice(0, k), wts = softmax(top.map(t => t[0])), taus = top.map(t => t[1]);
    const trF = M.mean(trend.slice(L - 24)), sAt = t => seas[t - w0];
    const sHat = Array.from({length:H}, (_, h) => M.sum(taus.map((tau, i) => wts[i] * sAt(T + h - tau))));
    const fc = sHat.map(v => trF + v), test = y.slice(T), snaive = y.slice(T - 24, T), mae = M.mae(fc, test), maeN = M.mae(snaive, test);
    const rolls = taus.slice(0, 3).map(tau => Array.from({length:H}, (_, h) => trF + sAt(T + h - tau)));
    return {L, H, T, N, w0, y, x, U, u, c, Msp, act:[...act], actRows, KL, klAct, klOr, klRnd, pairsFull, pairsSparse, pairsFFT, trend, seas, Rt, k, taus, wts, trF, sHat, fc, test, snaive, mae, maeN, rolls,
      Mmax:order[0][0], Mmed:M.quantile(Msp, .5), tau1:taus[0], speed:pairsFull / pairsSparse};
  },
  steps:[
    {t:'Janela longa', d:'L = 512 h, custo $L^2$', cap:'Três semanas de carga horária: 512 tokens. A atenção completa compararia cada consulta com todas as chaves, 262 mil produtos escalares por camada; é esse custo quadrático que as duas variantes atacam.',
     live:R => `L=${R.L}\\;\\Rightarrow\\;L^2=${tn(R.pairsFull, 0)}\\;\\text{pares por camada e cabeça}`},
    {t:'ProbSparse', d:'top-$u$ consultas', cap:'Para cada consulta, U chaves sorteadas bastam para estimar a esparsidade M (máximo menos média dos escores). Só as u consultas mais "pontudas" recebem atenção completa; as preguiçosas recebem a média de V. Calculada a atenção completa para conferir, as escolhidas concentram quase a mesma divergência (KL em relação à uniforme) que as melhores possíveis.',
     live:R => `U=u=\\lceil ${R.c}\\ln ${R.L}\\rceil=${R.u}\\quad\\text{pares}=${tn(R.pairsSparse, 0)}\\;(${tn(R.speed, 1)}\\times),\\;\\;\\text{KL das top-}u=${tn(100 * R.klAct, 1)}\\%\\;(\\text{ótimo }${tn(100 * R.klOr, 1)}\\%,\\;\\text{aleatório }${tn(100 * R.klRnd, 1)}\\%)`},
    {t:'Decomposição', d:'tendência + sazonal', cap:'O Autoformer separa, dentro da rede, a tendência (média móvel de 25 h) da parte sazonal. A auto-correlação trabalha só sobre a parte sazonal, que oscila em torno de zero.',
     live:R => `X_t=\\text{AvgPool}_{25}(X),\\;\\;X_s=X-X_t:\\;\\;X_{t,T}=${tn(R.trend[R.L - 1], 1)},\\;X_{s,T}=${tn(R.seas[R.L - 1], 1)}\\;\\text{MW}`},
    {t:'Auto-correlação', d:'FFT escolhe os atrasos', cap:'Pelo teorema de Wiener-Khinchin, a auto-correlação em todos os atrasos sai de uma FFT, do produto pelo conjugado e de uma FFT inversa: O(L log L). Os k = ⌊ln L⌋ atrasos de maior correlação são os períodos dominantes.',
     live:R => `k=\\lfloor\\ln ${R.L}\\rfloor=${R.k}:\\;τ=${R.taus.join(',\\,')}\\quad R(τ_1)=${tn(R.Rt[R.taus[0]], 2)}`},
    {t:'Agregação', d:'Roll e soma ponderada', cap:'Cada atraso escolhido desloca a parte sazonal (Roll) para dentro do horizonte; os pesos são o softmax das correlações. Somar a tendência devolve a previsão no nível da série.',
     live:R => `\\hat y_{T+h}=X_t+\\textstyle\\sum_i w_i\\,X_s(T+h-τ_i),\\;\\;w=(${R.wts.slice(0, 3).map(v => tn(v, 2)).join(',\\,')},\\dots)\\quad\\text{MAE}=${tn(R.mae, 2)}`}
  ],
  live:R => `\\text{MAE}_{\\text{Autoformer}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad\\text{ProbSparse: }${tn(R.speed, 1)}\\times\\text{ menos pares, }${tn(100 * R.klAct, 0)}\\%\\text{ da KL}`,
  formula:[
    [[0, 'O(L^2)'], '\\;\\to\\;', [1, '\\bar M(q_i,K)=\\max_j\\tfrac{q_ik_j^{\\top}}{\\sqrt d}-\\tfrac1L\\textstyle\\sum_j\\tfrac{q_ik_j^{\\top}}{\\sqrt d},\\;\\;u=c\\ln L'], '\\qquad', [2, 'X_t=\\operatorname{AvgPool}_{25}(X),\\;X_s=X-X_t']],
    [[3, 'R(τ)=\\mathcal F^{-1}\\big(\\mathcal F(X_s)\\,\\overline{\\mathcal F(X_s)}\\big)(τ)'], '\\;\\to\\;', [4, '\\hat y=X_t+\\textstyle\\sum_{i=1}^{k}\\operatorname{softmax}(R(τ_i))\\,\\operatorname{Roll}(X_s,τ_i)']]
  ],
  diagram(K, R){
    const L = R.L, win = R.y.slice(R.w0, R.T);
    const Mg = Array.from({length:128}, (_, g) => Math.max(...R.Msp.slice(g * 4, g * 4 + 4)));
    const actS = new Set(R.act), Ma = Mg.map((v, g) => [0, 1, 2, 3].some(q => actS.has(g * 4 + q)) ? v : 0);
    const mlo = Math.min(...Mg) * .9;
    const rowsA = Array.from({length:32}, (_, g) => { const a = [...Array(16).keys()].map(q => g * 16 + q).find(i => R.actRows[i]); if (a === undefined) return Array(64).fill(.12); const pr = pool([R.actRows[a]], 1, 8)[0], m = Math.max(...pr); return pr.map(v => v / m); });
    const Rb = R.Rt.slice(1, 193), topS = new Set(R.taus), Rk = Rb.map((v, i) => topS.has(i + 1) ? v : 0);
    const tr = R.trend, se = R.seas;
    const tail = R.y.slice(R.T - 48, R.T), lo = Math.min(...tail, ...R.fc, ...R.test) - 2, hi = Math.max(...tail, ...R.fc, ...R.test) + 2;
    const fb = {x:566, y:190, w:100, h:72, lo, hi}, cut = fb.x + fb.w * 48 / 71;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    const cw = 92, bar = v => Math.max(1.5, cw * v / R.pairsFull);
    const lagX = tau => 380 + (tau - .5) / 192 * 128;
    const labTaus = []; R.taus.forEach(t => { if (labTaus.every(u => Math.abs(lagX(t) - lagX(u)) > 14)) labTaus.push(t); });
    return `
      ${K.txt(54, 24, 'janela $L$ = 512 h', {c:'t1', s:0})}
      ${K.box({x:8, y:30, w:92, h:60, s:0, n:0})}
      ${K.spark({x:13, y:36, w:82, h:48, data:win, s:0, n:0})}
      ${K.txt(54, 104, '$L^2$ = 262 144 pares', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.plate({x:112, y:8, w:564, h:132, label:'Informer · atenção ProbSparse', s:1})}
      ${K.edge([[100, 60], [124, 60]], {s:1})}
      ${K.box({x:124, y:36, w:66, h:48, t:'$Q$ · $K$', sub:`U = ${R.U} chaves`, s:1, n:1})}
      ${K.edge([[190, 60], [206, 60]], {s:1})}
      ${K.txt(281, 36, 'esparsidade $M(q_i, K)$', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:206, y:42, w:150, h:62, s:1, n:1, badge:false})}
      ${K.bars({x:211, y:48, w:140, h:50, data:Mg, lo:mlo, s:1, n:1, col:'#aebccb', hot:[], gap:.3})}
      ${K.bars({x:211, y:48, w:140, h:50, data:Ma.map(v => v || mlo), lo:mlo, s:1, n:1, hot:[1], gap:.3})}
      ${K.txt(281, 118, '512 consultas · em destaque as top-u', {c:'tm', s:1})}
      ${K.edge([[356, 73], [372, 73]], {s:1})}
      ${K.box({x:372, y:48, w:56, h:50, s:1, n:1, badge:false})}
      ${K.txt(400, 69, 'top-u', {c:'t1', s:1})}
      ${K.txt(400, 87, `u = ${R.u}`, {c:'tm', s:1})}
      ${K.edge([[428, 73], [444, 73]], {s:1})}
      ${K.txt(494, 26, 'atenção esparsa', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:444, y:32, w:100, h:84, s:1, n:1, badge:false})}
      ${hm({x:448, y:36, w:92, h:76, M:rowsA, s:1, n:1})}
      ${K.txt(494, 130, 'linhas claras: média de $V$', {c:'tm', s:1})}
      ${K.txt(614, 26, 'pares calculados', {c:'t2', s:1})}
      ${K.txt(568, 44, 'completa', {c:'tm', a:'start', s:0, n:0})}
      ${K.rect(568, 48, cw, 7, {s:0, n:0, c:'solid', hot:[0], rx:2})}
      ${K.txt(568, 70, `ProbSparse ÷${nf(R.speed, 1)}`, {c:'tm', a:'start', s:1, n:1, hot:[1]})}
      ${K.rect(568, 74, f1(bar(R.pairsSparse)), 7, {s:1, n:1, c:'solid', rx:2})}
      ${K.txt(568, 96, 'FFT ~ $L$ log $L$', {c:'tm', a:'start', s:3, n:3, hot:[3]})}
      ${K.rect(568, 100, f1(bar(R.pairsFFT)), 7, {s:3, n:3, c:'solid', rx:2})}
      ${K.plate({x:112, y:148, w:564, h:144, label:'Autoformer · auto-correlação por FFT', s:2})}
      ${K.edge([[100, 80], [106, 80], [106, 222], [126, 222]], {s:2})}
      ${K.box({x:126, y:172, w:86, h:104, s:2, n:2})}
      ${K.txt(169, 186, 'tendência', {c:'tm', s:2})}
      ${K.spark({x:132, y:190, w:74, h:22, data:tr, s:2, n:2})}
      ${K.txt(169, 226, 'sazonal $X_s$', {c:'tm', s:2})}
      ${K.spark({x:132, y:230, w:74, h:38, data:se, s:2, n:2})}
      ${K.edge([[212, 249], [226, 249], [226, 222], [234, 222]], {s:3})}
      ${K.box({x:234, y:202, w:46, h:40, t:'FFT', sub:'$F(X_s)$', s:3, n:3})}
      ${K.edge([[280, 222], [292, 222]], {s:3})}
      ${K.op({x:302, y:222, r:10, t:'×', s:3, n:3})}
      ${K.txt(302, 252, '$F · F^*$', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[312, 222], [322, 222]], {s:3})}
      ${K.box({x:322, y:202, w:46, h:40, t:'IFFT', s:3, n:3, badge:false})}
      ${K.edge([[368, 222], [376, 222]], {s:3})}
      ${K.txt(444, 182, 'auto-correlação $R(τ)$', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:376, y:188, w:136, h:88, s:3, n:3, badge:false})}
      ${K.line(380, 240, 508, 240, {s:3, c:'dsh'})}
      ${K.bars({x:380, y:196, w:128, h:66, data:Rb, lo:-.6, hi:1, signed:true, s:3, n:3, gap:.15})}
      ${K.bars({x:380, y:196, w:128, h:66, data:Rk.map(v => v || 0), lo:-.6, hi:1, s:3, n:4, hot:[3, 4], gap:0})}
      ${labTaus.map(t => K.txt(f1(lagX(t)), 272, String(t), {c:'tmb', s:3, n:4, hot:[3, 4]})).join('')}
      ${K.edge([[512, 232], [528, 232]], {s:4})}
      ${K.op({x:540, y:232, r:11, t:'Σ', s:4, n:4})}
      ${K.txt(538, 258, 'Roll', {c:'tm', s:4, n:4, hot:[4]})}
      ${K.edge([[551, 232], [560, 232]], {s:4, flow:false})}
      ${K.txt(616, 180, 'previsão 24 h', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:560, y:186, w:112, h:82, s:4, n:4})}
      ${K.spark({...tb, data:tail, s:4, n:0, hot:[]})}
      ${dotsD(R.test, hb, {s:4, n:0})}
      ${K.curve(K.sv(R.fc, hb), {s:4, n:4})}
      ${K.line(f1(cut), 188, f1(cut), 266, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 96, w0 = R.w0;
    const Mv = R.Msp.slice(x0 - w0), actS = new Set(R.act);
    return {
      W:520, H:300, x:[x0, T + 23], xlabel:'hora',
      xticks:[0, 24, 48, 72, 96, 119].map(v => [x0 + v, v === 96 ? 'origem' : (v < 96 ? '−' + (96 - v) + ' h' : '+24 h')]),
      origin:{x:T - .5, label:'origem', s:4},
      panels:[
        {h:.52, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'line', data:R.trend.slice(x0 - w0), x0, s:2, n:2, w:1.4, label:'tendência', hot:[2]},
          ...R.rolls.map((d, i) => ({type:'line', data:d, x0:T, s:3, n:3, w:1.1, c:'only', hot:[3], label:i ? null : 'cópias Roll(τ)'})),
          {type:'line', data:R.snaive, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal ingênuo'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2.1, label:'real'},
          {type:'line', data:R.fc, x0:T, s:4, n:4, w:2.4, label:'Autoformer', hot:[4]},
          {type:'scan', data:R.fc, x0:T, s:4, n:4}
        ]},
        {h:.26, ylabel:'sazonal $X_s$', zero:true, layers:[
          {type:'line', data:R.seas.slice(x0 - w0), x0, s:2, n:2, w:1.4},
          {type:'line', data:R.sHat, x0:T, s:4, n:4, w:2}
        ]},
        {h:.22, ylabel:'$M(q)$ · top-u', layers:[
          {type:'bars', data:Mv, x0, s:1, n:1, col:'#aebccb', wf:.7},
          {type:'bars', data:Mv.map((v, i) => actS.has(x0 - w0 + i) ? v : null), x0, s:1, n:1, wf:.7, hot:[1], label:'consultas ativas'}
        ]}
      ],
      readouts:[
        {label:'u', v:R.u, dec:0, s:1, n:1},
        {label:'$τ_1$', v:R.tau1, dec:0, s:3, n:3},
        {label:'MAE', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   iTransformer — cada variável é um token; atenção entre séries
   =================================================================== */
/* cinco séries horárias acopladas: residencial, comercial, carga líquida (comercial − solar), temperatura e solar */
function cincoSeries(N, seed){
  const r = M.rng(seed); let syn = 0, cl = 0, eA = 0, eB = 0, eC = 0; const V = [[], [], [], [], []];
  for (let t = 0; t < N; t++){
    const h = t % 24, wkd = Math.floor(t / 24) % 7 >= 5;
    syn = .97 * syn + .35 * M.randn(r); cl = .92 * cl + .3 * M.randn(r);
    const cloud = 1 / (1 + Math.exp(-(cl - .3) * 2)), temp = 23 + 5.5 * Math.sin(2 * Math.PI * (h - 9) / 24) + 2 * syn + .3 * M.randn(r);
    const sun = Math.max(0, Math.sin(Math.PI * (h - 6) / 12)), solar = 100 * sun * (1 - .75 * cloud) + (sun > 0 ? 1.5 * M.randn(r) : 0);
    eA = .6 * eA + 1.2 * M.randn(r); eB = .6 * eB + 1.4 * M.randn(r); eC = .6 * eC + 1.4 * M.randn(r);
    const cool = Math.max(0, temp - 25);
    const A = 60 + 14 * Math.exp(-(((h - 20) / 2.5) ** 2)) + 7 * Math.exp(-(((h - 8) / 2) ** 2)) - 8 * Math.exp(-(((h - 3) / 3) ** 2)) + 2.4 * cool + eA;
    const plat = 1 / (1 + Math.exp(-(h - 7.5) * 1.6)) / (1 + Math.exp((h - 18.5) * 1.6));
    const B = 50 + (wkd ? 6 : 30) * plat + 3 * cool + eB, C = B * .9 + 12 - .35 * solar + eC;
    V[0].push(A); V[1].push(B); V[2].push(C); V[3].push(temp); V[4].push(Math.max(0, solar));
  }
  return V;
}
const corr = (a, b) => { const ma = M.mean(a), mb = M.mean(b); let s = 0, sa = 0, sb = 0; a.forEach((v, i) => { s += (v - ma) * (b[i] - mb); sa += (v - ma) ** 2; sb += (b[i] - mb) ** 2; }); return s / Math.sqrt(sa * sb || 1); };

LAB.add({
  id:'itransformer', ord:40, tipo:'dl', fam:'trf', apps:['energia','operacoes','escala'], topics:['itransformer'],
  name:'iTransformer — variáveis como tokens',
  title:'Inverte o eixo: cada série inteira vira um token e a atenção mede relações entre variáveis',
  oque:'O **iTransformer** (Liu et al., 2024) não muda os blocos do Transformer, só o que é token. Em vez de um token por instante, cada **variável** vira um token: a janela de $L$ passos da série é embutida num vetor. A atenção passa a comparar variáveis (quem se parece com quem) e a FFN processa a dinâmica temporal de cada série.',
  quando:'Muitas séries acopladas medidas no mesmo relógio: subestações e clima, sensores de uma planta, SKUs de uma categoria. O número de tokens é o número de variáveis, então janelas longas custam pouco.',
  limite:'Atenção entre variáveis só ajuda se houver informação cruzada que a própria série não carrega; com poucas variáveis ou relações fracas, a versão sem atenção empata. Variáveis com escalas muito diferentes exigem normalização por série (RevIN).',
  exec:'hibrida',
  execNote:'Calculado de verdade: a <b>normalização por série</b>, a <b>atenção entre os 5 tokens</b> (softmax(HHᵀ/√D)), a correlação |ρ| que serve de conferência, a cabeça de projeção (ridge compartilhada entre as variáveis) e o erro em <b>7 dias de teste</b> (origens diárias) contra o sazonal ingênuo. O embedding é <b>fixo e declarado</b> (4 harmônicos diários + as últimas 24 h, D = 32) no lugar do MLP aprendido; FFN com pesos sorteados (semente fixa). A cabeça prevê a correção sobre o dia anterior. A ablação refaz tudo com A = I (sem atenção).',
  summary:'A matriz de atenção entre variáveis acompanha a correlação observada (comercial, líquida e solar formam um bloco); com o embedding fixo, a atenção muda pouco o erro, e a ablação mostra isso com números.',
  run(){
    const N = 960, H = 24, L = 96, D = 32, nv = 5, Vs = cincoSeries(N, 5), T0 = N - 168, T = N - H, lam = 10;
    const embed = (w, t0) => { const m = M.mean(w), s = M.sd(w) || 1, z = w.map(v => (v - m) / s), e = [];
      for (let k = 1; k <= 4; k++){ let a = 0, b = 0; z.forEach((v, i) => { const ph = 2 * Math.PI * k * (t0 + i) / 24; a += v * Math.cos(ph); b += v * Math.sin(ph); }); e.push(2 * a / L, 2 * b / L); }
      e.push(...z.slice(L - 24));
      return {e, m, s, z}; };
    const r = M.rng(9), W1 = rmat(r, 32, D, .8 / Math.sqrt(D)), W2 = rmat(r, D, 32, .8 / Math.sqrt(32));
    const fwd = (t0, noAtt) => { const E = Vs.map(v => embed(v.slice(t0 - L, t0), t0 - L)), Hh = E.map(x => x.e);
      const A = Hh.map((q, n) => noAtt ? Hh.map((_, m) => +(m === n)) : softmax(Hh.map(k => M.dot(q, k) / Math.sqrt(D))));
      return E.map((x, n) => { const o = x.e.map((_, d) => { let s = 0; for (let m = 0; m < nv; m++) s += A[n][m] * Hh[m][d]; return s; });
        const hv = lnorm(x.e.map((v, d) => v + o[d])), f = mv(W2, mv(W1, hv).map(gelu)), u = lnorm(hv.map((v, d) => v + f[d]));
        return {u, hv, m:x.m, s:x.s, z:x.z, e:x.e, A:A[n]}; }); };
    const fit = noAtt => { const X = [], Y = [];
      for (let t0 = L; t0 + H <= T0; t0 += 6) fwd(t0, noAtt).forEach((o, n) => { X.push([1, ...o.u]); Y.push(Vs[n].slice(t0, t0 + H).map((v, h) => (v - Vs[n][t0 - 24 + h]) / o.s)); });
      const B = ridgeMulti(X, Y, lam), err = Array(nv).fill(0), nai = Array(nv).fill(0); let last = null;
      for (let t = T0; t + H <= N; t += 24){ const F = fwd(t, noAtt);
        const fc = F.map((o, n) => B.map((b, h) => M.dot(b, [1, ...o.u]) * o.s + Vs[n][t - 24 + h]));
        fc.forEach((f, n) => { const test = Vs[n].slice(t, t + H); err[n] += M.mae(test, f); nai[n] += M.mae(test, Vs[n].slice(t - 24, t)); });
        if (t === T) last = {F, fc}; }
      return {rel:err.map((v, n) => v / nai[n]), last, rows:X.length}; };
    const com = fit(false), sem = fit(true), F = com.last.F;
    const Am = F.map(o => o.A), Z = Vs.map(v => v.slice(T - L, T)), rho = Z.map(a => Z.map(b => Math.abs(corr(a, b))));
    const off = [], offR = []; for (let i = 0; i < nv; i++) for (let j = 0; j < nv; j++) if (i !== j){ off.push(Am[i][j]); offR.push(rho[i][j]); }
    const zs = (n, v) => (v - F[n].m) / F[n].s;
    const nm = ['residencial', 'comercial', 'líquida', 'temperatura', 'solar'], ab = ['Res', 'Com', 'Líq', 'Tmp', 'Sol'];
    return {N, H, L, D, nv, T, T0, Vs, F, Am, rho, rAC:corr(off, offR), nm, ab, relC:M.mean(com.rel), relS:M.mean(sem.rel), relCn:com.rel, relSn:sem.rel,
      fcC:com.last.fc, fcS:sem.last.fc, zs, rows:com.rows, aCS:Am[2][4], aCB:Am[2][1], self:M.mean(Am.map((a, i) => a[i])), hN:Math.sqrt(M.sum(F[2].e.map(v => v * v)))};
  },
  steps:[
    {t:'Inversão', d:'uma série, um token', cap:'No Transformer clássico cada instante é um token que mistura as cinco variáveis medidas naquele instante. Aqui o eixo é invertido: cada variável, com sua janela inteira de 96 horas normalizada (RevIN: média e desvio da própria janela), vira um único token. São 5 tokens, não 96.',
     live:R => `X\\in\\mathbb R^{${R.L}\\times ${R.nv}}\\;\\to\\;X^{\\top}:\\;${R.nv}\\text{ tokens de }${R.L}\\text{ passos;}\\;\\;\\text{líquida: }\\mu=${tn(R.F[2].m, 1)},\\;\\sigma=${tn(R.F[2].s, 1)}`},
    {t:'Embedding', d:'janela → vetor $h_n$', cap:'Cada janela vira um vetor de 32 dimensões. No artigo é um MLP aprendido; aqui o embedding é fixo e legível: amplitude e fase dos 4 primeiros harmônicos diários mais as últimas 24 horas normalizadas. A correlação |ρ| entre as janelas (no gráfico) mostra quais variáveis se parecem.',
     live:R => `h_{\\text{líq}}=[a_1,b_1,\\dots,a_4,b_4,z_{T-24},\\dots,z_{T-1}]\\in\\mathbb R^{${R.D}},\\;\\;\\|h_{\\text{líq}}\\|=${tn(R.hN, 2)}`},
    {t:'Atenção entre variáveis', d:'$\\mathrm{softmax}(HH^\\top/\\sqrt D)$', cap:'A autoatenção compara os 5 tokens dois a dois. Cada variável recebe uma média ponderada das outras: a carga líquida olha para a comercial (da qual deriva) e para a solar (que a reduz de dia). No gráfico, a matriz 5 × 5 de atenção (linhas: quem consulta) aparece no lugar da correlação |ρ| da janela, que ela acompanha.',
     live:R => `α_{\\text{líq}\\to\\text{com}}=${tn(R.aCB, 2)},\\;\\;α_{\\text{líq}\\to\\text{sol}}=${tn(R.aCS, 2)},\\;\\;\\overline{α_{nn}}=${tn(R.self, 2)}\\quad\\operatorname{corr}(α,|ρ|)=${tn(R.rAC, 2)}`},
    {t:'FFN e projeção', d:'24 h por variável', cap:'Resíduo e LayerNorm, depois a FFN (32 → 32 → 32, GELU) aplicada a cada token separadamente: é ela que carrega a dinâmica temporal. Uma projeção linear compartilhada, treinada por ridge em todas as origens e variáveis, emite as 24 horas de cada série (como correção sobre o dia anterior). No gráfico, as cinco séries normalizadas aparecem empilhadas.',
     live:R => `\\hat x_n=x_{n,T-24:T}+σ_n\\,W_p\\,u_n\\quad\\text{ridge: }${R.rows}\\text{ linhas},\\;\\lambda=10;\\;\\;\\text{erro relativo (7 dias)}=${tn(R.relC, 3)}`},
    {t:'Ablação', d:'$A=I$: sem atenção', cap:'Para saber o que a atenção acrescenta, a rede é refeita com A = I (cada token só olha para si) e a cabeça é retreinada. Com este embedding fixo a diferença é pequena: a informação cruzada útil já está quase toda no próprio passado de cada série. É o teste honesto que todo artigo deveria mostrar.',
     live:R => `\\frac{\\text{MAE}}{\\text{MAE}_{\\text{sazonal}}}\\Big|_{7\\,\\text{dias}}:\\;\\text{com atenção }${tn(R.relC, 3)},\\;\\;A=I\\;${tn(R.relS, 3)},\\;\\;\\text{sazonal }1`}
  ],
  live:R => `\\text{erro relativo ao sazonal (7 dias, 5 séries)}:\\;\\text{iTransformer }${tn(R.relC, 3)},\\;\\text{sem atenção }${tn(R.relS, 3)}\\quad\\operatorname{corr}(α,|ρ|)=${tn(R.rAC, 2)}`,
  formula:[
    [[0, 'X\\in\\mathbb R^{L\\times N}\\;\\to\\;X^{\\top}'], '\\;\\to\\;', [1, 'h_n=\\operatorname{Embed}(X_{:,n})\\in\\mathbb R^{D}'], '\\;\\to\\;', [2, 'A=\\operatorname{softmax}\\!\\big(HH^{\\top}/\\sqrt D\\big)']],
    [[3, 'u_n=\\text{LN}\\big(h_n+\\text{FFN}(h_n)\\big),\\;\\;\\hat x_n=W_p\\,u_n'], '\\qquad', [4, '\\text{ablação: }A=I']]
  ],
  diagram(K, R){
    const yc = [58, 110, 162, 214, 266], hb = 40;
    const Em = R.F.map(o => o.e.map(v => Math.min(1, Math.abs(v) / 1.6)));
    const Amax = Math.max(...R.Am.flat()), Aq = R.Am.map(r => r.map(v => v / Amax));
    const lanes = yc.map((y, n) => {
      const z = R.F[n].z, tail = z.slice(R.L - 48), fC = R.fcC[n].map(v => R.zs(n, v)), tst = R.Vs[n].slice(R.T, R.T + 24).map(v => R.zs(n, v));
      const lo = Math.min(...tail, ...fC, ...tst) - .2, hi = Math.max(...tail, ...fC, ...tst) + .2, fbx = {x:600, y:y - 15, w:68, h:30, lo, hi}, cut = 600 + 68 * 48 / 71;
      return `${K.box({x:8, y:y - hb / 2, w:96, h:hb, s:0, n:0, badge:n === 0})}
        ${K.spark({x:13, y:y - 14, w:62, h:28, data:z, s:0, n:0})}
        ${K.txt(92, y + 3, R.ab[n], {c:'tmb', s:0, n:0, hot:[0]})}
        ${K.edge([[104, y], [116, y]], {s:1})}
        ${K.edge([[186, y], [198, y]], {s:1})}
        ${K.rect(198, y - 7, 80, 14, {s:1, n:1, hot:[1], rx:2, style:'fill:none'})}
        ${hm({x:198, y:y - 7, w:80, h:14, M:[Em[n]], s:1, n:1})}
        ${K.edge([[278, y], [310, y]], {s:2})}
        ${K.edge([[440, y], [468, y]], {s:3})}
        ${K.edge([[524, y], [536, y]], {s:3})}
        ${K.edge([[584, y], [596, y]], {s:3})}
        ${K.box({x:596, y:y - 19, w:76, h:38, s:3, n:3, badge:n === 0})}
        ${K.spark({x:fbx.x, y:fbx.y, w:cut - 600, h:30, lo, hi, data:tail, s:3, n:0, hot:[]})}
        ${dotsD(tst, {x:cut, y:fbx.y, w:668 - cut, h:30, lo, hi}, {s:3, n:0, r:1.1})}
        ${K.curve(K.sv(fC, {x:cut, y:fbx.y, w:668 - cut, h:30, lo, hi}), {s:3, n:3})}`; }).join('');
    return `
      ${K.txt(56, 28, 'séries · $L$ = 96 h', {c:'t1', s:0})}
      ${lanes}
      ${K.box({x:116, y:38, w:70, h:248, s:1, n:1})}
      ${K.txt(151, 156, 'Embed', {c:'t1', s:1})}
      ${K.txt(151, 172, 'janela → $h_n$', {c:'tm', s:1})}
      ${K.txt(238, 28, '$h_n$ · $D$ = 32', {c:'t1', s:1, n:1, hot:[1]})}
      ${K.plate({x:296, y:24, w:158, h:268, s:2})}
      ${K.txt(375, 37, 'atenção entre variáveis', {c:'t2', s:2, n:2, hot:[2]})}
      ${hm({x:313, y:yc[0] - 16, w:125, h:yc[4] - yc[0] + 32, M:Aq, s:2, n:2, gap:3})}
      ${K.edge([[290, 40], [290, 8], [462, 8], [462, 40]], {s:4, dash:true, lbl:'ablação: $A = I$', lp:[376, 20]})}
      ${K.box({x:468, y:38, w:56, h:248, s:3, n:3})}
      ${K.txt(496, 148, 'FFN', {c:'t1', s:3})}
      ${K.txt(496, 164, '+ LN', {c:'tm', s:3})}
      ${K.txt(496, 178, 'por token', {c:'tm', s:3})}
      ${K.box({x:536, y:38, w:48, h:248, s:3, n:3, badge:false})}
      ${K.txt(560, 156, '$W_p$', {c:'t1', s:3})}
      ${K.txt(560, 172, 'ridge', {c:'tm', s:3})}
      ${K.txt(634, 28, 'próximas 24 h', {c:'t1', s:3, n:3, hot:[3]})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 72, off = n => (4 - n) * 4;
    const ser = n => R.Vs[n].slice(x0, T).map(v => R.zs(n, v) + off(n));
    const fz = (A, n) => A[n].map(v => R.zs(n, v) + off(n));
    return {
      W:520, H:300, x:[x0, T + 23], xlabel:'hora',
      xticks:[[x0, '−72 h'], [T - 48, '−48'], [T - 24, '−24'], [T, 'origem'], [T + 23, '+24']],
      panels:[
        {h:.42, y:[0, 1], noGrid:true, layers:[
          {type:'heat', M:R.rho, min:0, max:1, rowLbl:R.ab, colLbl:R.ab, s:1, n:1, c:'only', hot:[1]},
          {type:'heat', M:R.Am, min:0, rowLbl:R.ab, colLbl:R.ab, s:2, n:2, hot:[2]}
        ]},
        {h:.58, noGrid:true, layers:[
          ...[0, 1, 2, 3, 4].map(n => ({type:'line', data:ser(n), x0, s:0, n:0, c:'obs', w:1.3, label:n ? null : 'observado'})),
          ...[0, 1, 2, 3, 4].map(n => ({type:'text', x:x0 + 1, y:off(n) + 1.9, text:R.ab[n], a:'start', s:0})),
          {type:'vline', x:T - .5, s:3, c:'dsh'},
          ...[0, 1, 2, 3, 4].map(n => ({type:'dots', data:R.Vs[n].slice(T, T + 24).map(v => R.zs(n, v) + off(n)), x0:T, s:3, c:'obs', r:1.5, label:n ? null : 'real'})),
          ...[0, 1, 2, 3, 4].map(n => ({type:'line', data:fz(R.fcS, n), x0:T, s:4, n:4, w:1.4, dash:true, label:n ? null : 'A = I'})),
          ...[0, 1, 2, 3, 4].map(n => ({type:'line', data:fz(R.fcC, n), x0:T, s:3, n:3, w:2, label:n ? null : 'iTransformer', hot:[3]}))
        ]}
      ],
      readouts:[
        {label:'corr(α, |ρ|)', v:R.rAC, dec:2, s:2, n:2},
        {label:'erro rel. · atenção', v:R.relC, dec:3, s:3, n:3},
        {label:'erro rel. · A = I', v:R.relS, dec:3, s:4, n:4}
      ]
    };
  }
});

/* ===================================================================
   TFT — Temporal Fusion Transformer (varejo diário, 3 lojas)
   =================================================================== */
/* vendas diárias de uma loja: nível pelo porte, padrão semanal, promoções (efeito cresce com o porte), feriados, temperatura */
function varejo(N, seed, pz){
  const r = M.rng(seed), lvl = [120, 260, 520][pz + 1], lift = [.15, .3, .45][pz + 1], dow = [.85, .9, .95, 1, 1.15, 1.35, .8];
  const y = [], promo = [], hol = [], temp = []; let left = 0, e = 0, tq = 0;
  for (let t = 0; t < N; t++){
    if (left > 0) left--; else if (r() < .07) left = 3 + Math.floor(r() * 3);
    const p = left > 0 ? 1 : 0, h = t % 47 === 20 ? 1 : 0;
    tq = .7 * tq + 1.2 * M.randn(r); const tc = 22 + 6 * Math.sin(2 * Math.PI * (t - 60) / 365) + tq;
    e = .4 * e + .06 * M.randn(r);
    y.push(lvl * (1 + .0003 * t) * dow[t % 7] * (1 + lift * p) * (h ? .55 : 1) * (1 + .012 * (tc - 22)) * Math.exp(e));
    promo.push(p); hol.push(h); temp.push(tc);
  }
  return {y, promo, hol, temp, pz};
}
/* regressão quantílica por IRLS (pesos assimétricos 1/|r|) */
function quantReg(X, y, tau, it = 25){
  const p = X[0].length; let b = M.ols(X, y, 1e-6, false);
  for (let k = 0; k < it; k++){
    const A = Array.from({length:p}, () => Array(p).fill(0)), c = Array(p).fill(0);
    X.forEach((x, i) => { const r = y[i] - M.dot(b, x), w = (r >= 0 ? tau : 1 - tau) / Math.max(Math.abs(r), 1e-3);
      for (let a = 0; a < p; a++){ const xa = w * x[a]; c[a] += xa * y[i]; for (let d = 0; d < p; d++) A[a][d] += xa * x[d]; } });
    for (let a = 0; a < p; a++) A[a][a] += 1e-6;
    b = M.solve(A, c);
  }
  return b;
}

LAB.add({
  id:'tft', ord:50, tipo:'dl', fam:'trf', apps:['demanda','energia'], topics:['tft'],
  name:'TFT — Temporal Fusion Transformer',
  title:'Entradas estáticas, passadas e futuras; seleção de variáveis; LSTM local; atenção interpretável; quantis',
  oque:'O **TFT** (Lim et al., 2021) organiza a previsão multi-horizonte por tipo de entrada: **estáticas** (o porte da loja), **observadas no passado** (vendas, temperatura) e **conhecidas no futuro** (calendário, promoções, feriados). Redes de seleção de variáveis (VSN, *variable selection network*) pesam cada entrada por softmax, uma LSTM processa a vizinhança local, a atenção multi-cabeça interpretável olha para o passado distante e a saída são **quantis**.',
  quando:'Demanda com muitas covariáveis de tipos diferentes, várias séries relacionadas (lojas, SKUs, regiões) e necessidade de explicar a previsão para o negócio: pesos das variáveis e padrões de atenção são legíveis.',
  limite:'Muitos hiperparâmetros e dados para treinar; com poucas séries, um modelo de árvores com as mesmas covariáveis costuma empatar. As importâncias da VSN são de associação, não de causalidade.',
  exec:'hibrida',
  execNote:'Calculado aqui: a <b>atenção interpretável</b> (duas cabeças com V compartilhado, pesos médios), a <b>LSTM</b> sobre os 56 dias de contexto, a <b>regressão quantílica</b> P10/P50/P90 por IRLS em 3 lojas, a cobertura e o erro nos 14 dias de teste. Fixos e declarados: os pesos da LSTM (sorteados), as projeções das cabeças (uma compara o dia da semana, a outra o estado de promoção). Os pesos da VSN são um <b>proxy</b>: contribuição de cada variável no modelo P50 (desvio-padrão de x·β), normalizada para somar 1.',
  summary:'O histórico (atenção e LSTM) leva a maior parte do peso, seguido de feriado e promoção; a temperatura passada fica perto de zero. A atenção encontra os mesmos dias da semana e os dias com o mesmo estado de promoção, e o leque P10–P90 cobre os dias de teste nas três lojas.',
  run(){
    const N = 420, H = 14, C = 56, T = N - H, lojas = [-1, 0, 1].map((pz, i) => varejo(N, [61, 68, 65][i], pz)), nm = ['P', 'M', 'G'];
    const r = M.rng(13), nh = 4, Wl = Array.from({length:4}, () => rmat(r, nh, 3 + nh, .6));
    const lstm = (S, t0) => { let h = Array(nh).fill(0), c = Array(nh).fill(0); const hs = [];
      const m = M.mean(S.y.slice(t0 - 28, t0)), tm = M.mean(S.temp.slice(t0 - C, t0));
      for (let s = t0 - C; s < t0; s++){ const x = [S.y[s] / m - 1, S.promo[s], (S.temp[s] - tm) / 3, ...h];
        const g = Wl.map(W => mv(W, x)), i = g[0].map(M.sigmoid), f = g[1].map(v => M.sigmoid(v + 1)), o = g[2].map(M.sigmoid), u = g[3].map(Math.tanh);
        c = c.map((cv, k) => f[k] * cv + i[k] * u[k]); h = c.map((cv, k) => o[k] * Math.tanh(cv)); hs.push(h[0]); }
      return {h, hs}; };
    /* atenção interpretável: cabeça 1 = mesmo dia da semana, cabeça 2 = mesmo estado de promoção; feriados mascarados; V compartilhado */
    const attend = (S, t0, t, m) => { const s1 = [], s2 = [], v = [];
      for (let s = t0 - C; s < t0; s++){ const mk = S.hol[s] ? -6 : 0; s1.push(3 * Math.cos(2 * Math.PI * (t - s) / 7) + .01 * (s - t0) + mk); s2.push(2.5 * (S.promo[s] === S.promo[t] ? 1 : 0) + .02 * (s - t0) + mk); v.push(S.y[s] / m); }
      const a1 = softmax(s1), a2 = softmax(s2), a = a1.map((x, j) => (x + a2[j]) / 2);
      return {a, a1, a2, o:M.dot(a, v)}; };
    const feats = (S, t0) => { const m = M.mean(S.y.slice(t0 - 28, t0)), L = lstm(S, t0), tz = (M.mean(S.temp.slice(t0 - 7, t0)) - 22) / 6;
      return Array.from({length:H}, (_, h) => { const t = t0 + h, A = attend(S, t0, t, m);
        return {x:[1, A.o, L.h[0], L.h[1], S.promo[t], S.promo[t] * S.pz, S.hol[t], tz], m, A, L, t}; }); };
    const X = [], Y = [];
    lojas.forEach(S => { for (let t0 = C; t0 + H <= T; t0 += 7) feats(S, t0).forEach(f => { X.push(f.x); Y.push(S.y[f.t] / f.m); }); });
    const taus = [.1, .5, .9], B = taus.map(q => quantReg(X, Y, q));
    /* VSN (proxy): contribuição de cada variável no modelo P50 */
    const grp = [['histórico', [1, 2, 3]], ['promoção', [4, 5]], ['feriado', [6]], ['temperatura', [7]]];
    const imp = grp.map(([, ix]) => M.sd(X.map(x => M.sum(ix.map(j => x[j] * B[1][j]))))), vsn = imp.map(v => v / M.sum(imp));
    /* teste: 14 dias finais nas 3 lojas */
    let cov = 0, nT = 0; const out = lojas.map(S => { const F = feats(S, T), q = taus.map((_, k) => F.map(f => M.dot(B[k], f.x) * f.m)), test = S.y.slice(T);
      test.forEach((v, h) => { cov += v >= q[0][h] && v <= q[2][h] ? 1 : 0; nT++; });
      return {F, q, test, naive:test.map((_, h) => S.y[T + h - 7 * Math.ceil((h + 1) / 7)])}; });
    const G = lojas[2], g = out[2], f0 = g.F[0];
    const mae = M.mean(out.map(o => M.mae(o.test, o.q[1]) / M.mean(o.test))), maeN = M.mean(out.map(o => M.mae(o.test, o.naive) / M.mean(o.test)));
    const attM = g.F.map(f => f.A.a), lagA = [7, 14, 21, 28].map(L => f0.A.a[C - L]);
    return {N, H, C, T, lojas, G, g, q:g.q, test:g.test, naive:g.naive, vsn, grp:grp.map(x => x[0]), B, taus, cov:cov / nT, nT, mae, maeN, attM, f0, lagA, rows:X.length,
      hs:f0.L.hs, hT:f0.L.h, maeG:M.mae(g.test, g.q[1]), maeGN:M.mae(g.test, g.naive), bPromo:B[1][4], bPorte:B[1][5], wk:M.sum(lagA)};
  },
  steps:[
    {t:'Três tipos de entrada', d:'estática, passada, futura', cap:'Cada loja tem uma entrada estática (o porte), entradas observadas só no passado (vendas e temperatura) e entradas conhecidas no futuro (dia da semana, promoções planejadas, feriados). O TFT trata cada grupo de forma diferente: o futuro conhecido entra no decodificador, o passado só no codificador.',
     live:R => `s=\\text{porte }G,\\;\\;x^{\\text{pass}}_{t-56:t}=(\\text{vendas},\\text{temp.}),\\;\\;x^{\\text{fut}}_{t+1:t+14}=(\\text{dia},\\text{promo},\\text{feriado})\\quad ${R.lojas.length}\\text{ lojas, }${R.rows}\\text{ linhas de treino}`},
    {t:'Seleção de variáveis', d:'pesos por softmax', cap:'A VSN transforma cada variável num vetor e calcula pesos por softmax a partir de todas elas (e do contexto estático): a rede aprende quais entradas usar. Aqui os pesos são um proxy calculado: a contribuição de cada variável na previsão mediana, normalizada para somar 1.',
     live:R => `v=\\operatorname{softmax}(\\cdot):\\;${R.grp.map((g, i) => `\\text{${g}}\\;${tn(R.vsn[i], 2)}`).join(',\\;')}`},
    {t:'LSTM local', d:'vizinhança e contexto estático', cap:'Uma LSTM codificadora percorre os 56 dias de contexto e uma decodificadora segue pelo horizonte, captando padrões locais (o efeito de uma promoção que acabou de começar). O contexto estático inicializa os estados e enriquece a saída: aqui, o efeito da promoção cresce com o porte da loja.',
     live:R => `h_T=[${R.hT.map(v => tn(v, 2)).join(',\\,')}]\\;\\;(\\text{pesos fixos}),\\quad \\beta_{\\text{promo}}=${tn(R.bPromo, 3)},\\;\\beta_{\\text{promo}\\times\\text{porte}}=${tn(R.bPorte, 3)}`},
    {t:'Atenção interpretável', d:'cabeças com $V$ compartilhado', cap:'Cada cabeça tem suas próprias consultas e chaves, mas todas usam o mesmo V; por isso a média dos pesos é interpretável como uma única distribuição sobre o passado. Uma cabeça procura o mesmo dia da semana, a outra dias com o mesmo estado de promoção; feriados ficam mascarados.',
     live:R => `\\tilde α_{T+1}=\\tfrac12\\big(α^{(1)}+α^{(2)}\\big):\\;\\ell{=}7\\!:${tn(R.lagA[0], 3)},\\;14\\!:${tn(R.lagA[1], 3)},\\;21\\!:${tn(R.lagA[2], 3)},\\;28\\!:${tn(R.lagA[3], 3)}`},
    {t:'Saída em quantis', d:'P10 · P50 · P90', cap:'A cabeça final emite vários quantis de uma vez, treinados pela perda pinball. Aqui a regressão quantílica é resolvida de verdade (IRLS) sobre as saídas da atenção, da LSTM e das entradas futuras, nas três lojas. O leque P10–P90 deveria cobrir cerca de 80% dos dias de teste.',
     live:R => `\\text{cobertura P10–P90}=${tn(100 * R.cov, 0)}\\%\\;(${R.nT}\\text{ dias}),\\;\\;\\text{MAE/média: P50 }${tn(100 * R.mae, 1)}\\%\\;\\text{vs sazonal }${tn(100 * R.maeN, 1)}\\%`}
  ],
  live:R => `\\tfrac{\\text{MAE}}{\\bar y}:\\;\\text{TFT }${tn(100 * R.mae, 1)}\\%\\;\\text{vs sazonal }${tn(100 * R.maeN, 1)}\\%\\qquad\\text{cobertura }${tn(100 * R.cov, 0)}\\%`,
  formula:[
    [[0, '(s,\\;x^{\\text{pass}}_{\\le t},\\;x^{\\text{fut}}_{t+1:t+H})'], '\\;\\to\\;', [1, '\\tilde ξ_t=\\textstyle\\sum_j v^{(j)}_t\\,\\tilde ξ^{(j)}_t,\\;\\;v_t=\\operatorname{softmax}(\\text{GRN}(Ξ_t,c_s))'], '\\;\\to\\;', [2, '\\phi_t=\\text{LSTM}(\\tilde ξ_t;\\,c_s)']],
    [[3, '\\widetilde{\\text{MHA}}=\\tfrac1{m}\\textstyle\\sum_h \\operatorname{softmax}\\!\\big(\\tfrac{QW_Q^{(h)}(KW_K^{(h)})^{\\top}}{\\sqrt d}\\big)\\,VW_V'], '\\;\\to\\;', [4, '\\hat y_{t+h}(q)=W_q\\,\\psi_{t+h},\\;\\;q\\in\\{.1,.5,.9\\}']]
  ],
  diagram(K, R){
    const g = R.g, G = R.G, T = R.T, C = R.C;
    const ctx = G.y.slice(T - C, T), pr = G.promo.slice(T, T + R.H), ho = G.hol.slice(T, T + R.H);
    const Am = norm01(R.attM.map(r => pool([r], 1, 2)[0]));
    const all = [...G.y.slice(T - 21, T), ...g.q[0], ...g.q[2], ...g.test], lo = Math.min(...all) * .95, hi = Math.max(...all) * 1.03;
    const fb = {x:566, y:200, w:102, h:66, lo, hi}, cut = fb.x + fb.w * 21 / 34;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    const vmax = Math.max(...R.vsn);
    const vrows = R.grp.map((nm, i) => { const y = 114 + i * 26, w = f1(Math.max(2, 70 * R.vsn[i] / vmax));
      return `${K.txt(130, y, nm, {c:'tm', a:'start', s:1})}${K.rect(130, y + 4, w, 8, {s:1, n:1, c:'solid', rx:2, hot:[1]})}${K.txt(f1(134 + +w), y + 11, nf(R.vsn[i], 2), {c:'tm', a:'start', s:1})}`; }).join('');
    const cells = [0, 1, 2, 3, 4, 5].map(i => { const x = 244 + i * 23, dec = i >= 4;
      return `${K.box({x, y:206, w:17, h:22, s:2, n:dec ? 3 : 2, badge:false, rx:4})}${i < 5 ? K.edge([[x + 17, 217], [x + 23, 217]], {s:2, flow:false, noarrow:true}) : ''}`; }).join('');
    return `
      ${K.txt(58, 22, 'estática · porte', {c:'t1', s:0})}
      ${K.box({x:8, y:28, w:100, h:36, s:0, n:0})}
      ${['P', 'M', 'G'].map((p, i) => K.txt(32 + i * 26, 51, p, {c:i === 2 ? 'tmb' : 'tm', s:0, n:0, hot:[0]})).join('')}
      ${K.txt(58, 94, 'passado · vendas', {c:'t1', s:0})}
      ${K.box({x:8, y:100, w:100, h:56, s:0, n:0, badge:false})}
      ${K.spark({x:13, y:106, w:90, h:44, data:ctx, s:0, n:0})}
      ${K.txt(58, 186, 'futuro conhecido', {c:'t1', s:0})}
      ${K.box({x:8, y:192, w:100, h:56, s:0, n:0, badge:false})}
      ${K.bars({x:13, y:200, w:90, h:22, data:pr.map(v => v || .04), lo:0, hi:1, s:0, n:1, hot:[0], gap:.3})}
      ${K.bars({x:13, y:226, w:90, h:16, data:ho.map(v => v || .04), lo:0, hi:1, s:0, n:4, hot:[0], gap:.3})}
      ${K.txt(58, 264, 'promo · feriado', {c:'tm', s:0})}
      ${K.edge([[108, 128], [124, 128]], {s:1})}
      ${K.edge([[108, 220], [116, 220], [116, 170], [124, 170]], {s:1})}
      ${K.txt(176, 92, 'VSN · pesos', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:124, y:98, w:110, h:118, s:1, n:1})}
      ${vrows}
      ${K.edge([[108, 46], [180, 46], [180, 98]], {s:2, dash:true, lbl:'$c_s$', lp:[146, 40]})}
      ${K.edge([[234, 160], [244, 160], [244, 206]], {s:2})}
      ${K.txt(300, 192, 'LSTM · 56 d → 14 d', {c:'t2', s:2, n:2, hot:[2]})}
      ${cells}
      ${K.box({x:244, y:120, w:132, h:56, s:2, n:2, badge:false})}
      ${K.spark({x:249, y:126, w:122, h:44, data:R.hs, s:2, n:2})}
      ${K.txt(310, 114, 'estado $h_t$ do codificador', {c:'tm', s:2})}
      ${K.edge([[376, 217], [392, 217]], {s:3})}
      ${K.plate({x:392, y:14, w:160, h:272, label:'atenção interpretável', s:3})}
      ${K.txt(472, 46, '14 consultas × 56 dias', {c:'tm', s:3})}
      ${K.box({x:400, y:54, w:144, h:112, s:3, n:3, badge:false})}
      ${hm({x:404, y:58, w:136, h:104, M:Am, s:3, n:3})}
      ${K.box({x:400, y:190, w:68, h:40, s:3, n:3, badge:false})}${K.txt(434, 206, 'cabeça 1', {c:'t2', s:3})}${K.txt(434, 221, 'dia da semana', {c:'tm', s:3})}
      ${K.box({x:476, y:190, w:68, h:40, s:3, n:3, badge:false})}${K.txt(510, 206, 'cabeça 2', {c:'t2', s:3})}${K.txt(510, 221, 'promoção', {c:'tm', s:3})}
      ${K.txt(472, 252, '$V$ compartilhado · média', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.txt(472, 270, 'feriados mascarados', {c:'tm', s:3})}
      ${K.edge([[434, 190], [434, 166]], {s:3, flow:false})}
      ${K.edge([[510, 190], [510, 166]], {s:3, flow:false})}
      ${K.edge([[552, 110], [616, 110], [616, 128]], {s:4})}
      ${K.box({x:574, y:128, w:84, h:36, s:4, n:4, badge:false})}${K.txt(616, 143, 'perda pinball', {c:'t2', s:4})}${K.txt(616, 157, 'IRLS', {c:'tm', s:4})}
      ${K.edge([[616, 164], [616, 182]], {s:4})}
      ${K.txt(616, 190, 'P10 · P50 · P90', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:560, y:196, w:114, h:76, s:4, n:4})}
      ${fan(g.q[0], g.q[2], hb, {s:4, n:4})}
      ${K.spark({...tb, data:G.y.slice(T - 21, T), s:4, n:0, hot:[]})}
      ${dotsD(g.test, hb, {s:4, n:0, r:1.3})}
      ${K.curve(K.sv(g.q[1], hb), {s:4, n:4})}
      ${K.line(f1(cut), 198, f1(cut), 270, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, C = R.C, x0 = T - C, G = R.G;
    const regs = []; for (let t = x0; t < T + R.H; t++) if (G.promo[t] && !G.promo[t - 1]){ let e = t; while (G.promo[e + 1]) e++; regs.push({type:'region', from:t - .5, to:e + .5, s:1, n:1, hot:[1], label:regs.length ? null : 'promoção'}); }
    return {
      W:520, H:300, x:[x0 - .5, T + R.H - .5], xlabel:'dia',
      xticks:[[x0, '−56 d'], [T - 42, '−42'], [T - 28, '−28'], [T - 14, '−14'], [T, 'origem'], [T + 13, '+14']],
      panels:[
        {h:.6, ylabel:'vendas · loja G', layers:[
          ...regs,
          {type:'line', data:G.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'vline', x:T - .5, s:0, c:'dsh'},
          {type:'band', lo:R.q[0], hi:R.q[2], x0:T, s:4, n:4, label:'P10–P90'},
          {type:'line', data:R.naive, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal (7 d)'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.q[1], x0:T, s:4, n:4, w:2.3, label:'P50', hot:[4]},
          {type:'scan', data:R.q[1], x0:T, s:4, n:4}
        ]},
        {h:.18, ylabel:'LSTM $h_t$', zero:true, layers:[
          {type:'line', data:R.hs, x0, s:2, n:2, w:1.5}
        ]},
        {h:.22, ylabel:'atenção média', layers:[
          {type:'bars', data:R.f0.A.a, x0, s:3, n:3, wf:.7},
          {type:'bars', data:R.f0.A.a.map((v, j) => (C - j) % 7 === 0 ? v : null), x0, s:3, n:3, wf:.7, col:'#0b8a5f', label:'mesmo dia da semana', hot:[3]}
        ]}
      ],
      readouts:[
        {label:'peso · promoção', v:R.vsn[1], dec:2, s:1, n:1},
        {label:'cobertura P10–P90', v:100 * R.cov, dec:0, suf:'%', s:4, n:4},
        {label:'MAE P50 · loja G', v:R.maeG, dec:1, s:4, n:4},
        {label:'MAE sazonal', v:R.maeGN, dec:1, s:4, n:0}
      ]
    };
  }
});

/* ===================================================================
   Chronos — a série como linguagem: escala, quantização, tokens
   =================================================================== */
LAB.add({
  id:'chronos', ord:10, tipo:'fund', fam:'fm', apps:['energia','demanda','escala'], topics:['chronos','ts_tokenization'],
  name:'Chronos — séries como tokens',
  title:'Escala pela média, quantização em um vocabulário fixo e um modelo de linguagem que prevê o próximo token',
  oque:'O **Chronos** (Ansari et al., 2024) trata a série como texto: divide pela média absoluta do contexto, quantiza cada valor em um de $B$ intervalos (os **tokens**) e treina um modelo de linguagem T5 com entropia cruzada para prever o próximo token. A previsão sai de **amostras** autorregressivas, e os quantis das amostras formam o leque.',
  quando:'Previsão *zero-shot* de muitas séries sem treino específico, como linha de base forte e rápida de implantar; também quando se quer uma distribuição (amostras) e não só um ponto.',
  limite:'A quantização limita a resolução e o alcance (valores fora de $[-15s, 15s]$ saturam); o contexto é curto (512 passos) e não há covariáveis na versão original. Escala pela média falha em séries que cruzam zero ou com níveis muito variáveis.',
  exec:'ilustrativa',
  execNote:'Reais: a <b>escala pela média</b>, a <b>quantização</b> em B = 64 intervalos uniformes em [0,6s; 1,4s] (o Chronos usa 4094 em [−15s, 15s]), a amostragem autorregressiva de <b>100 trajetórias</b>, a detokenização, os quantis e o erro. <b>Ilustrativo:</b> o T5 é substituído pelos 10 vizinhos mais próximos do padrão dos últimos 24 tokens, buscados no próprio histórico (mesma hora, mesmo tipo de dia; cada trecho tokenizado com a escala do seu contexto, como no pré-treino); seus próximos tokens, pesados por softmax da distância, formam a distribuição. Nenhum número vem do checkpoint do Chronos.',
  summary:'Depois de escalar e quantizar, a carga vira uma sequência de inteiros; a distribuição do próximo token, amostrada 24 vezes em cadeia, gera trajetórias cujos quantis formam o leque da previsão.',
  run(){
    const N = 24 * 70, H = 24, T = N - H, C = 168, Bn = 64, y = LAB.cargaHoraria(N, 19);
    const s = M.mean(y.slice(T - C, T).map(Math.abs)), lo = .6, wd = .8, tok = v => Math.max(0, Math.min(Bn - 1, Math.floor((v / s - lo) / wd * Bn))), cen = k => (lo + (k + .5) * wd / Bn) * s;
    const z = y.map(tok), deq = z.slice(T - C, T).map(cen), qErr = M.rmse(deq, y.slice(T - C, T));
    const kk = 24, nb = 10, S = 100, r = M.rng(7);
    /* "modelo de linguagem" ilustrativo: 10 vizinhos mais próximos do padrão dos últimos 24 tokens, na mesma hora e tipo de dia */
    /* "corpus": cada posição p do histórico tokenizada com a escala do SEU contexto de 168 h (como no pré-treino) */
    const fds = t => Math.floor(t / 24) % 7 >= 5, corp = {};
    let rs = M.sum(y.slice(0, C));
    for (let p = C; p < T; p++){ if (p > C) rs += y[p - 1] - y[p - C - 1]; const sp = rs / C, tk = v => Math.max(0, Math.min(Bn - 1, Math.floor((v / sp - lo) / wd * Bn)));
      corp[p] = {w:y.slice(p - kk, p).map(tk), nx:tk(y[p])}; }
    const nextDist = (q, tt) => { const cand = [];
      for (let p = (tt % 24) + C; p < T; p += 24){ if (fds(p) !== fds(tt)) continue; const cw = corp[p].w; let d = 0; for (let i = 0; i < kk; i++) d += Math.abs(q[i] - cw[i]); cand.push([d, p]); }
      cand.sort((a, b) => a[0] - b[0]); const nn = cand.slice(0, nb), w = softmax(nn.map(c => -c[0] / 20));
      return nn.map((c, i) => [corp[c[1]].nx, w[i]]); };
    const toProb = d => { const p = Array(Bn).fill(0); d.forEach(([k, w]) => { p[k] += w; }); return p; };
    const ctxTok = z.slice(T - kk, T), p1 = toProb(nextDist(ctxTok, T));
    const paths = [], cnt = Array.from({length:H}, () => Array(Bn).fill(0));
    for (let j = 0; j < S; j++){ const seq = [...ctxTok], out = [];
      for (let h = 0; h < H; h++){ const d = nextDist(seq.slice(seq.length - kk), T + h); let u = r(), k = d[d.length - 1][0];
        for (const [kt, w] of d){ u -= w; if (u <= 0){ k = kt; break; } }
        seq.push(k); out.push(k); cnt[h][k]++; }
      paths.push(out.map(cen)); }
    const qs = [.1, .5, .9].map(q => Array.from({length:H}, (_, h) => M.quantile(paths.map(p => p[h]), q)));
    const test = y.slice(T), naive = y.slice(T - 24, T), mae = M.mae(qs[1], test), maeN = M.mae(naive, test);
    const cov = M.mean(test.map((v, h) => v >= qs[0][h] && v <= qs[2][h] ? 1 : 0));
    const k1 = p1.indexOf(Math.max(...p1)), ent = -M.sum(p1.filter(v => v > 0).map(v => v * Math.log(v)));
    return {N, H, T, C, Bn, y, s, z, qErr, cenK1:cen(k1), p1, k1, ent, paths, cnt, qs, test, naive, mae, maeN, cov, S, kk, ctxTok, last:z.slice(T - 6, T)};
  },
  steps:[
    {t:'Escala pela média', d:'$\\tilde x=x/s$', cap:'O contexto (uma semana de carga horária) é dividido pela média absoluta s. Séries de tamanhos muito diferentes passam a viver na mesma faixa, perto de 1: é isso que permite um vocabulário único para qualquer série.',
     live:R => `s=\\tfrac1{${R.C}}\\textstyle\\sum|x_t|=${tn(R.s, 2)}\\;\\text{MW}\\quad\\tilde x_{T-1}=${tn(R.y[R.T - 1] / R.s, 3)}`},
    {t:'Quantização', d:'valores viram inteiros', cap:'A faixa escalada é cortada em B intervalos iguais; cada valor vira o índice do seu intervalo, um token. Aqui B = 64 em [0,6; 1,4]; o Chronos usa 4094 intervalos em [−15, 15]. Voltar do token ao centro do intervalo custa um pequeno erro de quantização.',
     live:R => `z_t=\\big\\lfloor \\tfrac{\\tilde x_t-0{,}6}{0{,}8}B\\big\\rfloor:\\;\\dots,${R.last.join(',')}\\quad\\text{RMSE de quantização}=${tn(R.qErr, 2)}\\;\\text{MW}`},
    {t:'Próximo token', d:'distribuição categórica', cap:'O modelo de linguagem lê a sequência de tokens e devolve uma distribuição sobre os 64 tokens possíveis para o passo seguinte; no treino, a perda é a entropia cruzada. Aqui essa distribuição vem de um substituto ilustrativo: os 10 trechos do histórico cujos últimos 24 tokens mais se parecem com os atuais (mesma hora e tipo de dia).',
     live:R => `p(z_{T+1}\\mid z_{\\le T}):\\;\\text{moda }z=${R.k1}\\;(p=${tn(R.p1[R.k1], 2)}),\\;\\;H=${tn(R.ent, 2)}\\;\\text{nats}`},
    {t:'Amostragem em cadeia', d:'autorregressiva', cap:'Sorteia-se um token, ele é anexado à sequência e o modelo é chamado de novo, 24 vezes. Repetindo com sementes diferentes surgem 100 trajetórias; onde a distribuição se abre, as trajetórias divergem.',
     live:R => `z_{T+h}\\sim p(\\cdot\\mid z_{\\le T+h-1}),\\;h=1..${R.H},\\;\\;S=${R.S}\\text{ trajetórias}`},
    {t:'Detokenizar e quantis', d:'centro do intervalo × s', cap:'Cada token amostrado volta ao centro do seu intervalo e é multiplicado por s. Os quantis das 100 trajetórias, hora a hora, dão o leque P10–P90 e a mediana.',
     live:R => `\\hat x_{T+h}=s\\cdot c(z_{T+h}):\\;\\text{MAE (mediana)}=${tn(R.mae, 2)}\\;\\text{vs sazonal }${tn(R.maeN, 2)},\\;\\;\\text{cobertura P10–P90}=${tn(100 * R.cov, 0)}\\%`}
  ],
  live:R => `\\text{MAE}_{\\text{mediana}}=${tn(R.mae, 2)}\\quad\\text{MAE}_{\\text{sazonal}}=${tn(R.maeN, 2)}\\quad\\text{cobertura}=${tn(100 * R.cov, 0)}\\%`,
  formula:[
    [[0, '\\tilde x_t=\\dfrac{x_t}{s},\\;\\;s=\\tfrac1C\\textstyle\\sum_{t\\le C}|x_t|'], '\\;\\to\\;', [1, 'z_t=q(\\tilde x_t)\\in\\{1,\\dots,B\\}'], '\\;\\to\\;', [2, 'p_\\theta(z_{C+h}\\mid z_{1:C+h-1}),\\;\\;\\mathcal L=-\\textstyle\\sum\\log p_\\theta']],
    [[3, 'z_{C+h}\\sim p_\\theta(\\cdot\\mid z_{1:C+h-1})'], '\\;\\to\\;', [4, '\\hat x_{C+h}=s\\cdot c(z_{C+h}),\\;\\;\\hat q_{\\tau}=Q_\\tau\\{\\hat x^{(j)}\\}_{j=1}^{S}']]
  ],
  diagram(K, R){
    const T = R.T, C = R.C, ctx = R.y.slice(T - C, T), sc = ctx.map(v => v / R.s);
    const heatC = 96, oneHot = Array.from({length:32}, (_, b) => Array.from({length:heatC}, (_, j) => { const t = T - 72 + j; if (j < 72) return Math.floor(R.z[t] / 2) === 31 - b ? 1 : 0; const c = R.cnt[j - 72]; return Math.min(1, 2.2 * (c[2 * (31 - b)] + c[2 * (31 - b) + 1]) / R.S); }));
    const tail = R.y.slice(T - 48, T), all = [...tail, ...R.qs[0], ...R.qs[2], ...R.test], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
    const fb = {x:436, y:32, w:230, h:82, lo, hi}, cut = fb.x + fb.w * 48 / 71;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    const binLines = [.25, .5, .75].map(f => K.line(148, f1(36 + 58 * f), 246, f1(36 + 58 * f), {s:1, c:'dsh'})).join('');
    const toks = R.last.map((k, i) => `${K.box({x:268 + i * 25, y:46, w:21, h:22, s:1, n:1, badge:false, rx:4})}${K.txt(278.5 + i * 25, 61, String(k), {c:'tmb', s:1, n:1, hot:[1]})}`).join('');
    return `
      ${K.txt(54, 22, 'contexto · 168 h', {c:'t1', s:0})}
      ${K.box({x:8, y:28, w:92, h:72, s:0, n:0})}
      ${K.spark({x:13, y:34, w:82, h:60, data:ctx, s:0, n:0})}
      ${K.edge([[100, 64], [110, 64]], {s:0})}
      ${K.op({x:122, y:64, r:11, t:'÷s', s:0, n:0})}
      ${K.edge([[133, 64], [142, 64]], {s:1})}
      ${K.txt(196, 22, 'quantização · $B$ = 64', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.box({x:142, y:28, w:110, h:72, s:1, n:1})}
      ${binLines}
      ${K.spark({x:148, y:36, w:98, h:58, data:R.z.slice(T - C, T), lo:0, hi:63, s:1, n:1})}
      ${K.edge([[252, 57], [264, 57]], {s:1})}
      ${toks}
      ${K.txt(332, 86, 'tokens $z_t$', {c:'tm', s:1})}
      ${K.txt(130, 132, 'tokens no tempo · 72 h + 24 h', {c:'t2', s:1})}
      ${K.box({x:8, y:138, w:244, h:150, s:1, n:1, badge:false})}
      ${hm({x:12, y:142, w:236, h:142, M:oneHot, s:1, n:1})}
      <line class="li dsh" x1="${f1(12 + 236 * 72 / 96)}" y1="140" x2="${f1(12 + 236 * 72 / 96)}" y2="286" ${at({s:3, n:3, hot:[]})}/>
      ${K.edge([[332, 68], [332, 140]], {s:2})}
      ${K.plate({x:266, y:140, w:176, h:148, label:'modelo de linguagem', s:2})}
      ${K.box({x:276, y:170, w:70, h:56, s:2, n:2, badge:false})}${K.txt(311, 194, 'encoder', {c:'t2', s:2})}${K.txt(311, 209, 'T5', {c:'tm', s:2})}
      ${K.edge([[346, 198], [362, 198]], {s:2})}
      ${K.box({x:362, y:170, w:70, h:56, s:2, n:2, badge:false})}${K.txt(397, 194, 'decoder', {c:'t2', s:2})}${K.txt(397, 209, 'softmax', {c:'tm', s:2})}
      ${K.txt(354, 246, 'aqui: 10 vizinhos (kNN)', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.txt(354, 260, '(ilustrativo)', {c:'tm', s:2})}
      ${K.edge([[432, 198], [456, 198]], {s:2})}
      ${K.txt(514, 154, 'próximo token · 64 classes', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:456, y:160, w:116, h:76, s:2, n:2, badge:false})}
      ${K.bars({x:460, y:166, w:108, h:64, data:R.p1, lo:0, s:2, n:2, gap:.1})}
      ${K.edge([[572, 198], [583, 198]], {s:3})}
      ${K.op({x:595, y:198, r:12, t:'~', s:3, n:3})}
      ${K.edge([[595, 210], [595, 278], [397, 278], [397, 226]], {s:3, dash:true, lbl:'anexa e repete · 24×', lp:[496, 273]})}
      ${K.edge([[607, 198], [616, 198]], {s:4})}
      ${K.box({x:616, y:166, w:58, h:64, s:4, n:4, badge:false})}${K.txt(645, 194, 'detok.', {c:'t2', s:4})}${K.txt(645, 209, '× s', {c:'tm', s:4})}
      ${K.edge([[645, 166], [645, 124]], {s:4})}
      ${K.txt(551, 22, 'previsão · 100 trajetórias', {c:'t2', s:4, n:4, hot:[4]})}
      ${K.box({x:430, y:28, w:242, h:94, s:4, n:4})}
      ${fan(R.qs[0], R.qs[2], hb, {s:4, n:4})}
      ${R.paths.slice(0, 6).map(p => K.curve(K.sv(p, hb), {s:3, n:3, c:'thin', hot:[]})).join('')}
      ${K.spark({...tb, data:tail, s:4, n:0, hot:[]})}
      ${dotsD(R.test, hb, {s:4, n:0, r:1.3})}
      ${K.curve(K.sv(R.qs[1], hb), {s:4, n:4})}
      ${K.line(f1(cut), 30, f1(cut), 120, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 72;
    const ctxH = Array.from({length:32}, (_, b) => Array.from({length:96}, (_, j) => j < 72 ? (Math.floor(R.z[x0 + j] / 2) === 31 - b ? 1 : 0) : 0));
    const fullH = Array.from({length:32}, (_, b) => Array.from({length:96}, (_, j) => { if (j < 72) return ctxH[b][j]; const c = R.cnt[j - 72]; return Math.sqrt((c[2 * (31 - b)] + c[2 * (31 - b) + 1]) / R.S); }));
    return {
      W:520, H:300, x:[x0 - .5, T + 23.5], xlabel:'hora',
      xticks:[[x0, '−72 h'], [T - 48, '−48'], [T - 24, '−24'], [T, 'origem'], [T + 23, '+24']],
      panels:[
        {h:.58, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'hline', y:R.s, s:0, n:0, c:'dsh', text:'s (média)'},
          {type:'vline', x:T - .5, s:0, c:'dsh'},
          {type:'pt', x:T, y:R.cenK1, s:2, n:2, r:4, hot:[2]},
          ...R.paths.slice(0, 12).map((p, i) => ({type:'line', data:p, x0:T, s:3, n:3, w:.8, c:'only', label:i ? null : 'trajetórias'})),
          {type:'band', lo:R.qs[0], hi:R.qs[2], x0:T, s:4, n:4, label:'P10–P90'},
          {type:'line', data:R.naive, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal'},
          {type:'dots', data:R.test, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:R.qs[1], x0:T, s:4, n:4, w:2.3, label:'mediana', hot:[4]},
          {type:'scan', data:R.qs[1], x0:T, s:4, n:4}
        ]},
        {h:.42, y:[0, 1], noGrid:true, ylabel:'tokens (32 de 64 faixas)', layers:[
          {type:'heat', M:ctxH, min:0, max:1, s:1, n:1, c:'only', hot:[1]},
          {type:'heat', M:fullH, min:0, max:1, s:3, n:3, hot:[3]}
        ]}
      ],
      readouts:[
        {label:'s', v:R.s, dec:1, suf:' MW', s:0, n:0},
        {label:'MAE mediana', v:R.mae, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0},
        {label:'cobertura', v:100 * R.cov, dec:0, suf:'%', s:4, n:4}
      ]
    };
  }
});

/* ===================================================================
   TimesFM — patches, decoder causal e patch de saída mais longo
   =================================================================== */
LAB.add({
  id:'timesfm', ord:20, tipo:'fund', fam:'fm', apps:['energia','demanda','escala'], topics:['timesfm'],
  name:'TimesFM — decoder com patches',
  title:'Patches de entrada de 32 passos, MLP residual, decoder causal e um patch de saída de 128 do qual se usa o horizonte',
  oque:'O **TimesFM** (Das et al., 2024) é um *decoder-only* como os LLMs de texto: a série é cortada em **patches** de 32 passos, cada patch vira um token por um **MLP residual**, e camadas de atenção **causal** (cada token só vê o passado) produzem, a partir do último token, um **patch de saída** de 128 passos. Para horizontes curtos usa-se o começo do patch; para longos, o patch previsto volta como entrada.',
  quando:'Previsão *zero-shot* de pontos para muitas séries, com contexto longo (até 512 passos) e horizontes variados; boa linha de base antes de treinar um modelo específico.',
  limite:'Previsão pontual na versão original (quantis vieram depois, como cabeças extras); sem covariáveis nativas. Patch de saída mais longo que o de entrada reduz passos autorregressivos, mas o erro cresce ao longo do patch.',
  exec:'hibrida',
  execNote:'Reais: o recorte em <b>16 patches de 32</b>, o MLP residual aplicado a cada patch, a <b>atenção causal 16 × 16</b> (afinidade entre os tokens, máscara triangular), a cabeça que gera o <b>patch de saída de 128</b> e os erros, em média sobre <b>5 origens diárias fora da amostra</b> (o gráfico mostra a última). Os pesos do MLP e da FFN são <b>fixos</b> (sorteados); só a cabeça de saída é treinada, por ridge, <b>nesta mesma série</b>. Portanto não é zero-shot e nenhum número vem do checkpoint do TimesFM.',
  summary:'Dezesseis tokens resumem 512 horas; a atenção causal deixa o último token consultar todo o passado; a cabeça emite 128 horas de uma vez e, nas 5 origens de teste, erra bem menos que o sazonal ingênuo nas 24 primeiras horas e no resto do patch.',
  run(){
    const P = 32, NP = 16, L = P * NP, OP = 128, H = 24, D = 32, NO = 5, N = 1816, T0 = N - OP - 24 * (NO - 1), T = N - OP, y = LAB.cargaHoraria(N, 23);
    const r = M.rng(29), W1 = rmat(r, 64, P, 1 / Math.sqrt(P)), W2 = rmat(r, D, 64, 1 / Math.sqrt(64)), Ws = rmat(r, D, P, 1 / Math.sqrt(P));
    const F1 = rmat(r, 48, D, .8 / Math.sqrt(D)), F2 = rmat(r, D, 48, .8 / Math.sqrt(48));
    const pe = Array.from({length:NP}, (_, i) => Array.from({length:D}, (_, d) => .5 * (d % 2 ? Math.cos : Math.sin)(i / Math.pow(100, Math.floor(d / 2) * 2 / D))));
    const fwd = (t0, keep) => {
      const w = y.slice(t0 - L, t0), m = M.mean(w), s = M.sd(w), z = w.map(v => (v - m) / s);
      const E = Array.from({length:NP}, (_, i) => { const p = z.slice(i * P, i * P + P), h = mv(W1, p).map(gelu), o = mv(W2, h), sk = mv(Ws, p); return lnorm(o.map((v, d) => v + sk[d] + pe[i][d])); });
      const A = E.map((q, i) => softmax(E.map((k, j) => j <= i ? M.dot(q, k) / Math.sqrt(D) : -1e9)));
      const last = NP - 1, o = Array(D).fill(0); A[last].forEach((a, j) => { for (let d = 0; d < D; d++) o[d] += a * E[j][d]; });
      const hv = lnorm(E[last].map((v, d) => v + o[d])), f = mv(F2, mv(F1, hv).map(gelu)), u = lnorm(hv.map((v, d) => v + f[d]));
      return keep ? {u, m, s, z, E, A} : {u, m, s};
    };
    /* treino da cabeça: origens a cada 6 h cujo patch de saída termina antes da 1ª origem de teste */
    const X = [], Y = [];
    for (let t0 = L; t0 + OP <= T0; t0 += 6){ const o = fwd(t0); X.push([1, ...o.u]); Y.push(y.slice(t0, t0 + OP).map(v => (v - o.m) / o.s)); }
    const B = ridgeMulti(X, Y, 3);
    /* teste: 5 origens diárias fora da amostra; mostra-se a última */
    const ev = Array.from({length:NO}, (_, k) => { const t = T0 + 24 * k, Fk = fwd(t, k === NO - 1), fck = B.map(b => M.dot(b, [1, ...Fk.u]) * Fk.s + Fk.m), tst = y.slice(t, t + OP), nv = tst.map((_, h) => y[t - 24 + (h % 24)]);
      return {F:Fk, fc:fck, test:tst, naive:nv, e24:M.mae(fck.slice(0, H), tst.slice(0, H)), n24:M.mae(nv.slice(0, H), tst.slice(0, H)), eR:M.mae(fck.slice(H), tst.slice(H)), nR:M.mae(nv.slice(H), tst.slice(H)),
        blk:[0, 1, 2, 3].map(j => M.mae(fck.slice(32 * j, 32 * j + 32), tst.slice(32 * j, 32 * j + 32)))}; });
    const lastE = ev[NO - 1], F = lastE.F, fc = lastE.fc, test = lastE.test, naive = lastE.naive;
    const mae24 = M.mean(ev.map(e => e.e24)), maeN24 = M.mean(ev.map(e => e.n24)), maeRest = M.mean(ev.map(e => e.eR)), maeNRest = M.mean(ev.map(e => e.nR));
    const errBlk = [0, 1, 2, 3].map(j => M.mean(ev.map(e => e.blk[j])));
    const aLast = F.A[NP - 1], self = aLast[NP - 1], top = aLast.slice(0, NP - 1).reduce((b, v, j) => v > aLast[b] ? j : b, 0);
    return {P, NP, L, OP, H, D, N, T, y, fc, test, naive, F, B, mae24, maeN24, maeRest, maeNRest, errBlk, aLast, self, top, rows:X.length};
  },
  steps:[
    {t:'Patches de entrada', d:'512 h → 16 × 32', cap:'O contexto de 512 horas é normalizado (média e desvio da janela) e cortado em 16 pedaços contíguos de 32 passos. Cada patch será um token: a sequência fica 32 vezes mais curta que a série, e a atenção, 1024 vezes mais barata.',
     live:R => `x_{T-512:T}\\to(p_1,\\dots,p_{16}),\\;p_i\\in\\mathbb R^{32};\\;\\;\\mu=${tn(R.F.m, 1)},\\;\\sigma=${tn(R.F.s, 1)}\\;\\text{MW}`},
    {t:'MLP residual', d:'patch → token', cap:'Um MLP residual (32 → 64 → 32, com atalho linear) transforma cada patch num vetor de 32 dimensões; soma-se a codificação posicional do índice do patch e normaliza-se.',
     live:R => `t_i=\\text{LN}\\big(W_2\\,\\text{GELU}(W_1p_i)+W_sp_i+PE_i\\big)\\in\\mathbb R^{${R.D}}`},
    {t:'Decoder causal', d:'cada token vê o passado', cap:'A atenção usa uma máscara triangular: o token i só consulta os tokens 1..i. É o mesmo treino dos LLMs: cada posição aprende a prever o patch seguinte, e todas são treinadas em paralelo. O mapa do gráfico mostra os pesos α (16 × 16, linhas = consultas q1…q16).',
     live:R => `α_{16,j}:\\;\\text{próprio}=${tn(R.self, 2)},\\;\\text{maior outro: patch }${R.top + 1}\\;(${tn(R.aLast[R.top], 2)}),\\;\\;α_{ij}=0\\;\\text{se }j>i`},
    {t:'Patch de saída', d:'128 passos de uma vez', cap:'Do último token, uma cabeça gera 128 passos (o patch de saída é 4 vezes o de entrada, o que reduz as voltas autorregressivas). Aqui é a única parte treinada: ridge sobre o token final em origens do histórico desta série. Abaixo, o MAE médio por bloco de 32 h do patch.',
     live:R => `\\hat x_{T+1:T+128}=W_o\\,u_{16}:\\;\\text{MAE por bloco de 32 h}=${R.errBlk.map(v => tn(v, 2)).join(',\\;')}`},
    {t:'Usa o horizonte', d:'as primeiras 24 de 128', cap:'Para um horizonte de 24 h usam-se as 24 primeiras posições do patch; o resto é descartado (ou, para horizontes maiores, o patch volta como entrada). O erro das primeiras horas é o que importa aqui; os números são médias de 5 origens de teste.',
     live:R => `\\text{MAE}_{1..24}=${tn(R.mae24, 2)}\\;\\text{vs sazonal }${tn(R.maeN24, 2)}\\quad\\text{MAE}_{25..128}=${tn(R.maeRest, 2)}\\;\\text{vs }${tn(R.maeNRest, 2)}`}
  ],
  live:R => `\\text{MAE}_{1..24}=${tn(R.mae24, 2)}\\;(\\text{sazonal }${tn(R.maeN24, 2)})\\quad\\text{MAE}_{25..128}=${tn(R.maeRest, 2)}\\;(${tn(R.maeNRest, 2)})`,
  formula:[
    [[0, 'p_i=x_{(i-1)P+1:\\,iP},\\;P=32'], '\\;\\to\\;', [1, 't_i=\\text{ResMLP}(p_i)+PE_i'], '\\;\\to\\;', [2, 'α=\\operatorname{softmax}\\!\\Big(\\dfrac{QK^{\\top}}{\\sqrt d}+M_{\\text{causal}}\\Big)']],
    [[3, '\\hat x_{iP+1:\\,iP+128}=\\text{ResMLP}_{\\text{out}}(u_i)'], '\\;\\to\\;', [4, '\\hat x_{T+1:T+H}=\\hat x_{T+1:T+128}[1{:}H]']]
  ],
  diagram(K, R){
    const F = R.F, z = F.z, NP = R.NP, pw = 18;
    const causal = F.A.map((row, i) => row.map((v, j) => j > i ? null : Math.min(1, Math.sqrt(v))));
    const ctxB = {x:12, y:30, w:288, h:46};
    const all = [...R.y.slice(R.T - 96, R.T), ...R.fc, ...R.test], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
    const ob = {x:520, y:36, w:148, h:84, lo, hi}, cut = ob.x + ob.w * 96 / 223, hb = {x:cut, y:ob.y, w:ob.x + ob.w - cut, h:ob.h, lo, hi};
    const cut24 = cut + (ob.x + ob.w - cut) * 23 / 127;
    const patches = Array.from({length:NP}, (_, i) => `${K.box({x:8 + i * pw, y:100, w:pw - 3, h:30, s:0, n:0, badge:false, rx:3})}${K.spark({x:9.5 + i * pw, y:104, w:pw - 6, h:22, data:z.slice(i * 32, i * 32 + 32), lo:Math.min(...z), hi:Math.max(...z), s:0, n:0, w2:1})}`).join('');
    const toks = Array.from({length:NP}, (_, i) => hm({x:9 + i * pw, y:204, w:pw - 5, h:56, M:F.E[i].slice(0, 16).map(v => [Math.min(1, Math.abs(v) / 1.8)]), s:1, n:1})).join('');
    return `
      ${K.txt(154, 20, 'contexto · 512 h (normalizado)', {c:'t1', s:0})}
      ${K.box({x:8, y:26, w:296, h:54, s:0, n:0})}
      ${K.spark({...ctxB, data:z, s:0, n:0})}
      ${Array.from({length:NP - 1}, (_, i) => K.line(f1(12 + 288 * (i + 1) / 16), 30, f1(12 + 288 * (i + 1) / 16), 76, {s:0, c:'dsh'})).join('')}
      ${K.edge([[154, 80], [154, 98]], {s:0, flow:false})}
      ${patches}
      ${K.txt(154, 144, '16 patches × 32 h', {c:'tm', s:0, n:0, hot:[0]})}
      ${K.edge([[154, 148], [154, 160]], {s:1})}
      ${K.box({x:8, y:160, w:296, h:30, s:1, n:1})}
      ${K.txt(154, 179, 'ResMLP · 32 → 64 → 32 + atalho + $PE_i$', {c:'t2', s:1, n:1, hot:[1]})}
      ${K.edge([[154, 190], [154, 202]], {s:1, flow:false})}
      ${toks}
      ${K.txt(154, 278, 'tokens $t_1 … t_{16}$ (16 de 32 dimensões)', {c:'tm', s:1})}
      ${K.edge([[304, 232], [318, 232]], {s:2})}
      ${K.plate({x:318, y:14, w:184, h:276, label:'decoder causal', s:2})}
      ${K.txt(410, 44, 'atenção α · 16 × 16', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:338, y:52, w:144, h:144, s:2, n:2, badge:false})}
      ${hm({x:342, y:56, w:136, h:136, M:causal, s:2, n:2, gap:1})}
      ${K.txt(410, 214, 'máscara: $j ≤ i$', {c:'tm', s:2, n:2, hot:[2]})}
      ${K.box({x:338, y:228, w:144, h:28, s:2, n:2, badge:false})}${K.txt(410, 246, 'LN · FFN · resíduo', {c:'tm', s:2})}
      ${K.txt(410, 276, 'último token $u_{16}$ →', {c:'tm', s:3, n:3, hot:[3]})}
      ${K.edge([[502, 242], [594, 242], [594, 200]], {s:3})}
      ${K.box({x:520, y:160, w:148, h:40, s:3, n:3})}${K.txt(594, 178, 'cabeça de saída', {c:'t2', s:3})}${K.txt(594, 192, 'ridge · 32 → 128', {c:'tm', s:3})}
      ${K.edge([[594, 160], [594, 132]], {s:3})}
      ${K.txt(594, 22, 'patch de saída · 128 h', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:514, y:28, w:160, h:104, s:3, n:3, badge:false})}
      <rect class="rc" x="${f1(cut)}" y="34" width="${f1(cut24 - cut)}" height="88" rx="3" ${at({s:4, n:4, hot:[4], style:'fill:var(--bc);fill-opacity:.14;stroke:none'})}/>
      ${K.spark({x:ob.x, y:ob.y, w:cut - ob.x, h:ob.h, lo, hi, data:R.y.slice(R.T - 96, R.T), s:3, n:0, hot:[]})}
      ${dotsD(R.test, hb, {s:3, n:0, r:.9})}
      ${K.curve(K.sv(R.fc, hb), {s:3, n:3})}
      ${K.txt(f1((cut + cut24) / 2), 146, '24 h usadas', {c:'tmb', s:4, n:4, hot:[4]})}
      ${K.box({x:520, y:214, w:148, h:58, s:4, n:4})}${K.txt(594, 236, `MAE 24 h: ${nf(R.mae24, 2)}`, {c:'t2', s:4})}${K.txt(594, 254, `sazonal: ${nf(R.maeN24, 2)}`, {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 192;
    return {
      W:520, H:300, x:[x0 - .5, T + R.OP - .5], xlabel:'hora',
      xticks:[[x0, '−192 h'], [T - 96, '−96'], [T, 'origem'], [T + 24, '+24'], [T + 64, '+64'], [T + 127, '+128']],
      panels:[
        {h:.6, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.y.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          ...[1, 2, 3, 4, 5].map(k => ({type:'vline', x:T - 32 * k - .5, s:0, c:'dsh'})),
          {type:'vline', x:T - .5, s:0, c:'dsh', text:'patches de 32 h', a:'end'},
          {type:'text', x:T - 80, y:Math.min(...R.y.slice(x0, T)) + 1, text:'cada patch → 1 token', s:1, n:1},
          {type:'dots', data:R.test, x0:T, s:3, c:'obs', r:1.4, label:'real'},
          {type:'line', data:R.fc, x0:T, s:3, n:3, w:1.4, label:'patch de saída (128)'},
          {type:'region', from:T - .5, to:T + R.H - .5, s:4, n:4, label:'horizonte usado'},
          {type:'line', data:R.naive.slice(0, R.H), x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal'},
          {type:'line', data:R.fc.slice(0, R.H), x0:T, s:4, n:4, w:2.4, hot:[4]},
          {type:'scan', data:R.fc.slice(0, R.H), x0:T, s:4, n:4}
        ]},
        {h:.4, y:[0, 1], noGrid:true, layers:[
          {type:'heat', M:R.F.A.map(r => r.map(v => Math.sqrt(v))), min:0, rowLbl:Array.from({length:16}, (_, i) => i % 5 === 0 || i === 15 ? 'q' + (i + 1) : ''), s:2, n:2, hot:[2]}
        ]}
      ],
      readouts:[
        {label:'$α$ próprio', v:R.self, dec:2, s:2, n:2},
        {label:'MAE 24 h', v:R.mae24, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN24, dec:2, s:4, n:0},
        {label:'MAE 25–128 h', v:R.maeRest, dec:2, s:3, n:3}
      ]
    };
  }
});

/* ===================================================================
   Moirai — atenção any-variate e mistura de distribuições
   =================================================================== */
/* densidades da mistura (sobre resíduos padronizados) */
const LG = Math.log, dN = (x, s) => Math.exp(-.5 * (x / s) ** 2) / (s * 2.5066283), tC = {}, dT = (x, s, nu) => { const c = (tC[nu] ??= Math.exp(lgam((nu + 1) / 2) - lgam(nu / 2)) / Math.sqrt(nu * Math.PI)) / s; return c * Math.pow(1 + (x / s) ** 2 / nu, -(nu + 1) / 2); };
const dLN = (x, sh, mu, s) => { const v = x + sh; return v <= 0 ? 0 : Math.exp(-.5 * ((LG(v) - mu) / s) ** 2) / (v * s * 2.5066283); };
function lgam(x){ const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + .5) * LG(t); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -t + LG(2.5066282746310005 * s / x); }

LAB.add({
  id:'moirai', ord:30, tipo:'fund', fam:'fm', apps:['energia','operacoes','escala'], topics:['moirai'],
  name:'Moirai — any-variate e mistura',
  title:'Patch conforme a frequência, sequência achatada de todas as variáveis com id de variável, e saída como mistura de distribuições',
  oque:'O **Moirai** (Woo et al., 2024) é um codificador universal: escolhe o tamanho do patch pela **frequência** da série, **achata** todas as variáveis numa única sequência de tokens (cada token sabe a qual variável pertence e em que instante está) e usa **atenção any-variate**, que funciona com qualquer número de variáveis. Os patches futuros entram mascarados, e a saída é uma **mistura de distribuições** (t de Student, normal, log-normal, binomial negativa).',
  quando:'Bases heterogêneas: frequências diferentes, número variável de séries relacionadas e covariáveis, quando se quer um único modelo pré-treinado com previsão probabilística.',
  limite:'A sequência achatada cresce com variáveis × patches, e o custo da atenção cresce com o quadrado disso; mistura com muitos componentes pode ser instável em séries curtas. Covariáveis só ajudam se carregarem informação sobre o alvo.',
  exec:'hibrida',
  execNote:'Calculado aqui: o recorte em <b>patches de 32</b> (frequência horária), a sequência achatada de <b>3 variáveis × 9 patches + 3 máscaras</b>, a atenção do token mascarado do alvo com <b>viés binário por variável</b> e <b>RoPE</b> no tempo, a cabeça (ridge) e o <b>EM</b> da mistura (t de Student ν = 3, normal e log-normal) sobre os resíduos padronizados do treino; quantis pela CDF da mistura. Projeções, embeddings de variável e vieses são <b>fixos</b> e declarados; nada vem do checkpoint do Moirai. Simplificação a declarar: além do token mascarado, a cabeça ridge lê diretamente os <b>últimos 24 valores do alvo</b>, um atalho que o Moirai original não tem.',
  summary:'O token mascarado da carga líquida consulta seu próprio passado e também a temperatura e a radiação solar; a mistura ajustada por EM tem caudas mais pesadas que a normal, e o leque P10–P90 cobre perto de 80% das horas de teste.',
  run(){
    const N = 24 * 64, H = 24, P = 32, NPt = 9, Lc = P * NPt, D = 24, nv = 3, V5 = cincoSeries(N, 13), Vs = [V5[2], V5[3], V5[4]], NO = 5, T0 = N - H - 24 * (NO - 1), T = N - H;
    const r = M.rng(37), Wp = rmat(r, D, P, 1 / Math.sqrt(P)), vid = rmat(r, nv, D, .6), bSame = .5, bOther = 0;
    const mask = rmat(r, 1, D, .5)[0];
    const rope = (v, t) => { const o = v.slice(); for (let k = 0; k + 1 < D; k += 2){ const th = t / Math.pow(30, k / D), c = Math.cos(th), s = Math.sin(th); o[k] = v[k] * c - v[k + 1] * s; o[k + 1] = v[k] * s + v[k + 1] * c; } return o; };
    const fwd = (t0, keep) => {
      const st = Vs.map(v => { const w = v.slice(t0 - Lc, t0); return {m:M.mean(w), s:M.sd(w) || 1}; }), toks = [];
      Vs.forEach((v, n) => { for (let i = 0; i <= NPt; i++){ const obs = i < NPt, p = obs ? v.slice(t0 - Lc + i * P, t0 - Lc + i * P + P).map(x => (x - st[n].m) / st[n].s) : null;
        const e = (obs ? mv(Wp, p) : mask).map((x, d) => x + vid[n][d]); toks.push({n, i, e:lnorm(e), obs}); } });
      const q = toks.find(t => t.n === 0 && !t.obs), qr = rope(q.e, q.i);
      /* W_Q = W_K = c·I fixos (c² = 1,5/√D) */ const sc = toks.map(t => M.dot(qr, rope(t.e, t.i)) * 1.5 / D + (t.n === 0 ? bSame : bOther));
      const a = softmax(sc), o = Array(D).fill(0); a.forEach((w, j) => { for (let d = 0; d < D; d++) o[d] += w * toks[j].e[d]; });
      const u = lnorm(q.e.map((x, d) => x + o[d])), last = Vs[0].slice(t0 - 24, t0).map(x => (x - st[0].m) / st[0].s);
      return {f:[1, ...u, ...last], st, a, toks:keep ? toks : null};
    };
    const X = [], Y = [], O = [];
    for (let t0 = Lc; t0 + H <= T0; t0 += 6){ const o = fwd(t0); X.push(o.f); Y.push(Vs[0].slice(t0, t0 + H).map(x => (x - o.st[0].m) / o.st[0].s)); O.push(o); }
    const B = ridgeMulti(X, Y, 3);
    /* resíduos padronizados por horizonte e EM da mistura */
    const Rz = X.map((f, i) => B.map((b, h) => Y[i][h] - M.dot(b, f))), sdh = Array.from({length:H}, (_, h) => M.sd(Rz.map(r => r[h])) || 1);
    const z = Rz.flatMap(r => r.map((v, h) => v / sdh[h])), nz = z.length;
    const sh = -Math.min(...z) + .5; let w = [1 / 3, 1 / 3, 1 / 3], sT = .8, sN = 1, lnMu = M.mean(z.map(v => LG(v + sh))), lnS = M.sd(z.map(v => LG(v + sh))), ll = 0;
    for (let it = 0; it < 30; it++){
      let g0 = 0, g1 = 0, g2 = 0, a1 = 0, uT = 0, aN = 0, m2 = 0, s2 = 0; ll = 0; const G = [];
      for (const v of z){ const p0 = w[0] * dT(v, sT, 3), p1 = w[1] * dN(v, sN), p2 = w[2] * dLN(v, sh, lnMu, lnS), tot = p0 + p1 + p2 || 1e-300; ll += LG(tot); G.push([p0 / tot, p1 / tot, p2 / tot]); }
      z.forEach((v, i) => { const [c0, c1, c2] = G[i], uu = 4 / (3 + (v / sT) ** 2); g0 += c0; g1 += c1; g2 += c2; a1 += c0 * uu * v * v; uT += c0; aN += c1 * v * v; m2 += c2 * LG(v + sh); });
      w = [g0 / nz, g1 / nz, g2 / nz]; sT = Math.sqrt(a1 / (uT || 1)) || sT; sN = Math.sqrt(aN / (g1 || 1)) || sN; lnMu = m2 / (g2 || 1);
      z.forEach((v, i) => { s2 += G[i][2] * (LG(v + sh) - lnMu) ** 2; }); lnS = Math.sqrt(s2 / (g2 || 1)) || lnS;
    }
    const pdf = x => w[0] * dT(x, sT, 3) + w[1] * dN(x, sN) + w[2] * dLN(x, sh, lnMu, lnS);
    const gx = Array.from({length:801}, (_, i) => -8 + i * .02), cdf = []; let acc = 0; gx.forEach(x => { acc += pdf(x) * .02; cdf.push(acc); });
    const qz = q => gx[Math.max(0, cdf.findIndex(c => c >= q * acc))];
    const zq = {p10:qz(.1), p25:qz(.25), p75:qz(.75), p90:qz(.9)}, kurt = M.mean(z.map(v => v ** 4)) / M.mean(z.map(v => v * v)) ** 2;
    /* teste: 5 origens diárias fora da amostra */
    let cov = 0, cn = 0; const ev = Array.from({length:NO}, (_, k) => { const t = T0 + 24 * k, o = fwd(t, k === NO - 1), s0 = o.st[0];
      const pt = B.map((b, h) => M.dot(b, o.f) * s0.s + s0.m), band = q => pt.map((v, h) => v + q * sdh[h] * s0.s), tst = Vs[0].slice(t, t + H), nvv = Vs[0].slice(t - 24, t);
      const lo = band(zq.p10), hi = band(zq.p90); tst.forEach((v, h) => { cov += v >= lo[h] && v <= hi[h] ? 1 : 0; cn++; });
      return {o, pt, lo, hi, q25:band(zq.p25), q75:band(zq.p75), tst, nvv, e:M.mae(tst, pt), en:M.mae(tst, nvv)}; });
    const L = ev[NO - 1], A = L.o.a, Am = [0, 1, 2].map(n => A.slice(n * (NPt + 1), (n + 1) * (NPt + 1)));
    const share = Am.map(r => M.sum(r));
    return {N, H, P, NPt, Lc, D, nv, T, Vs, B, w, sT, sN, lnMu, lnS, sh, zq, kurt, ll, nz, pdf, L, Am, share, cov:cov / cn, cn,
      mae:M.mean(ev.map(e => e.e)), maeN:M.mean(ev.map(e => e.en)), nTok:nv * (NPt + 1), rows:X.length};
  },
  steps:[
    {t:'Patch pela frequência', d:'horária → 32', cap:'O Moirai escolhe o tamanho do patch pela frequência: para dados horários, 32 ou 64 passos. Cada uma das três variáveis (carga líquida, temperatura e radiação solar) é normalizada por conta própria e cortada em 9 patches de 32 h; o patch seguinte de cada uma fica mascarado.',
     live:R => `${R.nv}\\text{ variáveis}\\times${R.NPt}\\text{ patches de }${R.P}\\text{ h}=${R.Lc}\\text{ h de contexto};\\;\\;+${R.nv}\\text{ patches mascarados}`},
    {t:'Sequência achatada', d:'id de variável + tempo', cap:'Todas as variáveis viram uma única sequência de tokens. Cada token recebe a identidade da sua variável e o índice do seu patch no tempo; os patches futuros entram como um vetor de máscara aprendido. Com 4 ou 40 variáveis, a arquitetura é a mesma.',
     live:R => `\\text{tokens}=${R.nv}\\times(${R.NPt}+1)=${R.nTok}:\\;\\;e_{n,i}=W\\,p_{n,i}+v_n\\;\\text{ou}\\;m+v_n`},
    {t:'Atenção any-variate', d:'viés binário + RoPE', cap:'A atenção não precisa saber quantas variáveis existem: o tempo entra por rotação (RoPE) e a variável por um viés binário, um valor se o par é da mesma variável e outro se não é. O token mascarado da carga consulta o próprio passado, mas também temperatura e radiação.',
     live:R => `\\text{massa de atenção do alvo}:\\;\\text{carga }${tn(R.share[0], 2)},\\;\\text{temperatura }${tn(R.share[1], 2)},\\;\\text{solar }${tn(R.share[2], 2)}`},
    {t:'Mistura por EM', d:'t · normal · log-normal', cap:'A saída não é um número, e sim os parâmetros de uma mistura. Aqui os pesos e as escalas são ajustados por EM sobre os resíduos padronizados do treino: a t de Student cobre as caudas pesadas, a normal o miolo, a log-normal a assimetria.',
     live:R => `w=(${R.w.map(v => tn(v, 2)).join(',\\,')}),\\;\\;s_t=${tn(R.sT, 2)},\\;s_N=${tn(R.sN, 2)}\\quad\\text{curtose dos resíduos}=${tn(R.kurt, 1)}`},
    {t:'Previsão probabilística', d:'quantis da mistura', cap:'Os quantis saem da CDF da mistura, reescalados por horizonte. O leque P10–P90 deveria conter cerca de 80% das horas de teste; o ponto central compara-se com o sazonal ingênuo em 5 origens diárias fora da amostra.',
     live:R => `\\text{P10}=${tn(R.zq.p10, 2)}σ_h,\\;\\text{P90}=+${tn(R.zq.p90, 2)}σ_h:\\;\\text{cobertura}=${tn(100 * R.cov, 0)}\\%\\;(${R.cn}\\text{ h}),\\;\\text{MAE}=${tn(R.mae, 2)}\\;\\text{vs }${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE (5 origens)}=${tn(R.mae, 2)}\\;\\text{vs sazonal }${tn(R.maeN, 2)}\\quad\\text{cobertura P10–P90}=${tn(100 * R.cov, 0)}\\%`,
  formula:[
    [[0, 'P=f(\\text{freq.}),\\;p_{n,i}\\in\\mathbb R^{P}'], '\\;\\to\\;', [1, 'e_{n,i}=W p_{n,i}+v_n'], '\\;\\to\\;', [2, 'S_{ij}=\\tfrac{(R_{t_i}q_i)^{\\top}(R_{t_j}k_j)}{\\sqrt d}+b\\,[n_i=n_j]']],
    [[3, 'p(y)=\\textstyle\\sum_c w_c\\,f_c(y;\\theta_c),\\;\\;f_c\\in\\{t_\\nu,\\mathcal N,\\text{LN}\\}'], '\\;\\to\\;', [4, '\\hat y_{q}=F^{-1}(q)']]
  ],
  diagram(K, R){
    const L = R.L, T = R.T, nm = ['carga líquida', 'temperatura', 'solar'], P = R.P, NPt = R.NPt;
    const lanes = [0, 1, 2].map(n => { const y0 = 30 + n * 66, w = R.Vs[n].slice(T - R.Lc, T);
      return `${K.txt(14, y0 - 5, nm[n], {c:'t1', a:'start', s:0, n})}
        ${K.box({x:8, y:y0, w:186, h:44, s:0, n, badge:n === 0})}
        ${K.spark({x:12, y:y0 + 4, w:160, h:36, data:w, s:0, n})}
        ${Array.from({length:NPt - 1}, (_, i) => K.line(f1(12 + 160 * (i + 1) / NPt), y0 + 4, f1(12 + 160 * (i + 1) / NPt), y0 + 40, {s:0, c:'dsh'})).join('')}
        <rect class="rc" x="174" y="${y0 + 6}" width="16" height="32" rx="3" ${at({s:0, n, hot:[0], style:'fill:#fff;stroke-dasharray:3 2'})}/>`; }).join('');
    const strip = Array.from({length:30}, (_, j) => { const n = Math.floor(j / 10), i = j % 10, x = 214 + j * 15.4;
      return i < NPt ? K.rect(f1(x), 36, 12, 14, {s:1, n, hot:[1], rx:2, c:'solid'}) : `<rect class="rc" x="${f1(x)}" y="36" width="12" height="14" rx="2" ${at({s:1, n, hot:[1], style:'fill:#fff;stroke-dasharray:2 1.5'})}/>`; }).join('');
    const Amax = Math.max(...R.Am.flat()), Aq = R.Am.map(r => r.map(v => Math.sqrt(v / Amax)));
    const zs = Array.from({length:121}, (_, i) => -4 + i / 15), comp = [x => R.w[0] * dT(x, R.sT, 3), x => R.w[1] * dN(x, R.sN), x => R.w[2] * dLN(x, R.sh, R.lnMu, R.lnS)];
    const pmax = Math.max(...zs.map(R.pdf)), db = {x:500, y:84, w:168, h:62, lo:0, hi:pmax * 1.05};
    const tail = R.Vs[0].slice(T - 48, T), all = [...tail, ...L.lo, ...L.hi, ...L.tst], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
    const fb = {x:500, y:206, w:168, h:68, lo, hi}, cut = fb.x + fb.w * 48 / 71;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    return `
      ${lanes}
      ${K.edge([[194, 52], [206, 52], [206, 43], [212, 43]], {s:1})}
      ${K.txt(444, 24, '30 tokens: variável × patch (máscaras tracejadas)', {c:'tm', s:1, n:1, hot:[1]})}
      ${strip}
      ${K.edge([[340, 50], [340, 70]], {s:2})}
      ${K.plate({x:206, y:70, w:274, h:220, label:'atenção any-variate', s:2})}
      ${K.txt(343, 100, 'consulta: patch mascarado da carga', {c:'tm', s:2, n:2, hot:[2]})}
      ${['carga', 'temp.', 'solar'].map((t, n) => K.txt(250, 126 + n * 34, t, {c:'tm', a:'end', s:2, n})).join('')}
      ${hm({x:256, y:110, w:210, h:102, M:Aq, s:2, n:2, gap:2})}
      ${K.txt(361, 226, 'patch 1 … 9 · máscara', {c:'tm', s:2})}
      ${K.box({x:216, y:240, w:118, h:38, s:2, n:2, badge:false})}${K.txt(275, 256, 'viés binário', {c:'t2', s:2})}${K.txt(275, 270, 'mesma variável?', {c:'tm', s:2})}
      ${K.box({x:350, y:240, w:118, h:38, s:2, n:2, badge:false})}${K.txt(409, 256, 'RoPE', {c:'t2', s:2})}${K.txt(409, 270, 'posição no tempo', {c:'tm', s:2})}
      ${K.edge([[480, 160], [490, 160], [490, 116], [496, 116]], {s:3})}
      ${K.txt(584, 72, 'mistura · EM', {c:'t2', s:3, n:3, hot:[3]})}
      ${K.box({x:496, y:78, w:176, h:76, s:3, n:3})}
      ${comp.map((f, c) => K.curve(K.sv(zs.map(f), db), {s:3, n:[3, 0, 5][c], c:'thin', hot:[3]})).join('')}
      ${K.curve(K.sv(zs.map(R.pdf), db), {s:3, n:3})}
      ${K.txt(584, 168, `t ${nf(R.w[0], 2)} · N ${nf(R.w[1], 2)} · LN ${nf(R.w[2], 2)}`, {c:'tm', s:3})}
      ${K.edge([[584, 174], [584, 198]], {s:4})}
      ${K.box({x:496, y:198, w:176, h:84, s:4, n:4})}
      ${fan(L.lo, L.hi, hb, {s:4, n:4})}
      ${K.spark({...tb, data:tail, s:4, n:0, hot:[]})}
      ${dotsD(L.tst, hb, {s:4, n:0, r:1.3})}
      ${K.curve(K.sv(L.pt, hb), {s:4, n:4})}
      ${K.line(f1(cut), 200, f1(cut), 280, {s:4, c:'dsh'})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 96, L = R.L;
    return {
      W:520, H:300, x:[x0 - .5, T + 23.5], xlabel:'hora',
      xticks:[[x0, '−96 h'], [T - 64, '−64'], [T - 32, '−32'], [T, 'origem'], [T + 23, '+24']],
      panels:[
        {h:.6, ylabel:'carga líquida (MW)', layers:[
          {type:'line', data:R.Vs[0].slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'vline', x:T - 32.5, s:0, c:'dsh'}, {type:'vline', x:T - 64.5, s:0, c:'dsh'}, {type:'vline', x:T - .5, s:0, c:'dsh'},
          {type:'text', x:T - 48, y:Math.min(...R.Vs[0].slice(x0, T)) + .5, text:'1 patch = 1 token', s:1, n:1},
          {type:'band', lo:L.q25, hi:L.q75, x0:T, s:3, n:3, label:'P25–P75'},
          {type:'band', lo:L.lo, hi:L.hi, x0:T, s:4, n:4, label:'P10–P90'},
          {type:'line', data:L.nvv, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal'},
          {type:'dots', data:L.tst, x0:T, s:4, c:'obs', r:2, label:'real'},
          {type:'line', data:L.pt, x0:T, s:3, n:3, w:2.2, label:'centro', hot:[3, 4]},
          {type:'scan', data:L.pt, x0:T, s:4, n:4}
        ]},
        {h:.4, y:[0, 1], noGrid:true, layers:[
          {type:'heat', M:R.Am.map(r => r.map(v => Math.sqrt(v))), min:0, rowLbl:['carga', 'temp.', 'solar'], colLbl:['1', '2', '3', '4', '5', '6', '7', '8', '9', 'm'], s:2, n:2, hot:[2]}
        ]}
      ],
      readouts:[
        {label:'atenção · outras var.', v:R.share[1] + R.share[2], dec:2, s:2, n:2},
        {label:'peso t de Student', v:R.w[0], dec:2, s:3, n:3},
        {label:'cobertura', v:100 * R.cov, dec:0, suf:'%', s:4, n:4},
        {label:'MAE', v:R.mae, dec:2, s:4, n:4}
      ]
    };
  }
});

/* ===================================================================
   Lag-Llama — tokens de lags, decoder LLaMA, saída t de Student
   =================================================================== */
const rmsn = v => { const s = Math.sqrt(M.mean(v.map(u => u * u)) + 1e-6); return v.map(u => u / s); };
const silu = z => z / (1 + Math.exp(-z));
function tSample(r, nu){ let c = 0; for (let i = 0; i < nu; i++){ const g = M.randn(r); c += g * g; } return M.randn(r) / Math.sqrt(c / nu); }

LAB.add({
  id:'lagllama', ord:40, tipo:'fund', fam:'fm', apps:['energia','demanda','escala'], topics:['lagllama_timegpt','ts_pretraining','zero_shot'],
  name:'Lag-Llama — lags, pré-treino e zero-shot',
  title:'Tokens feitos de lags e covariáveis de data, decoder estilo LLaMA, saída t de Student; zero-shot contra fine-tuning',
  oque:'O **Lag-Llama** (Rasul et al., 2023) monta cada token com os **valores defasados** da série (lags 1, 2, 3, 24, 48, 168…), covariáveis de **data** e estatísticas de escala, e o passa por um decoder no estilo **LLaMA** (RMSNorm, atenção causal, SwiGLU). A saída são os parâmetros de uma **t de Student**. Pré-treinado em muitas séries, prevê séries novas sem treino (**zero-shot**) ou depois de um ajuste curto (**fine-tuning**).',
  quando:'Muitas séries curtas ou recém-criadas (lojas novas, sensores novos) em que treinar do zero não dá; como ponto de partida probabilístico que melhora com poucos dias de ajuste. O mesmo raciocínio vale para TimeGPT e afins.',
  limite:'O zero-shot depende de o corpus de pré-treino conter padrões parecidos; numa tipologia nova ele pode perder do sazonal ingênuo. Os lags fixos limitam as sazonalidades que o modelo enxerga.',
  exec:'hibrida',
  execNote:'Calculado aqui: os <b>tokens de lags</b> (1, 2, 3, 24, 48, 168) com escala robusta (mediana e IQR) e calendário, o <b>decoder</b> (RMSNorm, atenção causal sobre 16 tokens, SwiGLU) com pesos <b>fixos</b> sorteados, a <b>cabeça t de Student</b> (μ por ridge, σ log-linear, ν por máxima verossimilhança em grade), o <b>pré-treino</b> da cabeça num corpus sintético (duas cargas da mesma família com outras sementes, uma carga comercial e uma temperatura), o <b>zero-shot</b>, o <b>fine-tuning</b> com 7 dias do alvo (ridge puxado para os pesos pré-treinados), a cabeça treinada só com esses 7 dias e 40 trajetórias amostradas. A cabeça lê u e, por um atalho, os lags do último token. Erros: média de 5 origens diárias fora da amostra. Nada vem do checkpoint do Lag-Llama.',
  summary:'Neste exemplo, sem ver a série-alvo, a cabeça pré-treinada já erra menos que o sazonal ingênuo (zero-shot); o resultado depende do corpus, e um corpus menos parecido piora o zero-shot. Com 7 dias do alvo, ajustar a partir dos pesos pré-treinados ou treinar a cabeça do zero dá erros próximos: o pré-treino vale mais justamente quando quase não há dados.',
  run(){
    const lags = [1, 2, 3, 24, 48, 168], W = 16, H = 24, NO = 5, Dm = lags.length + 5;
    const Nt = 24 * 42, tgt = LAB.cargaHoraria(Nt, 77), T0 = Nt - H * NO, T = Nt - H, ftDays = 7;
    const corpus = [LAB.cargaHoraria(1400, 101), LAB.cargaHoraria(1400, 102), cincoSeries(1400, 9)[1], cincoSeries(1400, 21)[3]];
    const r = M.rng(43), Wq = rmat(r, Dm, Dm, 1 / Math.sqrt(Dm)), Wk = rmat(r, Dm, Dm, 1 / Math.sqrt(Dm)), Wv = rmat(r, Dm, Dm, 1 / Math.sqrt(Dm));
    const G1 = rmat(r, 2 * Dm, Dm, .8 / Math.sqrt(Dm)), G3 = rmat(r, 2 * Dm, Dm, .8 / Math.sqrt(Dm)), G2 = rmat(r, Dm, 2 * Dm, .8 / Math.sqrt(2 * Dm));
    const robust = (s, t) => { const w = s.slice(t - 168, t).slice().sort((a, b) => a - b); return {med:w[84], iqr:(w[126] - w[42]) || 1}; };
    const token = (s, t, sc) => [...lags.map(l => (s[t - l] - sc.med) / sc.iqr), ...hcyc(t, 24), ...hcyc(t, 168), Math.log(sc.iqr) / 4];
    /* bloco LLaMA para o último token de uma janela de W tokens */
    const block = toks => { const nt = toks.map(rmsn), q = mv(Wq, nt[nt.length - 1]), K = nt.map(x => mv(Wk, x)), V = nt.map(x => mv(Wv, x));
      const a = softmax(K.map(k => M.dot(q, k) / Math.sqrt(Dm))), o = Array(Dm).fill(0); a.forEach((w, j) => { for (let d = 0; d < Dm; d++) o[d] += w * V[j][d]; });
      const x1 = toks[toks.length - 1].map((v, d) => v + o[d]), n2 = rmsn(x1), g = mv(G1, n2).map(silu), u3 = mv(G3, n2), f = mv(G2, g.map((v, i) => v * u3[i]));
      return {u:x1.map((v, d) => v + f[d]), a}; };
    /* a cabeça lê u e, por uma conexão direta (skip), os lags do último token */
    const feat = toks => [1, ...block(toks).u, ...toks[toks.length - 1].slice(0, lags.length)];
    const rows = (s, from, to, step) => { const X = [], Y = []; for (let t = from; t < to; t += step){ const sc = robust(s, t - W + 1);
      const toks = Array.from({length:W}, (_, j) => token(s, t - W + 1 + j, sc)); X.push(feat(toks)); Y.push((s[t] - sc.med) / sc.iqr); } return {X, Y}; };
    /* pré-treino: cabeça μ por ridge no corpus */
    const PX = [], PY = []; corpus.forEach(s => { const d = rows(s, 168 + W + 8, s.length, 10); PX.push(...d.X); PY.push(...d.Y); });
    const b0 = M.ols(PX, PY, 1, true);
    const ftFrom = T0 - 24 * ftDays, FT = rows(tgt, ftFrom, T0, 1);
    const pull = (X, Y, prior, lam) => { const p = X[0].length, A = Array.from({length:p}, () => Array(p).fill(0)), c = Array(p).fill(0);
      X.forEach((x, i) => { for (let a = 0; a < p; a++){ c[a] += x[a] * Y[i]; for (let d = 0; d < p; d++) A[a][d] += x[a] * x[d]; } });
      for (let a = 0; a < p; a++){ A[a][a] += lam; c[a] += lam * prior[a]; } return M.solve(A, c); };
    const bFT = pull(FT.X, FT.Y, b0, 8), bSc = pull(FT.X, FT.Y, b0.map(() => 0), 8);
    /* σ log-linear e ν por grade, nos resíduos do ajuste */
    const res = FT.X.map((x, i) => FT.Y[i] - M.dot(bFT, x)), lg = res.map(v => Math.log(Math.abs(v) + 1e-3));
    const gS = M.ols(FT.X, lg, 4, true), sh = FT.X.map(x => Math.exp(M.dot(gS, x))), zz = res.map((v, i) => v / sh[i]);
    let best = null; for (const nu of [2.5, 3, 4, 6, 10, 30]) for (const k of [.6, .8, 1, 1.2, 1.5, 1.9, 2.4, 3, 3.8, 4.8]){ const ll = M.sum(zz.map(z => Math.log(dT(z, k, nu)))); if (!best || ll > best.ll) best = {nu, k, ll}; }
    /* previsão autorregressiva: média (determinística) e trajetórias amostradas */
    const fcast = (t0, b, S, rs) => { const sc = robust(tgt, t0 - W), out = [];
      const run1 = noise => { const s = tgt.slice(0, t0), mu = [];
        for (let h = 0; h < H; h++){ const t = t0 + h, toks = Array.from({length:W}, (_, j) => token(s, t - W + 1 + j, sc)), f = feat(toks), m = M.dot(b, f), sg = Math.exp(M.dot(gS, f)) * best.k;
          const v = m + (noise ? sg * tSample(rs, Math.round(best.nu) || 3) : 0); s.push(v * sc.iqr + sc.med); mu.push(m * sc.iqr + sc.med); }
        return s.slice(t0); };
      const mean = run1(false), paths = S ? Array.from({length:S}, () => run1(true)) : [];
      return {mean, paths}; };
    const rs = M.rng(5), ev = Array.from({length:NO}, (_, k) => { const t0 = T0 + 24 * k, tst = tgt.slice(t0, t0 + H), nv = tgt.slice(t0 - 24, t0);
      const z0 = fcast(t0, b0, 0).mean, ft = fcast(t0, bFT, k === NO - 1 ? 40 : 0, rs), sc0 = fcast(t0, bSc, 0).mean;
      return {t0, tst, nv, z0, ft, sc0, e0:M.mae(tst, z0), eF:M.mae(tst, ft.mean), eS:M.mae(tst, sc0), eN:M.mae(tst, nv)}; });
    const L = ev[NO - 1], P = L.ft.paths, q = [.1, .5, .9].map(p => Array.from({length:H}, (_, h) => M.quantile(P.map(x => x[h]), p)));
    const cov = M.mean(L.tst.map((v, h) => v >= q[0][h] && v <= q[2][h] ? 1 : 0));
    /* sensibilidade de μ(T+1) a cada lag (diferença finita no token final) */
    const scL = robust(tgt, T - W), toksL = Array.from({length:W}, (_, j) => token(tgt, T - W + 1 + j, scL)), base = M.dot(bFT, feat(toksL));
    const sens = lags.map((_, i) => { const tk = toksL.map(x => x.slice()); tk[W - 1][i] += .1; return (M.dot(bFT, feat(tk)) - base) / .1; });
    const attL = block(toksL).a;
    return {lags, W, H, Nt, T, T0, tgt, corpus, b0, bFT, bSc, best, gS, ev, L, q, cov, sens, attL, Dm, nPre:PX.length, nFT:FT.X.length, scL,
      mae0:M.mean(ev.map(e => e.e0)), maeF:M.mean(ev.map(e => e.eF)), maeS:M.mean(ev.map(e => e.eS)), maeN:M.mean(ev.map(e => e.eN)), dB:Math.sqrt(M.sum(bFT.map((v, i) => (v - b0[i]) ** 2)))};
  },
  steps:[
    {t:'Tokens de lags', d:'lags + data + escala', cap:'Em vez de patches, cada instante vira um token com os valores defasados que importam (1, 2 e 3 horas, 1 e 2 dias, 1 semana), divididos por uma escala robusta (mediana e intervalo interquartil da última semana), mais seno e cosseno da hora e do dia da semana e o log da escala.',
     live:R => `x_t=\\big[\\tfrac{y_{t-\\ell}-\\text{med}}{\\text{IQR}}\\big]_{\\ell\\in\\{${R.lags.join(',')}\\}}\\oplus\\text{data}\\oplus\\log\\text{IQR}\\in\\mathbb R^{${R.Dm}},\\;\\text{IQR}=${tn(R.scL.iqr, 1)}`},
    {t:'Decoder LLaMA', d:'RMSNorm · causal · SwiGLU', cap:'O bloco é o dos LLMs abertos: RMSNorm antes de cada subcamada, atenção causal sobre os 16 tokens mais recentes e FFN com SwiGLU, sempre com resíduo. Aqui os pesos do bloco são fixos (sorteados); só a cabeça será ajustada.',
     live:R => `h=x+\\text{Attn}(\\text{RMSNorm}(x)),\\;\\;u=h+W_2\\big(\\text{SiLU}(W_1\\bar h)\\odot W_3\\bar h\\big);\\;\\;\\max α=${tn(Math.max(...R.attL), 2)}`},
    {t:'Cabeça t de Student', d:'μ, σ, ν', cap:'A saída são os três parâmetros de uma t de Student: centro μ, escala σ (positiva, por exponencial) e graus de liberdade ν, que controlam as caudas. Aqui μ é linear em u, log σ também, e ν sai da máxima verossimilhança em uma grade.',
     live:R => `y_t\\sim t_{\\nu}(\\mu,\\sigma):\\;\\;\\nu=${tn(R.best.nu, 1)},\\;\\;\\sigma=e^{γ^{\\top}u}\\times${tn(R.best.k, 1)}`},
    {t:'Pré-treino e zero-shot', d:'outras séries, sem ver o alvo', cap:'A cabeça é ajustada num corpus de outras séries (outras cargas, uma série comercial e uma de temperatura) e aplicada direto à série-alvo, sem nenhum ajuste: é o zero-shot. Funciona porque os tokens são normalizados e os lags diários e semanais existem em qualquer série horária.',
     live:R => `\\beta_0:\\;${R.nPre}\\text{ janelas do corpus};\\quad\\text{MAE zero-shot}=${tn(R.mae0, 2)}\\;\\text{vs sazonal }${tn(R.maeN, 2)}`},
    {t:'Fine-tuning', d:'7 dias, puxado para $\\beta_0$', cap:'Com 7 dias do alvo, a cabeça é reajustada por ridge puxado para os pesos pré-treinados (penalidade em ‖β − β₀‖, não em ‖β‖). A previsão é autorregressiva: cada hora amostrada vira lag da seguinte; 40 trajetórias formam o leque. Compare com a mesma cabeça treinada só com os 7 dias.',
     live:R => `\\text{MAE (5 origens)}:\\;\\text{fine-tuning }${tn(R.maeF, 2)},\\;\\text{zero-shot }${tn(R.mae0, 2)},\\;\\text{só 7 dias }${tn(R.maeS, 2)},\\;\\text{sazonal }${tn(R.maeN, 2)}`}
  ],
  live:R => `\\text{MAE}:\\;\\text{fine-tuning }${tn(R.maeF, 2)}\\quad\\text{zero-shot }${tn(R.mae0, 2)}\\quad\\text{só 7 dias }${tn(R.maeS, 2)}\\quad\\text{sazonal }${tn(R.maeN, 2)}`,
  formula:[
    [[0, 'x_t=\\big[\\tfrac{y_{t-\\ell}-m}{s}\\big]_{\\ell\\in\\mathcal L}\\oplus c_t'], '\\;\\to\\;', [1, 'u_t=\\text{LLaMA}(x_{t-15:t})'], '\\;\\to\\;', [2, 'y_t\\sim t_{\\nu}\\big(\\mu(u_t),\\,\\sigma(u_t)\\big)']],
    [[3, '\\beta_0=\\arg\\min\\textstyle\\sum_{\\text{corpus}}\\ell'], '\\;\\to\\;', [4, '\\hat\\beta=\\arg\\min\\textstyle\\sum_{\\text{alvo}}\\ell+\\lambda\\|\\beta-\\beta_0\\|^2']]
  ],
  diagram(K, R){
    const T = R.T, ctx = R.tgt.slice(T - 192, T), sb = {x:12, y:30, w:236, h:62};
    const lx = l => f1(sb.x + sb.w * (192 - l) / 191);
    const tokV = (() => { const sc = R.scL, t = T; return [...R.lags.map(l => (R.tgt[t - l] - sc.med) / sc.iqr), ...hcyc(t, 24), ...hcyc(t, 168), Math.log(sc.iqr) / 4]; })();
    const tokM = [tokV.map(v => Math.min(1, Math.abs(v) / 1.5))];
    const causal = Array.from({length:16}, (_, i) => Array.from({length:16}, (_, j) => j > i ? null : .25 + .75 * Math.exp(-(i - j) / 4)));
    const zs = Array.from({length:101}, (_, i) => -5 + i / 10), tpdf = zs.map(z => dT(z, 1, R.best.nu)), npdf = zs.map(z => dN(z, 1));
    const db = {x:500, y:42, w:168, h:44, lo:0, hi:.42};
    const L = R.L, tail = R.tgt.slice(T - 48, T), all = [...tail, ...R.q[0], ...R.q[2], ...L.tst], lo = Math.min(...all) - 2, hi = Math.max(...all) + 2;
    const fb = {x:500, y:132, w:168, h:58, lo, hi}, cut = fb.x + fb.w * 48 / 71;
    const tb = {x:fb.x, y:fb.y, w:cut - fb.x, h:fb.h, lo, hi}, hb = {x:cut, y:fb.y, w:fb.x + fb.w - cut, h:fb.h, lo, hi};
    const cps = R.corpus.slice(0, 3).map((s, i) => `${K.box({x:8 + i * 82, y:226, w:76, h:44, s:3, n:3, badge:i === 0})}${K.spark({x:12 + i * 82, y:232, w:68, h:32, data:s.slice(0, 168), s:3, n:3})}`).join('');
    return `
      ${K.txt(130, 20, 'série-alvo · lags de $t$', {c:'t1', s:0})}
      ${K.box({x:8, y:26, w:244, h:70, s:0, n:0})}
      ${K.spark({...sb, data:ctx, s:0, n:0})}
      ${R.lags.map(l => K.line(lx(l), 30, lx(l), 92, {s:0, n:0, c:'dsh', hot:[0]})).join('')}
      ${[168, 48, 24].map(l => K.txt(lx(l), 106, '−' + l, {c:'tm', s:0, n:0, hot:[0]})).join('')}${K.txt(lx(1), 20, '−1…3', {c:'tm', a:'end', s:0, n:0, hot:[0]})}
      ${K.edge([[130, 110], [130, 124]], {s:0, flow:false})}
      ${K.box({x:8, y:124, w:244, h:26, s:0, n:0, badge:false})}
      ${hm({x:12, y:128, w:236, h:18, M:tokM, s:0, n:0, gap:2})}
      ${K.txt(77, 164, 'lags (6)', {c:'tm', s:0})}${K.txt(181, 164, 'data (4)', {c:'tm', s:0})}${K.txt(240, 164, 'IQR', {c:'tm', s:0})}
      ${K.edge([[252, 137], [270, 137]], {s:1})}
      ${K.plate({x:270, y:14, w:206, h:186, label:'decoder LLaMA · 16 tokens', s:1})}
      ${K.box({x:282, y:36, w:84, h:22, t:'RMSNorm', s:1, n:1, rx:5})}
      ${K.box({x:282, y:68, w:84, h:84, s:1, n:1, badge:false})}
      ${hm({x:288, y:74, w:72, h:72, M:causal, s:1, n:1, gap:.6})}
      ${K.txt(324, 166, 'atenção causal', {c:'tm', s:1})}
      ${K.edge([[366, 100], [380, 100], [380, 47], [411, 47]], {s:1})}
      ${K.op({x:422, y:47, r:11, t:'+', s:1, n:1})}
      ${K.edge([[422, 58], [422, 70]], {s:1})}
      ${K.box({x:378, y:70, w:88, h:22, t:'RMSNorm', s:1, n:1, badge:false, rx:5})}
      ${K.edge([[422, 92], [422, 102]], {s:1})}
      ${K.box({x:378, y:102, w:88, h:40, s:1, n:1, badge:false})}${K.txt(422, 119, 'SwiGLU', {c:'t2', s:1})}${K.txt(422, 133, 'SiLU ⊙ linear', {c:'tm', s:1})}
      ${K.edge([[422, 142], [422, 161]], {s:1})}
      ${K.op({x:422, y:172, r:11, t:'+', s:1, n:1})}
      ${K.edge([[433, 172], [480, 172], [480, 64], [494, 64]], {s:2, lbl:'$u_t$', lp:[458, 166]})}
      ${K.txt(584, 20, 'cabeça t de Student', {c:'t2', s:2, n:2, hot:[2]})}
      ${K.box({x:494, y:26, w:178, h:66, s:2, n:2})}
      ${K.curve(K.sv(npdf, db), {s:2, n:0, c:'thin dsh', hot:[]})}
      ${K.curve(K.sv(tpdf, db), {s:2, n:2})}
      ${K.txt(584, 104, `μ · σ · ν = ${nf(R.best.nu, 1)}`, {c:'tm', s:2, n:2, hot:[2]})}
      ${K.edge([[584, 108], [584, 126]], {s:4})}
      ${K.box({x:494, y:126, w:178, h:70, s:4, n:4})}
      ${fan(R.q[0], R.q[2], hb, {s:4, n:4})}
      ${K.spark({...tb, data:tail, s:4, n:0, hot:[]})}
      ${dotsD(L.tst, hb, {s:4, n:0, r:1.3})}
      ${K.curve(K.sv(L.z0, hb), {s:3, n:3, c:'thin', hot:[3]})}
      ${K.curve(K.sv(L.ft.mean, hb), {s:4, n:4})}
      ${K.line(f1(cut), 128, f1(cut), 194, {s:4, c:'dsh'})}
      ${K.txt(130, 218, 'corpus de pré-treino (outras séries)', {c:'t2', s:3, n:3, hot:[3]})}
      ${cps}
      ${K.edge([[254, 248], [270, 248]], {s:3})}
      ${K.box({x:270, y:226, w:96, h:44, s:3, n:3, badge:false})}${K.txt(318, 244, 'pré-treino', {c:'t2', s:3})}${K.txt(318, 259, '$β_0$ · zero-shot', {c:'tm', s:3})}
      ${K.edge([[366, 248], [386, 248]], {s:4})}
      ${K.box({x:386, y:220, w:136, h:56, s:4, n:4})}${K.txt(454, 240, 'fine-tuning · 7 dias', {c:'t2', s:4})}${K.txt(454, 256, '$λ‖β − β_0‖^2$', {c:'tm', s:4})}
      ${K.edge([[522, 248], [548, 248], [548, 196]], {s:4})}
      ${K.box({x:560, y:214, w:112, h:62, s:4, n:4, badge:false})}${K.txt(616, 232, `ajuste ${nf(R.maeF, 2)}`, {c:'t2', s:4})}${K.txt(616, 248, `zero-shot ${nf(R.mae0, 2)}`, {c:'tm', s:4})}${K.txt(616, 264, `sazonal ${nf(R.maeN, 2)}`, {c:'tm', s:4})}`;
  },
  chart(R){
    const T = R.T, x0 = T - 170, L = R.L, smax = Math.max(...R.sens.map(Math.abs)) || 1;
    return {
      W:520, H:300, x:[x0 - .5, T + 23.5], xlabel:'hora',
      xticks:[[T - 168, '−168'], [T - 120, '−120'], [T - 72, '−72'], [T - 24, '−24'], [T, 'origem'], [T + 23, '+24']],
      panels:[
        {h:.66, ylabel:'carga (MW)', layers:[
          {type:'line', data:R.tgt.slice(x0, T), x0, s:0, n:0, c:'obs', label:'observado'},
          {type:'vline', x:T - .5, s:0, c:'dsh'},
          {type:'line', data:L.z0, x0:T, s:3, n:3, w:1.6, dash:true, label:'zero-shot'},
          {type:'text', x:T - 84, y:Math.min(...R.tgt.slice(x0, T)) + 1, text:`saída: t de Student, ν = ${nf(R.best.nu, 1)}`, s:2, n:2},
          {type:'band', lo:R.q[0], hi:R.q[2], x0:T, s:4, n:4, label:'P10–P90'},
          {type:'line', data:L.nv, x0:T, s:4, n:0, dash:true, c:'ghost', col:'#5f6b77', label:'sazonal'},
          {type:'dots', data:L.tst, x0:T, s:4, c:'obs', r:1.8, label:'real'},
          {type:'line', data:L.ft.mean, x0:T, s:4, n:4, w:2.2, label:'fine-tuning', hot:[4]},
          {type:'scan', data:L.ft.mean, x0:T, s:4, n:4}
        ]},
        {h:.34, ylabel:'∂μ/∂lag', zero:true, layers:[
          ...R.lags.map((l, i) => ({type:'stems', data:[R.sens[i] / smax], x0:T - l, s:0, n:0, hot:[0], label:i ? null : 'sensibilidade de μ ao lag'})),
          {type:'bars', data:R.attL.map(v => v * 4), x0:T - R.W + 1, s:1, n:1, wf:.6, label:'atenção (×4)'}
        ]}
      ],
      readouts:[
        {label:'ν', v:R.best.nu, dec:1, s:2, n:2},
        {label:'MAE zero-shot', v:R.mae0, dec:2, s:3, n:3},
        {label:'MAE fine-tuning', v:R.maeF, dec:2, s:4, n:4},
        {label:'MAE sazonal', v:R.maeN, dec:2, s:4, n:0}
      ]
    };
  }
});

})();
