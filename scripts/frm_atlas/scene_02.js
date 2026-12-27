/* ================= Cena 2 · Da carteira à reta de mercado (FRM-5) ================= */
(function(){
'use strict';
const {nf, pc, sg, txt, line, f1, frame, axes, path, pt, dia4, lab} = FRM2.scenePieces, T = (pt, en) => ({pt, en}), tx = s => '\\text{' + s + '}', P2 = x => pc(x, 2), P1 = x => pc(x, 1);
const C = {as:'#4a6a86', co:'#7a5ca8', po:'#167d78', fr:'#1f5f99', ml:'#b06f12', be:'#a8326f', se:'#c4512d', gr:'#e6ebe9', ax:'#8b9ea2'}, A = ['#3f7fb5', '#d08a2e', '#7b7f3a'];
const NM = [T('Títulos','Bonds'), T('Ações','Stocks'), T('Commodities','Commodities')], AB = [T('Tít.','Bnd'), T('Aç.','Stk'), T('Com.','Com')], S = [.08, .18, .15], ONE = [1, 1, 1];
/* álgebra de matriz pequena */
const mv = (V, w) => V.map(r=>r.reduce((s, x, j)=>s + x * w[j], 0)), dot = (a, b) => a.reduce((s, x, i)=>s + x * b[i], 0), add = (a, b, k) => a.map((x, i)=>x + k * b[i]), unit = w => { const s = dot(w, ONE); return w.map(x=>x / s); };
function solve(V, b){ const M = V.map((r, i)=>[...r, b[i]]), n = b.length; for (let i = 0; i < n; i++){ let p = i; for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < n; j++) if (j !== i){ const f = M[j][i] / M[i][i]; for (let k = i; k <= n; k++) M[j][k] -= f * M[i][k]; } } return M.map((r, i)=>r[n] / r[i]); }
const cov = rho => { const K = [[1, rho, 0], [rho, 1, .3], [0, .3, 1]]; return {K, V:K.map((r, i)=>r.map((x, j)=>x * S[i] * S[j]))}; };
const tangent = (V, mu, rf) => unit(solve(V, mu.map(x=>x - rf)));
function compute(v){
 const w = [v.wb, v.ws, Math.max(0, 1 - v.wb - v.ws)], mu = [.05, v.ms, .06], {K, V} = cov(v.rho), Vw = mv(V, w), va = dot(w, Vw), sd = Math.sqrt(va), m = dot(w, mu);
 const i1 = solve(V, ONE), im = solve(V, mu), a = dot(ONE, i1), b = dot(ONE, im), d = dot(mu, im), D = a * d - b * b, fr = y => Math.sqrt((a * y * y - 2 * b * y + d) / D);
 const wT = tangent(V, mu, v.rf), VT = mv(V, wT), vT = dot(wT, VT), mT = dot(wT, mu), sT = Math.sqrt(vT), SR = (mT - v.rf) / sT, be = VT.map(x=>x / vT);
 const sens = Array.from({length:25}, (_, i)=>.06 + i * .0025).map(x=>({x, w:tangent(V, [.05, x, .06], v.rf)})), up = tangent(V, [.05, v.ms + .01, .06], v.rf);
 return {w, mu, K, V, sd, m, avg:dot(w, S), rc:w.map((x, i)=>x * Vw[i] / va), fr, mG:b / a, sG:1 / Math.sqrt(a), wT, mT, sT, SR, sr:(m - v.rf) / sd, be, bp:dot(w, be), sens, up, sF:fr(m), X:w[1], sML:v.rf + SR * sd};
}
const mix = (R, rho) => Array.from({length:31}, (_, i)=>{ const x = i / 30, y = 1 - x; return [Math.sqrt(y * y * S[0] ** 2 + x * x * S[1] ** 2 + 2 * x * y * rho * S[0] * S[1]), y * R.mu[0] + x * R.mu[1]]; });

/* ---------- gráfico ---------- */
const RR = {x0:0, x1:.22, y0:.02, y1:.125};
const front = R => { const p = []; for (let i = 0; i <= 60; i++){ const y = .02 + i * .105 / 60; p.push([R.fr(y), y]); } return p.filter(z=>z[0] < RR.x1); };
const pct = x => pc(x, 0);
const assets = (F, R, dim) => R.mu.map((y, i)=>(dim ? '<g opacity=".55">' : '') + pt(F, S[i], y, A[i], dim ? 5 : 7, dim ? '' : 'class="pop" style="--i:' + i * 3 + '"') + (dim ? '</g>' : '')).join('');
/* pontos legíveis por passo: passar o mouse e o teclado usam a mesma lista */
function items(c, w, h){
 const R = c.R, L = c.L, k = c.k;
 if (k === 2) return R.w.map((x, i)=>({x:(i + .5) / 3 * (w - 54) + 42, y:h / 2, t:T(L(NM[i]) + ': ' + P1(x) + ' do dinheiro · ' + P1(R.rc[i]) + ' do risco', L(NM[i]) + ': ' + P1(x) + ' of the money · ' + P1(R.rc[i]) + ' of the risk')}));
 if (k === 6){ const F = frame(w, h, {x0:.06, x1:.12, y0:0, y1:1}); return R.sens.map(z=>({x:F.X(z.x), y:h / 2, t:T('ações a ' + P2(z.x) + ' → ', 'stocks at ' + P2(z.x) + ' → ')[state.lang === 'en' ? 'en' : 'pt'] + z.w.map((q, i)=>L(NM[i]) + ' ' + P1(q)).join(' · '), v:z})); }
 const nm = (n, x, y, e = '') => T(n + ': ' + (k === 5 ? 'beta ' + nf(x, 2) : 'risco ' + P2(x)) + ' · retorno ' + P2(y) + e, n + ': ' + (k === 5 ? 'beta ' + nf(x, 2) : 'risk ' + P2(x)) + ' · return ' + P2(y) + e);
 const F = k === 5 ? frame(w, h, {x0:0, x1:2.4, y0:.02, y1:.125}) : frame(w, h, RR), xs = k === 5 ? R.be : S, o = R.mu.map((y, i)=>({x:F.X(xs[i]), y:F.Y(y), t:nm(L(NM[i]), xs[i], y)}));
 if (k >= 3) o.push({x:F.X(k === 5 ? R.bp : R.sd), y:F.Y(R.m), t:nm(tr('Sua carteira','Your portfolio'), k === 5 ? R.bp : R.sd, R.m, k === 4 ? ' · Sharpe ' + nf(R.sr, 3) : '')});
 if (k >= 4) o.push({x:F.X(k === 5 ? 1 : R.sT), y:F.Y(R.mT), t:nm(tr('Mercado M','Market M'), k === 5 ? 1 : R.sT, R.mT, k === 4 ? ' · Sharpe ' + nf(R.SR, 3) : '')});
 return o.sort((a, b)=>a.x - b.x);
}
function draw(c, w, h){
 const R = c.R, v = c.v, k = c.k, L = c.L, B = c.ref; let g = '';
 if (k === 2){ /* dinheiro × risco */
  const mx = Math.max(.6, ...R.w, ...R.rc, ...(B ? B.rc : [])) * 1.12, y0 = Math.min(0, ...R.rc, ...(B ? B.rc : [])), F = frame(w, h, {x0:0, x1:3, y0:y0 < -.005 ? -.2 : 0, y1:mx}), ys = [0, .2, .4, .6, .8, 1].filter(y=>y < mx), bw = Math.min(46, (F.r - F.l) / 3 * .33);
  g += ys.map(y=>line(F.l, F.Y(y), F.r, F.Y(y), y ? C.gr : C.ax, 1) + txt(F.l - 5, F.Y(y) + 4, pct(y), {a:'end', c:'s'})).join('');
  R.w.forEach((x, i)=>{ const cx = F.X(i + .5), bar = (z, dx, op, n) => { const a = Math.min(F.Y(z), F.Y(0)), hh = Math.abs(F.Y(z) - F.Y(0)); return '<rect class="gr" style="--i:' + (i * 4 + n) + '" x="' + f1(cx + dx) + '" y="' + f1(a) + '" width="' + f1(bw) + '" height="' + f1(hh) + '" rx="3" fill="' + A[i] + '" opacity="' + op + '"/>' + txt(cx + dx + bw / 2, a - 6, pct(z), {a:'middle', c:'b'}); };
   g += bar(x, -bw - 2, .38, 0) + bar(R.rc[i], 2, 1, 1) + (B ? line(cx + 1, F.Y(B.rc[i]), cx + bw + 6, F.Y(B.rc[i]), '#10283f', 2, 'stroke-dasharray="4 3"') : '') + txt(cx, F.b + 16, L(NM[i]), {a:'middle', c:'b'}); });
  return g + txt((F.l + F.r) / 2, F.b + 32, tr('claro: parte do dinheiro · cheio: parte do risco','light: share of the money · solid: share of the risk'), {a:'middle', c:'s'});
 }
 if (k === 6){ /* pesos da carteira tangente quando muda a previsão de ações */
  const all = R.sens.flatMap(z=>z.w), lo = Math.floor(Math.min(0, ...all) * 5) / 5, hi = Math.ceil(Math.max(...all) * 5) / 5, F = frame(w, h, {x0:.06, x1:.12, y0:lo, y1:hi, r:w - 60}), st = hi - lo > 1.3 ? .4 : .2, ys = []; for (let y = lo; y <= hi + 1e-9; y += st) ys.push(y);
  g += axes(F, [.06, .08, .1, .12], ys, pct, pct, tr('retorno que você prevê para ações','return you forecast for stocks'), tr('peso na carteira de maior Sharpe','weight in the highest-Sharpe portfolio')) + (lo < 0 ? line(F.l, F.Y(0), F.r, F.Y(0), C.ax, 1.2) : '');
  const x = v.ms, xu = Math.min(.12, x + .01); g += '<rect x="' + f1(F.X(x)) + '" y="' + F.t + '" width="' + f1(F.X(xu) - F.X(x)) + '" height="' + f1(F.b - F.t) + '" fill="' + C.se + '" opacity=".1"/>';
  const yL = R.sens[24].w.map((y, i)=>({i, y:F.Y(y)})).sort((a, b)=>a.y - b.y); for (let i = 1; i < 3; i++) yL[i].y = Math.max(yL[i].y, yL[i - 1].y + 15); for (let i = 1; i >= 0; i--) yL[i].y = Math.min(yL[i].y, yL[i + 1].y - 15);
  [0, 1, 2].forEach(i=>{ g += path(F, R.sens.map(z=>[z.x, z.w[i]]), A[i], 2.6, 'class="dw"'); if (B) g += path(F, B.sens.map(z=>[z.x, z.w[i]]), A[i], 1.4, 'stroke-dasharray=".02 .015" opacity=".8"'); });
  yL.forEach(z=>g += txt(F.r + 6, z.y + 4, L(AB[z.i]), {c:'b', f:A[z.i]})); g += line(F.X(x), F.t, F.X(x), F.b, '#10283f', 1.4) + [0, 1, 2].map(i=>pt(F, x, R.wT[i], A[i], 5)).join('');
  if (x < .12) g += txt(F.X(xu) + 4, F.t + 12, tr('+1 ponto','+1 point'), {c:'b', f:C.se, a:F.X(xu) > w - 120 ? 'end' : 'start'});
  if (c.cur !== null){ const z = R.sens[c.cur]; if (z) g += line(F.X(z.x), F.t, F.X(z.x), F.b, C.ax, 1, 'stroke-dasharray="3 3"') + z.w.map((q, i)=>pt(F, z.x, q, A[i], 4)).join(''); }
  return g;
 }
 if (k === 5){ /* SML */
  const F = frame(w, h, {x0:0, x1:2.4, y0:.02, y1:.125}), sm = x => v.rf + x * (R.mT - v.rf), xe = Math.min(2.4, (.125 - v.rf) / (R.mT - v.rf));
  g += axes(F, [0, .5, 1, 1.5, 2], [.02, .04, .06, .08, .1, .12], x=>nf(x, 1), pct, tr('beta: quanto acompanha o mercado','beta: how much it moves with the market'), tr('retorno esperado','expected return')) + path(F, [[0, v.rf], [xe, sm(xe)]], C.be, 2.6, 'class="dw"') + (B ? path(F, [[0, B.v.rf], [2.4, B.v.rf + 2.4 * (B.mT - B.v.rf)]].map(p=>[p[0], Math.min(.125, p[1])]), '#10283f', 1.4, 'stroke-dasharray=".02 .015"') : '');
  g += R.mu.map((y, i)=>line(F.X(R.be[i]), F.Y(y), F.X(R.be[i]), F.b, A[i], 1, 'stroke-dasharray="2 3"') + pt(F, R.be[i], y, A[i], 6.5) + lab(F, R.be[i], y, L(NM[i]) + ' β ' + nf(R.be[i], 2), A[i], {dy:i === 1 ? -9 : 17, dx:i === 1 ? -9 : 9, a:i === 1 ? 'end' : 'start'})).join('');
  return g + pt(F, 1, R.mT, C.ml, 6) + lab(F, 1, R.mT, 'M', C.ml, {dy:-9, dx:-4, a:'end'}) + dia4(F, R.bp, R.m, C.po, 7) + txt(F.X(0) + 8, F.Y(v.rf) + 14, 'rf ' + P1(v.rf), {c:'b', f:C.be}) + ring(c, w, h);
 }
 const F = frame(w, h, RR); g += axes(F, [0, .05, .1, .15, .2], [.02, .04, .06, .08, .1, .12], pct, pct, tr('risco: volatilidade ao ano','risk: annual volatility'), tr('retorno esperado','expected return'));
 if (k === 1){ g += path(F, mix(R, 1), C.ax, 1.6, 'stroke-dasharray=".025 .02"') + path(F, mix(R, v.rho), C.co, 3, 'class="dw"') + (B ? path(F, mix(B, B.v.rho), '#10283f', 1.5, 'stroke-dasharray=".02 .015"') : '');
  const q = mix(R, v.rho)[15], s1 = (S[0] + S[1]) / 2; g += line(F.X(q[0]), F.Y(q[1]), F.X(s1), F.Y(q[1]), C.co, 1.6) + dia4(F, q[0], q[1], C.co, 6) + txt(F.X(q[0]) - 10, F.Y(q[1]) + 4, tr('metade em cada','half in each'), {a:'end', c:'b', f:C.co}) + txt(F.X(s1) + 7, F.Y(q[1]) + 14, tr('se ρ fosse 1','if ρ were 1'), {c:'s'}); }
 if (k >= 3){ if (B) g += path(F, front(B), '#10283f', 1.4, 'stroke-dasharray=".02 .015"'); g += path(F, front(R), C.fr, 3, k === 3 ? 'class="dw"' : ''); }
 if (k === 4){ const xe = Math.min(.22, (.125 - v.rf) / R.SR); g += path(F, [[0, v.rf], [xe, v.rf + xe * R.SR]], C.ml, 2.8, 'class="dw"') + txt(F.X(0) + 5, F.Y(v.rf) + 15, 'rf ' + P1(v.rf), {c:'b', f:C.ml}) + pt(F, R.sT, R.mT, C.ml, 6.5) + lab(F, R.sT, R.mT, 'M', C.ml, {dx:-9, dy:-6, a:'end'}); }
 g += assets(F, R, k >= 3) + (k < 3 ? R.mu.map((y, i)=>lab(F, S[i], y, L(NM[i]), A[i], {dx:0, dy:i === 1 ? -13 : 21, a:'middle'})).join('') : '');
 if (k === 3){ const gap = R.sd - R.sF; if (gap > .0015) g += line(F.X(R.sF), F.Y(R.m), F.X(R.sd), F.Y(R.m), C.po, 2.4) + pt(F, R.sF, R.m, C.fr, 4.5); g += pt(F, R.sG, R.mG, C.fr, 5) + lab(F, R.sG, R.mG, tr('menor risco','least risk'), C.fr, {dx:-9, a:'end', dy:9}); }
 if (k >= 3){ if (B) g += dia4(F, B.sd, B.m, '#10283f', 5); g += dia4(F, R.sd, R.m, C.po, 8) + lab(F, R.sd, R.m, tr('sua carteira','your portfolio'), C.po, {dx:12, dy:k === 3 ? -6 : 15}); }
 return g + ring(c, w, h);
}
const ring = (c, w, h) => { if (c.cur === null) return ''; const z = items(c, w, h)[c.cur]; return z ? '<circle cx="' + f1(z.x) + '" cy="' + f1(z.y) + '" r="11" fill="none" stroke="#10283f" stroke-width="1.8"/>' : ''; };

/* ---------- diagrama técnico ---------- */
function dia(D, c){
 const R = c.R, v = c.v, L = c.L; let g = '';
 const sx = (x, X0, W) => X0 + x / .2 * W, sy = (y, Y0, H) => Y0 + H - (y - .025) / .09 * H, clip = (p, X0, W, Y0, H) => p.filter(z=>z[0] <= .2 && z[1] <= .115 && z[1] >= .025).map(z=>[sx(z[0], X0, W), sy(z[1], Y0, H)]), stack = (w, x, y, W, h, s) => { const pos = w.map(z=>Math.max(0, z)), t = dot(pos, ONE); let a = x; return pos.map((z, i)=>{ const b = z / t * W, r = D.rect(a, y, b - 1, h, {s, col:A[i], rx:1.5}) + (b > 27 ? D.txt(a + b / 2, y + h / 2 + 4, pct(w[i]), {c:'tw', s}) : ''); a += b; return r; }).join(''); };
 /* 1 · ativos */
 g += D.box({x:10, y:8, w:104, h:84, t:tr('ativos: $μ$ e $σ$','assets: $μ$, $σ$'), top:2, s:0, n:0}) + D.line(20, 84, 106, 84, {s:0}) + D.line(20, 28, 20, 84, {s:0}) + R.mu.map((y, i)=>D.dot(sx(S[i], 20, 84), sy(y, 28, 54), 4.6, {s:0, col:A[i]})).join('');
 /* 2 · covariância */
 g += D.edge([[62, 92], [62, 116]], {s:1, lbl:'$σ$', lp:[73, 107]}) + D.box({x:10, y:116, w:104, h:96, t:tr('correlações $ρ$','correlations $ρ$'), top:2, s:1, n:1, hot:[1, 3]}) + D.grid({x:20, y:136, cw:28.5, ch:23.5, gap:2, s:1, vals:R.K.map(r=>r.map(z=>z * .85)), fill:(i, j)=>R.K[i][j] < -.001 ? '#ba4b43' : C.co}) + R.K.map((r, i)=>r.map((z, j)=>D.txt(20 + j * 28.5 + 13.2, 136 + i * 23.5 + 15, nf(z, 1), {c:Math.abs(z) > .55 ? 'tw' : 't2', s:1})).join('')).join('');
 /* 3 · carteira e risco */
 g += D.box({x:10, y:240, w:104, h:74, t:tr('pesos $w$','weights $w$'), top:3, s:2, n:2, badge:false}) + stack(R.w, 18, 264, 89, 21, 2) + D.txt(62, 303, tr('tít. · aç. · com.','bnd · stk · com'), {s:2});
 g += D.edge([[114, 158], [162, 158]], {s:2, lbl:'$Σ$', lp:[128, 152]}) + D.edge([[114, 276], [138, 276], [138, 174], [162, 174]], {s:2, lbl:'$w$', lp:[128, 270]}) + D.box({x:162, y:126, w:112, h:64, t:tr('carteira','portfolio'), v:'σ ' + P2(R.sd), sub:tr('retorno ','return ') + P2(R.m), s:2, n:2});
 g += D.edge([[218, 190], [218, 222]], {s:2}) + D.box({x:162, y:222, w:112, h:92, t:tr('fatia do risco','share of risk'), top:2, s:2, n:2, badge:false}) + D.txt(170, 254, tr('dinheiro','money'), {a:'start', s:2}) + stack(R.w, 170, 257, 97, 14, 2) + D.txt(170, 285, tr('risco','risk'), {a:'start', s:2}) + stack(R.rc, 170, 288, 97, 17, 2);
 /* 4 · fronteira */
 const mini = (X0, s, big) => D.line(X0 + 8, 90, X0 + 104, 90, {s}) + D.line(X0 + 8, 27, X0 + 8, 90, {s}) + D.curve(clip(front(R), X0 + 8, 96, 28, 61), {s, col:C.fr, c:big ? 'thin' : ''}) + R.mu.map((y, i)=>D.dot(sx(S[i], X0 + 8, 96), sy(y, 28, 61), 3, {s, col:A[i]})).join('');
 g += D.edge([[114, 44], [162, 44]], {s:3, lbl:'$μ$', lp:[127, 38]}) + D.edge([[114, 134], [138, 134], [138, 74], [162, 74]], {s:3, lbl:'$Σ$', lp:[128, 106]}) + D.edge([[218, 126], [218, 100]], {s:3}) + D.box({x:162, y:8, w:112, h:92, t:tr('fronteira','frontier'), top:1, s:3, n:3}) + mini(162, 3) + D.dot(sx(Math.min(.2, R.sd), 170, 96), sy(Math.min(.115, R.m), 28, 61), 4.6, {s:3, col:C.po});
 /* 5 · mercado e reta */
 g += D.edge([[274, 54], [316, 54]], {s:4}) + D.box({x:444, y:20, w:68, h:29, s:4, hot:[4], c:'inp', rx:6}) + D.txt(451, 34, '$r_f$', {a:'start', c:'t1', s:4}) + D.txt(506, 34, P1(v.rf), {a:'end', c:'tb', s:4}) + D.gate({x:451, y:39, w:54, h:4, v:(v.rf - .01) / .025, s:4}) + D.edge([[444, 34.5], [428, 34.5]], {s:4}) + D.box({x:316, y:8, w:112, h:92, t:tr('reta e $M$','line and $M$'), top:1, s:4, n:4}) + mini(316, 4, 1);
 { const xe = Math.min(.2, (.115 - v.rf) / R.SR); g += D.curve(clip(Array.from({length:21}, (_, i)=>[xe * i / 20, v.rf + xe * i / 20 * R.SR]), 324, 96, 28, 61), {s:4}) + (R.sT < .2 && R.mT < .115 ? D.dot(sx(R.sT, 324, 96), sy(R.mT, 28, 61), 4.4, {s:4}) : ''); }
 g += D.box({x:444, y:62, w:68, h:38, t:'Sharpe', v:nf(R.SR, 2), s:4, n:4, badge:false, rx:6}) + D.edge([[428, 80], [444, 80]], {s:4});
 /* 6 · beta e SML */
 g += D.edge([[372, 100], [372, 126]], {s:5, lbl:'$M$', lp:[383, 117]}) + D.edge([[114, 204], [294, 204], [294, 158], [316, 158]], {s:5, lbl:'$Σ$', lp:[128, 200]}) + D.box({x:316, y:126, w:92, h:64, t:'beta $β$', v:nf(R.be[1], 2), sub:tr('das ações','of stocks'), s:5, n:5}) + D.edge([[408, 158], [434, 158]], {s:5}) + D.box({x:434, y:112, w:78, h:88, t:'SML', top:1, s:5, n:5, badge:false}) + D.line(442, 192, 505, 192, {s:5}) + D.curve([[442, sy(v.rf, 130, 60)], [505, Math.max(131, sy(v.rf + 2 * (R.mT - v.rf), 130, 60))]], {s:5}) + R.be.map((b, i)=>D.dot(442 + Math.max(0, Math.min(2.1, b)) / 2 * 63, Math.max(131, sy(R.mu[i], 130, 60)), 3.6, {s:5, col:A[i]})).join('');
 /* 7 · sensibilidade */
 const lo = Math.min(0, ...R.sens.flatMap(z=>z.w)), hi = Math.max(...R.sens.flatMap(z=>z.w)), sp = {x:326, y:250, w:176, h:56, lo, hi};
 g += D.edge([[421, 100], [421, 222]], {s:6, lbl:'$w_M$', lp:[409, 212]}) + D.box({x:316, y:222, w:196, h:92, t:tr('pesos de $M$ × previsão','weights of $M$ × forecast'), top:2, s:6, n:6}) + [0, 1, 2].map(i=>D.spark({...sp, data:R.sens.map(z=>z.w[i]), s:6, col:A[i]})).join('') + D.line(326 + (v.ms - .06) / .06 * 176, 246, 326 + (v.ms - .06) / .06 * 176, 308, {s:6, c:'on'});
 return g;
}
const top = R => R.rc.indexOf(Math.max(...R.rc));
FRM2.defScene('carteira-capm', {
 n:2, read:'FRM-5', lo:[1, 4, 6],
 title:T('Da carteira à reta de mercado', 'From a portfolio to the market line'),
 sub:T('Três ativos, seus pesos e uma correlação: quem carrega o risco e quanto ele deve render.', 'Three assets, your weights and one correlation: who carries the risk and what it should earn.'),
 prov:T('Calculado no navegador · premissas didáticas', 'Computed in the browser · teaching assumptions'),
 provT:T('Títulos 5% e 8% de volatilidade; ações com o retorno escolhido e 18%; commodities 6% e 15%. Correlações fixas: títulos–commodities 0; ações–commodities 0,3. A fronteira permite venda a descoberto.', 'Bonds 5% with 8% volatility; stocks with the chosen return and 18%; commodities 6% with 15%. Fixed correlations: bonds–commodities 0; stocks–commodities 0.3. The frontier allows short sales.'),
 col:[C.as, C.co, C.po, C.fr, C.ml, C.be, C.se],
 vars:[
  {id:'ws', sym:'w', name:T('peso em ações','stock weight'), min:0, max:1, step:.05, val:.4, fmt:pct},
  {id:'wb', sym:'w', name:T('peso em títulos','bond weight'), min:0, max:1, step:.05, val:.4, fmt:pct},
  {id:'rho', sym:'ρ', name:T('títulos × ações','bonds × stocks'), min:-.4, max:.5, step:.05, val:.2, fmt:x=>nf(x, 2)},
  {id:'ms', sym:'μ', name:T('retorno de ações','stock return'), min:.06, max:.12, step:.0025, val:.09, fmt:P2},
  {id:'rf', sym:'r<sub>f</sub>', name:T('taxa livre','risk-free rate'), min:.01, max:.035, step:.0025, val:.03, fmt:P2}],
 fix(v, id){ if (v.ws + v.wb > 1){ const o = id === 'ws' ? 'wb' : 'ws'; v[o] = Math.max(0, +(1 - v[id]).toFixed(4)); } },
 compute,
 cases:[{h:T('Base','Base'), v:{ws:.4, wb:.4, rho:.2, ms:.09, rf:.03}}, {h:T('60/40','60/40'), v:{ws:.6, wb:.4}}, {h:T('Correlação sobe','Correlation rises'), v:{rho:.5}}, {h:T('Igual a M','Same as M'), get v(){ return MV(); }}],
 dia:{w:520, h:322, draw:dia, alt:c=>T('Diagrama: retornos e correlações formam a matriz de covariância; com os pesos ela dá o risco da carteira, ' + P2(c.R.sd) + ', e a parte de cada ativo; a fronteira, a taxa livre e a carteira de mercado M dão a reta com Sharpe ' + nf(c.R.SR, 2) + '; a covariância com M dá o beta das ações, ' + nf(c.R.be[1], 2) + '; por fim, os pesos de M conforme a previsão.', 'Diagram: returns and correlations form the covariance matrix; with the weights it gives portfolio risk, ' + P2(c.R.sd) + ', and each asset’s share; the frontier, the risk-free rate and the market portfolio M give the line with Sharpe ' + nf(c.R.SR, 2) + '; covariance with M gives the beta of stocks, ' + nf(c.R.be[1], 2) + '; last, the weights of M as the forecast changes.')},
 steps:[
  {h:T('Ativos','Assets'), d:'$μ_i , σ_i$', p:'G', ctl:['ms'], cam:[0, 0, 280, 110], t:c=>T('Cada ativo é um ponto: quanto rende em média e quanto balança. Ações rendem mais (' + P1(c.R.mu[1]) + ') e balançam mais (18%). Olhando um de cada vez, risco maior parece ser só o preço do retorno maior.', 'Each asset is a point: what it earns on average and how much it swings. Stocks earn more (' + P1(c.R.mu[1]) + ') and swing more (18%). Seen one at a time, more risk looks like nothing but the price of more return.')},
  {h:T('Correlação','Correlation'), d:'$ρ σ_i σ_j$', p:'G', ctl:['rho'], cam:[0, 84, 290, 134], t:c=>T('Juntos, os ativos se compensam. Metade em títulos e metade em ações rende a média dos dois, mas balança **' + P1(mix(c.R, c.v.rho)[15][0]) + '** em vez de 13%. A curva roxa se afasta da reta porque as quedas não vêm juntas. É a diversificação: o risco cai e o retorno fica.', 'Together, assets offset each other. Half bonds and half stocks earns the average of the two but swings **' + P1(mix(c.R, c.v.rho)[15][0]) + '** instead of 13%. The purple curve bends away from the straight line because falls do not arrive together. That is diversification: risk drops, return stays.'),
   pred:{q:T('A correlação sobe para 0,5. O que muda na carteira?', 'Correlation rises to 0.5. What changes in the portfolio?'), o:[T('Só o risco','Only risk'), T('Só o retorno','Only return'), T('Os dois','Both')], a:0, why:T('O retorno é a média ponderada; a correlação só entra no risco.', 'Return is the weighted average; correlation only enters risk.'), then:a=>a.tween({rho:.5}, 1500)},
   enter:a=>{ a.hold.rho0 = a.v.rho; if (!a.asked()){ const r = a.v.rho; a.v.rho = Math.min(.5, r + .3); a.tween({rho:r}, 1500); } }, leave:a=>{ if (a.hold.rho0 !== undefined){ a.v.rho = a.hold.rho0; delete a.hold.rho0; } }},
  {h:T('Carteira','Portfolio'), d:'$σ_p^2 = w^T Σ w$', p:'G', ctl:['ws','wb','rho'], cam:[0, 118, 290, 204], t:c=>{ const i = top(c.R), n = c.L(NM[i]); return T('Os pesos dizem onde está o dinheiro; a covariância diz onde está o **risco**. ' + n + ': ' + pct(c.R.w[i]) + ' do dinheiro e **' + pct(c.R.rc[i]) + ' do risco**. Sem diversificação o risco seria ' + P1(c.R.avg) + '; a carteira tem ' + P1(c.R.sd) + '.', 'Weights say where the money is; covariance says where the **risk** is. ' + n + ': ' + pct(c.R.w[i]) + ' of the money and **' + pct(c.R.rc[i]) + ' of the risk**. With no diversification risk would be ' + P1(c.R.avg) + '; the portfolio has ' + P1(c.R.sd) + '.'); }},
  {h:T('Fronteira','Frontier'), d:T('menor $σ$ por $μ$','least $σ$ per $μ$'), p:'G', ctl:['ws','wb','rho'], cam:[120, 0, 180, 196], t:c=>{ const g = c.R.sd - c.R.sF; return T('Para cada retorno existe uma mistura de menor risco. Juntas elas formam a **fronteira**. ' + (g > .0015 ? 'Com os mesmos ' + P1(c.R.m) + ' de retorno daria para correr ' + P2(c.R.sF) + ' em vez de ' + P2(c.R.sd) + '.' : 'Sua carteira está praticamente em cima dela.') + ' Só interessa o trecho acima do ponto de menor risco: embaixo dele há outra carteira com o mesmo risco e mais retorno.', 'For each return there is a mix with the least risk. Together they form the **frontier**. ' + (g > .0015 ? 'With the same ' + P1(c.R.m) + ' return you could run ' + P2(c.R.sF) + ' instead of ' + P2(c.R.sd) + '.' : 'Your portfolio sits practically on it.') + ' Only the part above the least-risk point matters: below it, another portfolio has the same risk and more return.'); }},
  {h:T('Reta (CML)','Line (CML)'), d:T('maior Sharpe','highest Sharpe'), p:'G', ctl:['rf','ws','wb'], cam:[290, 0, 230, 110], t:c=>T('Com um ativo livre de risco, a melhor escolha vira uma reta: parte de $r_f$ e encosta na fronteira em **M**, a carteira de maior Sharpe (' + nf(c.R.SR, 3) + '). Todos combinam $r_f$ e M; o apetite só escolhe o ponto da reta. Sua carteira tem Sharpe ' + nf(c.R.sr, 3) + '. A **CML** usa o risco total e vale só para carteiras eficientes.', 'With a risk-free asset, the best choice becomes a line: it starts at $r_f$ and touches the frontier at **M**, the portfolio with the highest Sharpe (' + nf(c.R.SR, 3) + '). Everyone mixes $r_f$ and M; appetite only picks the point on the line. Your portfolio has a Sharpe of ' + nf(c.R.sr, 3) + '. The **CML** uses total risk and holds only for efficient portfolios.')},
  {h:T('Beta (SML)','Beta (SML)'), d:'$β_i = Cov / σ_M^2$', p:'G', ctl:['rho','ms'], cam:[290, 100, 230, 112], t:c=>T('Dentro de M, o que conta não é o balanço próprio do ativo e sim quanto ele **acompanha M**: o beta. Ações têm β ' + nf(c.R.be[1], 2) + ' e pedem ' + P2(c.R.mu[1]) + '. A **SML** vale para qualquer ativo. Os três caem exatamente na reta porque M foi calculada com estes retornos: é álgebra, não prova de que o CAPM funciona.', 'Inside M, what counts is not an asset’s own swing but how much it **moves with M**: beta. Stocks have β ' + nf(c.R.be[1], 2) + ' and require ' + P2(c.R.mu[1]) + '. The **SML** holds for any asset. All three fall exactly on the line because M was computed from these returns: that is algebra, not proof that the CAPM works.')},
  {h:T('Fragilidade','Sensitivity'), d:'$Δμ → Δw_M$', p:'G', ctl:['ms','rho','rf'], cam:[290, 200, 230, 122], t:c=>T('A fraqueza do método: **um ponto a mais** na previsão de ações leva o peso delas em M de ' + pct(c.R.wT[1]) + ' para **' + pct(c.R.up[1]) + '**. Ninguém prevê retorno com essa precisão. Por isso, na prática, usam-se limites, médias encolhidas e modelos como o Black–Litterman.', 'The method’s weak spot: **one more point** in the stock forecast takes their weight in M from ' + pct(c.R.wT[1]) + ' to **' + pct(c.R.up[1]) + '**. Nobody forecasts returns that precisely. That is why practice adds limits, shrunken means and models such as Black–Litterman.')}],
 formula:[
  [[0, 'μ_p = \\sum w_i μ_i'], [1, 'Cov_{ij} = ρ_{ij} σ_i σ_j'], [2, 'σ_p^2 = \\sum \\sum w_i w_j Cov_{ij}'], [2, 'RC_i = \\frac{w_i Cov(R_i, R_p)}{σ_p^2}'], [3, {pt:'σ_{min}(μ) = \\text{menor } σ_p \\text{ com } μ_p = μ', en:'σ_{min}(μ) = \\text{least } σ_p \\text{ with } μ_p = μ'}]],
  [[4, 'E(R_p) = r_f + \\frac{E(R_M) - r_f}{σ_M} σ_p'], [5, 'E(R_i) = r_f + β_i [E(R_M) - r_f]'], [6, {pt:'w_M \\text{ proporcional a } Σ^{-1}(μ - r_f)', en:'w_M \\text{ proportional to } Σ^{-1}(μ - r_f)'}]]],
 eqs:c=>{ const v = c.v, R = c.R; return [
  {s:0, num:'μ_p = ' + R.w.map((x, i)=>tx(pct(x)) + '·' + tx(P1(R.mu[i]))).join(' + ') + ' = ' + tx(P2(R.m))},
  {s:1, num:'Cov = ' + tx(nf(v.rho, 2)) + ' · ' + tx('8%') + ' · ' + tx('18%') + ' = ' + tx(nf(R.V[0][1], 5))},
  {s:2, num:'σ_p = \\sqrt{' + tx(nf(R.sd ** 2, 5)) + '} = ' + tx(P2(R.sd))},
  {s:3, num:'σ_{min}(' + tx(P1(R.m)) + ') = ' + tx(P2(R.sF)) + ' ≤ ' + tx(P2(R.sd))},
  {s:4, num:'\\frac{' + tx(P2(R.mT)) + ' - ' + tx(P2(v.rf)) + '}{' + tx(P2(R.sT)) + '} = ' + tx(nf(R.SR, 3))},
  {s:5, num:tx(P2(v.rf)) + ' + ' + tx(nf(R.be[1], 2)) + ' · ' + tx(P2(R.mT - v.rf)) + ' = ' + tx(P2(v.rf + R.be[1] * (R.mT - v.rf)))},
  {s:6, num:'Δw = ' + tx(pct(R.up[1])) + ' - ' + tx(pct(R.wT[1])) + ' = ' + tx(sg((R.up[1] - R.wT[1]) * 100, 0) + tr(' pontos',' points'))}]; },
 kpis:c=>{ const R = c.R, B = c.ref; return [
  {s:2, c:C.po, h:T('retorno','return'), val:P2(R.m), d:T('média ponderada pelos pesos','weighted average'), ref:B && P2(B.m)},
  {s:2, c:C.po, h:T('risco','risk'), val:P2(R.sd), d:T('volatilidade da carteira','portfolio volatility'), ref:B && P2(B.sd)},
  {s:4, c:C.ml, h:'Sharpe', val:nf(R.sr, 3), d:T('da sua carteira','of your portfolio'), ref:B && nf(B.sr, 3)},
  {s:5, c:C.be, h:'β', val:nf(R.bp, 2), d:T('da sua carteira contra M','of your portfolio against M'), ref:B && nf(B.bp, 2)}]; },
 cards:{what:T('A escolha de carteira pelo par risco e retorno (Markowitz) e o que ela implica para preços em equilíbrio (CAPM): só o risco que acompanha o mercado é remunerado.', 'Portfolio choice by risk and return (Markowitz) and what it implies for prices in equilibrium (CAPM): only the risk that moves with the market is rewarded.'),
  when:T('Para alocar entre classes, descobrir quem consome o orçamento de risco, comparar fundos pelo Sharpe e estimar o retorno exigido de um ativo pelo beta.', 'To allocate across classes, find who uses up the risk budget, compare funds by Sharpe and estimate the return an asset should earn from its beta.'),
  limit:T('Supõe um período, variância como medida de risco e as mesmas previsões para todos. Correlações sobem em crises, e os pesos ótimos reagem demais a erros nas médias.', 'It assumes one period, variance as the risk measure and the same forecasts for everyone. Correlations rise in crises, and optimal weights overreact to errors in the means.')},
 panels:[{id:'G', h:c=>[T('Cada ativo no plano risco × retorno','Each asset on the risk–return plane'), T('Títulos e ações: a curva da mistura','Bonds and stocks: the mixing curve'), T('Dinheiro × risco','Money × risk'), T('Fronteira de variância mínima','Minimum-variance frontier'), T('Reta do mercado de capitais (CML)','Capital market line (CML)'), T('Reta do mercado de títulos (SML)','Security market line (SML)'), T('Pesos de M conforme a previsão','Weights of M as the forecast changes')][c.k], hd:276, hm:280, draw,
  alt:c=>T('Carteira com retorno ' + P2(c.R.m) + ', risco ' + P2(c.R.sd) + ' e Sharpe ' + nf(c.R.sr, 3) + '; ações são ' + pct(c.R.w[1]) + ' do dinheiro e ' + pct(c.R.rc[1]) + ' do risco; mercado M com retorno ' + P2(c.R.mT) + ', risco ' + P2(c.R.sT) + '.', 'Portfolio with return ' + P2(c.R.m) + ', risk ' + P2(c.R.sd) + ' and Sharpe ' + nf(c.R.sr, 3) + '; stocks are ' + pct(c.R.w[1]) + ' of the money and ' + pct(c.R.rc[1]) + ' of the risk; market M with return ' + P2(c.R.mT) + ', risk ' + P2(c.R.sT) + '.'),
  hover:{from:0, at(c, x, w, h, y){ const z = items(c, w, h); let b = null, d = c.k === 2 || c.k === 6 ? 1e9 : 60; z.forEach((q, i)=>{ const e = c.k === 2 || c.k === 6 ? Math.abs(q.x - x) : Math.hypot(q.x - x, q.y - y); if (e < d){ d = e; b = i; } }); return b; },
   move:(c, i, s)=>{ const n = items(c, 420, 276).length; return Math.max(0, Math.min(n - 1, i === null ? 0 : i + s)); }, read:(c, i)=>{ const z = items(c, 420, 276)[i]; return z ? z.t : ''; }}}],
 table:c=>{ const R = c.R, B = c.ref, L = c.L, row = (h, a, b, f) => '<tr><td>' + esc(h) + '</td><td>' + f(a) + '</td>' + (B ? '<td>' + f(b) + '</td>' : '') + '</tr>';
  return '<div class="sc-tw"><table class="t-tab"><tr><th>' + esc(tr('Medida','Measure')) + '</th><th>' + esc(tr('Agora','Now')) + '</th>' + (B ? '<th>A</th>' : '') + '</tr>' + [[tr('Retorno da carteira','Portfolio return'), 'm', P2], [tr('Risco da carteira','Portfolio risk'), 'sd', P2], [tr('Menor risco com o mesmo retorno','Least risk with the same return'), 'sF', P2], ['Sharpe', 'sr', x=>nf(x, 3)], [tr('Beta contra M','Beta against M'), 'bp', x=>nf(x, 3)], [tr('Retorno de M','Return of M'), 'mT', P2], [tr('Risco de M','Risk of M'), 'sT', P2], [tr('Sharpe de M','Sharpe of M'), 'SR', x=>nf(x, 3)]].map(([h, k, f])=>row(h, R[k], B && B[k], f)).join('') + '</table>' +
   '<table class="t-tab"><tr><th>' + esc(tr('Ativo','Asset')) + '</th><th>μ</th><th>σ</th><th>' + esc(tr('Peso','Weight')) + '</th><th>' + esc(tr('Parte do risco','Share of risk')) + '</th><th>' + esc(tr('Peso em M','Weight in M')) + '</th><th>β</th></tr>' + NM.map((n, i)=>'<tr><td>' + esc(L(n)) + '</td><td>' + P2(R.mu[i]) + '</td><td>' + pct(S[i]) + '</td><td>' + P1(R.w[i]) + '</td><td>' + P1(R.rc[i]) + '</td><td>' + P1(R.wT[i]) + '</td><td>' + nf(R.be[i], 3) + '</td></tr>').join('') + '</table></div>'; }
});
/* caso "igual a M": usa a carteira tangente do momento, arredondada ao passo do controle e sem venda a descoberto */
function MV(){ const m = FRM2.live1 && FRM2.live1.R, w = m && m.wT ? m.wT.map(x=>Math.max(0, x)) : [.525, .302, .173], u = unit(w); return {wb:+u[0].toFixed(4), ws:+u[1].toFixed(4)}; }
})();
