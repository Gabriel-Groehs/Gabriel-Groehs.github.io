/* KIT: painéis técnicos do Atlas Quantitativo Bancário.
   KIT.lab({id, name, full, summary, panels:[{l:'TÍTULO', d:p=>svg}×6], steps, fm, charts, cards, refs}) monta um DL.model com seis painéis em
   percurso de serpente (1→2→3 em cima, 4→5→6 voltando por baixo); o painel i pertence ao passo i. Coordenadas de p são internas ao painel (272×214).
   p.t e p.k usam altura de projeto 214 (esticada até IH); p.T usa a coordenada crua, para textos presos a um eixo. p.ax({x0,x1,y0,y1,…}) cria um gráfico com escala própria: a.line, a.area, a.dots, a.bar, a.v, a.h, a.t. Todo número deve sair de contas do arquivo. */
(function(){
'use strict';
const KIT = window.KIT = {};
const milhar = (s, m, dec) => { const [i, r] = s.split('.'); return i.replace(/\B(?=(\d{3})+$)/g, m) + (r ? dec + r : ''); };   /* separa milhares só na parte inteira */
const f = KIT.f = (v, d = 2) => (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? '−' : '') + milhar(Math.abs(v).toFixed(d), '.', ',');
KIT.pc = (v, d = 1) => f(100 * v, d) + '%';
KIT.tx = (v, d = 2) => (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? '-' : '') + milhar(Math.abs(v).toFixed(d), '.', '{,}');
KIT.tp = (v, d = 1) => KIT.tx(100 * v, d) + '\\%';
/* estatística */
const erfc = x => { const z = Math.abs(x), t = 1 / (1 + .5 * z), r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? r : 2 - r; };
const M = KIT.M = {
  phi:x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), Phi:x => .5 * erfc(-x / Math.SQRT2),
  inv(p){ let a = -10, b = 10; for (let i = 0; i < 80; i++){ const m = (a + b) / 2; M.Phi(m) < p ? a = m : b = m; } return (a + b) / 2; },
  lg(z){ const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5]; let y = z, s = 1.000000000190015; const t = z + 5.5 - (z + .5) * Math.log(z + 5.5); c.forEach(v => { s += v / ++y; }); return -t + Math.log(2.5066282746310005 * s / z); },
  beta:(x, a, b) => x <= 0 || x >= 1 ? 0 : Math.exp(M.lg(a + b) - M.lg(a) - M.lg(b) + (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)),
  sum:a => a.reduce((s, v) => s + v, 0), mean:a => M.sum(a) / a.length, v:a => { const m = M.mean(a); return M.sum(a.map(x => (x - m) ** 2)) / (a.length - 1); },
  q:(a, p) => { const s = [...a].sort((x, y) => x - y), h = (s.length - 1) * p, i = Math.floor(h); return s[i] + ((s[i + 1] ?? s[i]) - s[i]) * (h - i); },
  range:(n, g = i => i) => Array.from({length:n}, (_, i) => g(i)), grid:(a, b, n) => Array.from({length:n + 1}, (_, i) => a + (b - a) * i / n),
  mul:(A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0))), T:A => A[0].map((_, j) => A.map(r => r[j])),
  ols(X, y){ const Xt = M.T(X), iX = M.inv_m(M.mul(Xt, X)), b = M.mul(iX, M.mul(Xt, y.map(v => [v]))).map(v => v[0]), e = y.map((v, i) => v - M.dot(X[i], b)), s2 = M.sum(e.map(v => v * v)) / (y.length - b.length), my = M.mean(y); return {b, e, s2, iX, se:iX.map((r, i) => Math.sqrt(r[i] * s2)), R2:1 - M.sum(e.map(v => v * v)) / M.sum(y.map(v => (v - my) ** 2))}; },
  dot:(a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }, sig:z => 1 / (1 + Math.exp(-z)),
  /* logit por Newton; aceita y fracionário (quase-verossimilhança). hc = erro-padrão robusto */
  logit(X, y, it = 30){ const k = X[0].length; let b = Array(k).fill(0), H; for (let t = 0; t < it; t++){ const p = X.map(x => M.sig(M.dot(x, b))); H = M.range(k, i => M.range(k, j => M.sum(X.map((x, n) => x[i] * x[j] * p[n] * (1 - p[n]))))); const g = M.range(k, i => M.sum(X.map((x, n) => x[i] * (y[n] - p[n])))), d = M.mul(M.inv_m(H), g.map(v => [v])); b = b.map((v, i) => v + d[i][0]); } const iH = M.inv_m(H), p = X.map(x => M.sig(M.dot(x, b))), me = M.range(k, i => M.range(k, j => M.sum(X.map((x, n) => x[i] * x[j] * (y[n] - p[n]) ** 2)))), V = M.mul(M.mul(iH, me), iH); return {b, p, se:iH.map((r, i) => Math.sqrt(r[i])), hc:V.map((r, i) => Math.sqrt(r[i]))}; },
  /* Cox (empates por Breslow) por Newton; devolve também o risco de base acumulado H0(t) */
  cox(X, t, d, it = 15){ const k = X[0].length, o = M.range(t.length).sort((a, b) => t[b] - t[a]); let b = Array(k).fill(0), H, ll; const pas = grad => { let s0 = 0, i = 0; const s1 = Array(k).fill(0), s2 = M.range(k, () => Array(k).fill(0)), g = Array(k).fill(0); H = M.range(k, () => Array(k).fill(0)); ll = 0; const h0 = []; while (i < o.length){ const T = t[o[i]]; let j = i, nd = 0; while (j < o.length && t[o[j]] === T){ const x = X[o[j]], w = Math.exp(M.dot(x, b)); s0 += w; for (let p = 0; p < k; p++){ s1[p] += w * x[p]; for (let q = 0; q < k; q++) s2[p][q] += w * x[p] * x[q]; } if (d[o[j]]){ nd++; ll += M.dot(x, b); for (let p = 0; p < k; p++) g[p] += x[p]; } j++; } if (nd){ ll -= nd * Math.log(s0); h0.push([T, nd / s0]); for (let p = 0; p < k; p++){ g[p] -= nd * s1[p] / s0; for (let q = 0; q < k; q++) H[p][q] += nd * (s2[p][q] / s0 - s1[p] * s1[q] / s0 / s0); } } i = j; } return {g, h0}; }; for (let n = 0; n < it; n++){ const {g} = pas(); const s = M.mul(M.inv_m(H), g.map(v => [v])); b = b.map((v, i) => v + s[i][0]); } const {h0} = pas(); h0.reverse(); let c = 0; const cum = h0.map(q => [q[0], c += q[1]]); return {b, ll, se:M.inv_m(H).map((r, i) => Math.sqrt(r[i])), H0:T => { let v = 0; for (const q of cum) if (q[0] <= T) v = q[1]; return v; }}; },
  cidx(F, t, d){ let c = 0, n = 0; for (let i = 0; i < t.length; i++) if (d[i]) for (let j = 0; j < t.length; j++) if (t[j] > t[i]){ n++; c += F[i] > F[j] ? 1 : F[i] === F[j] ? .5 : 0; } return c / n; },
  nm(fn, x0, st = .3, it = 400){ let P = [x0, ...x0.map((_, i) => x0.map((v, j) => j === i ? v + (Array.isArray(st) ? st[i] : st) : v))].map(x => [x, fn(x)]); const mix = (a, b, w) => a.map((v, i) => v + w * (b[i] - v)); for (let n = 0; n < it; n++){ P.sort((a, b) => a[1] - b[1]); const L = P[P.length - 1], c = x0.map((_, i) => M.mean(P.slice(0, -1).map(p => p[0][i]))), t = w => { const x = mix(c, L[0], w); return [x, fn(x)]; }, r = t(-1); if (r[1] < P[0][1]){ const e = t(-2); P[P.length - 1] = e[1] < r[1] ? e : r; } else if (r[1] < P[P.length - 2][1]) P[P.length - 1] = r; else { const k = t(.5); if (k[1] < L[1]) P[P.length - 1] = k; else P = P.map((p, i) => i ? (x => [x, fn(x)])(mix(P[0][0], p[0], .5)) : p); } } P.sort((a, b) => a[1] - b[1]); return {x:P[0][0], f:P[0][1]}; },
  softmax:a => { const m = Math.max(...a), e = a.map(v => Math.exp(v - m)), s = M.sum(e); return e.map(v => v / s); },
  hist:(a, lo, hi, n) => { const h = Array(n).fill(0); a.forEach(v => { const i = Math.floor((v - lo) / (hi - lo) * n); if (i >= 0 && i < n) h[i]++; }); return h.map(v => v / a.length); },
  inv_m(A){ const n = A.length, a = A.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]); for (let c = 0; c < n; c++){ let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; a[c] = a[c].map(v => v / d); for (let r = 0; r < n; r++) if (r !== c){ const k = a[r][c]; a[r] = a[r].map((v, j) => v - k * a[c][j]); } } return a.map(r => r.slice(n)); }
};
KIT.rng = seed => { const r = DL.util.rng(seed); for (let i = 0; i < 8; i++) r(); return {u:r, n:() => DL.util.gauss(r)}; };

const IW = 272, IH = 246, SY = IH / 214, GRAY = KIT.gray = '#6f7d8f', GOLD = KIT.gold = '#b8902f';
/* mesmos eixos para todos os mini-gráficos */
function panel(D, i, ox, oy){
  const p = {D, s:i, w:IW, h:IH, col:DL.hue(i)}, at = D.dat({s:i, n:i, hot:[]});
  p.g = svg => `<g class="gr" ${at}>${svg}</g>`;
  p.T = (x, y, t, o = {}) => D.txt(ox + x, oy + y, t, Object.assign({c:'t2', s:i, n:i, size:11, a:'start'}, o));
  p.t = (x, y, t, o) => p.T(x, y * SY, t, o);
  p.k = (x, y, t, o = {}) => p.t(x, y, t, Object.assign({c:'tmb', size:Math.min(11.5, (IW - x) / (.605 * String(t).replace(/<[^>]+>/g, '').length)), hot:[i]}, o));   /* conclusão do painel */
  p.rect = (x, y, w, h, o = {}) => p.g(`<rect x="${(ox + x).toFixed(1)}" y="${(oy + y).toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="${o.rx ?? 1.5}" fill="${o.col || 'var(--bc)'}" fill-opacity="${o.op ?? .85}"${o.st ? ` stroke="${o.st}" stroke-width="1.2"` : ''}/>`);
  p.line = (pts, o = {}) => D.curve('M' + pts.map(q => (ox + q[0]).toFixed(1) + ' ' + (oy + q[1]).toFixed(1)).join('L'), Object.assign({s:i, n:i}, o, o.dash ? {c:'dash'} : {}));
  p.dot = (x, y, o = {}) => p.g(`<circle cx="${(ox + x).toFixed(1)}" cy="${(oy + y).toFixed(1)}" r="${o.r || 3}" fill="${o.fill || o.col || 'var(--bc)'}" fill-opacity="${o.op ?? 1}"${o.st ? ` stroke="${o.st}" stroke-width="1.4"` : ''}/>`);
  /* matriz com valores: x,y em pixels crus. o.max define a cor cheia; negativos em vermelho */
  p.heat = (x, y, A, o = {}) => { const cw = o.cw || 34, ch = o.ch || 22, mx = o.max || Math.max(...A.flat().map(Math.abs)) || 1, fm = o.fmt || (v => f(v, 1));
    return p.g(A.map((r, i) => r.map((v, j) => v == null ? '' : `<rect x="${(ox + x + j * cw).toFixed(1)}" y="${(oy + y + i * ch).toFixed(1)}" width="${cw - 1.5}" height="${ch - 1.5}" rx="1.5" fill="${v < 0 ? '#b3434f' : o.col || 'var(--bc)'}" fill-opacity="${(.07 + .83 * Math.min(1, Math.abs(v) / mx)).toFixed(2)}"/>`).join('')).join(''))
      + (o.val === false ? '' : A.map((r, i) => r.map((v, j) => v == null ? '' : p.T(x + j * cw + cw / 2 - .7, y + i * ch + ch / 2 + 3.4, fm(v, i, j), {a:'middle', c:'tm', size:o.fs || 10, fill:Math.abs(v) / mx > .62 ? '#fff' : '#14202b'})).join('')).join(''))
      + (o.rows || []).map((t, i) => p.T(x - 5, y + i * ch + ch / 2 + 3.4, t, {a:'end', size:o.rs || 10})).join('') + (o.cols || []).map((t, j) => p.T(x + j * cw + cw / 2, y - 5, t, {a:'middle', size:o.cs || 10})).join(''); };
  p.box = (x, y, w, h, t, sub, o = {}) => p.g(`<rect x="${ox + x}" y="${oy + y}" width="${w}" height="${h}" rx="4" fill="${o.on ? 'var(--bc)' : '#fff'}" ${o.on ? '' : 'stroke="var(--bc)"'} stroke-width="1.5"${o.dash ? ' stroke-dasharray="4 3"' : ''}/>`) + p.T(x + w / 2, y + h / 2 + (sub ? -1.5 : 4), t, {a:'middle', c:'tmb', size:o.fs || 11, fill:o.on ? '#fff' : '#14202b'}) + (sub ? p.T(x + w / 2, y + h / 2 + 11, sub, {a:'middle', size:9.8, fill:o.on ? '#fff' : undefined}) : '');
  p.arr = (x1, y1, x2, y2, o = {}) => D.edge([[ox + x1, oy + y1], [ox + x2, oy + y2]], Object.assign({s:i, n:i, curve:o.curve, dash:o.dash, thick:o.thick, label:o.t, flow:o.flow ?? false}, o.lx != null ? {lx:ox + o.lx, ly:oy + o.ly} : {}));
  /* tabela: 1ª linha é o cabeçalho; cols = posições (à direita, menos a 1ª); hi = linhas em destaque */
  p.tab = (rows, o = {}) => rows.map((r, a) => r.map((c, b) => p.t((o.cols || [0, 100, 180, 262])[b], (o.y || 14) + a * (o.rh || 17), c, {c:a === 0 ? 'tm' : (o.hi || []).includes(a) ? 'tmb' : b ? 'tm' : 't2', a:b ? 'end' : 'start', size:a === 0 ? 10.2 : 11.3, hot:(o.hi || []).includes(a) ? [i] : []})).join('')).join('')
    + p.line([[0, (o.y || 14) * SY + 5], [o.wd || (o.cols || [0, 0, 0, 262]).slice(-1)[0], (o.y || 14) * SY + 5]], {col:'#c3ccd6', w:1});
  p.ax = o => {
    const B = Object.assign({x:30, y:8, w:IW - 40, h:IH - 58}, o.box, o.box && o.box.h ? {h:o.box.h * SY} : {}), X = v => B.x + (v - o.x0) / (o.x1 - o.x0) * B.w, Y = v => B.y + B.h - (v - o.y0) / (o.y1 - o.y0) * B.h;
    const xt = o.xt || [], yt = o.yt || [], fx = o.fx || (v => f(v, 0)), fy = o.fy || (v => f(v, 0)), a = {X, Y, B};
    a.svg = p.line([[B.x, B.y], [B.x, B.y + B.h], [B.x + B.w, B.y + B.h]], {col:'#a9b6c3', w:1})
      + xt.map(v => p.T(X(v), B.y + B.h + 12, fx(v), {a:'middle', size:10})).join('') + yt.map(v => p.T(B.x - 5, Y(v) + 3.5, fy(v), {a:'end', size:10})).join('')
      + (o.xl ? p.T(B.x + B.w, B.y + B.h + 24, o.xl, {a:'end', size:10.3}) : '') + (o.yl ? p.T(B.x + 5, B.y + 6, o.yl, {size:10.3}) : '');
    const cl = v => Math.max(o.y0, Math.min(o.y1, v));
    a.line = (pts, q) => p.line((typeof pts === 'function' ? M.grid(o.x0, o.x1, 60).map(x => [x, pts(x)]) : pts).filter(z => Number.isFinite(z[1])).map(z => [X(z[0]), Y(cl(z[1]))]), q);
    a.area = (pts, q = {}) => { const P = typeof pts === 'function' ? M.grid(q.a ?? o.x0, q.b ?? o.x1, 50).map(x => [x, pts(x)]) : pts, b = q.base ?? Math.max(0, o.y0); return p.g(`<path d="M${P.map(z => (ox + X(z[0])).toFixed(1) + ' ' + (oy + Y(cl(z[1]))).toFixed(1)).join('L')}L${(ox + X(P[P.length - 1][0])).toFixed(1)} ${(oy + Y(b)).toFixed(1)}L${(ox + X(P[0][0])).toFixed(1)} ${(oy + Y(b)).toFixed(1)}Z" fill="${q.col || 'var(--bc)'}" fill-opacity="${q.op ?? .2}"/>`); };
    a.band = (lo, hi, q = {}) => p.g(`<path d="M${[...hi, ...[...lo].reverse()].map(z => (ox + X(z[0])).toFixed(1) + ' ' + (oy + Y(cl(z[1]))).toFixed(1)).join('L')}Z" fill="${q.col || 'var(--bc)'}" fill-opacity="${q.op ?? .16}"/>`);
    a.dots = (pts, q = {}) => p.g(pts.filter(z => z[0] >= o.x0 && z[0] <= o.x1 && z[1] >= o.y0 && z[1] <= o.y1).map(z => `<circle cx="${(ox + X(z[0])).toFixed(1)}" cy="${(oy + Y(z[1])).toFixed(1)}" r="${q.r || 2.4}" fill="${q.col || 'var(--bc)'}" fill-opacity="${q.op ?? .75}"/>`).join(''));
    a.bar = (x, v, w, q = {}) => { const b = q.base ?? Math.max(0, o.y0), t = Math.max(cl(v), b), l = Math.min(cl(v), b); return p.rect(X(x) - w / 2, Y(t), w, Y(l) - Y(t), q); };
    a.v = (x, t, q = {}) => p.line([[X(x), B.y + (q.top || 0)], [X(x), B.y + B.h]], Object.assign({dash:1, w:1.3, col:GRAY}, q)) + (t ? p.T(X(x) + (q.a === 'end' ? -4 : 4), B.y + (q.ty || 10), t, {a:q.a || 'start', c:'tmb', size:10.5}) : '');
    a.hl = (y, t, q = {}) => p.line([[B.x, Y(y)], [B.x + B.w, Y(y)]], Object.assign({dash:1, w:1.2, col:GRAY}, q)) + (t ? p.T(B.x + B.w - 2, Y(y) - 4, t, {a:'end', c:'tmb', size:10.5}) : '');
    a.t = (x, y, t, q) => p.T(X(x), Y(y), t, q);
    return a;
  };
  return p;
}
const PX = [[14, 34], [330, 34], [646, 34], [646, 340], [330, 340], [14, 340]], PW = 300, PH = 284;
const cheio = o => { const A = Array.isArray, u = k => o[k] || [];
  const n = {panels:u('panels').map(q => A(q) ? {l:q[0], d:q[1]} : q), steps:u('steps').map(q => A(q) ? {t:q[0], d:q[1], cap:q[2], ex:q[3]} : q), fm:u('fm').map(q => A(q) ? Object.assign({n:q[0], tex:q[1], lbl:q[2]}, q[3] ? {hot:q[3]} : {}) : q),
    charts:u('charts').map(q => A(q) ? {name:q[0], prov:q[1], note:q[2], fn:q[3]} : q), refs:u('refs').map(q => A(q) ? {k:'read', t:q[0], u:q[1]} : q), cards:A(o.cards) ? {oque:o.cards[0], intuicao:o.cards[1], quando:o.cards[2], limite:o.cards[3], custo:o.cards[4]} : o.cards};
  o = Object.assign({}, o, n); return Object.assign({vb:'0 0 960 636', legend:[], tipo:'est', apps:[], year:0, authors:'', venue:'', books:[], refs:[],
  diagram:D => o.panels.map((q, i) => { const [x, y] = PX[i], ed = [null, [[314, 176], [330, 176]], [[630, 176], [646, 176]], [[921, 318], [921, 340]], [[646, 482], [630, 482]], [[330, 482], [314, 482]]][i];
    return D.plate({x, y, w:PW, h:PH, label:`${i + 1} · ${q.l}`, s:i, n:i, hot:[i]}) + (ed ? D.edge(ed, {s:i, n:i, flow:false}) : '') + q.d(panel(D, i, x + 14, y + 24)); }).join('')}, o); };
/* KIT.lab({id}, () => ({…})): a conta só roda quando o modelo é aberto (ver DL.model em atlas.js) */
KIT.lab = (o, fn) => { let v; DL.model({id:o.id, lento:() => v || (v = cheio(fn()))}); };
/* gráficos com formato pronto: o.x/o.y = 'p0','p1' (porcentagem) ou casas decimais */
const fmt = (k, d) => k === undefined ? v => f(v, d) : typeof k === 'function' ? k : typeof k === 'string' ? v => pcf(v, +k[1]) : v => f(v, k), pcf = (v, d) => f(100 * v, d) + '%';
KIT.C = (x0, x1, y0, y1, xl, yl, series, o = {}) => DL.C.lines({xmin:x0, xmax:x1, ymin:y0, ymax:y1, xl, yl, xf:fmt(o.x, 0), yf:fmt(o.y, 0), tf:fmt(o.t !== undefined ? o.t : typeof o.y === 'string' ? 'p1' : 2), series, bands:o.bands});
KIT.B = (cats, series, yl, o = {}) => DL.C.bars({horiz:false, cats, yl, dec:1, axf:fmt(o.y, 0), fmt:fmt(o.t !== undefined ? o.t : o.y, 1), thick:o.thick || 16, legend:series.length > 1, series:series.map(s => Array.isArray(s) ? {name:s[0], vals:s[1]} : s)});
/* séries para DL.C.lines */
KIT.S = (name, pts, o = {}) => Object.assign({name, pts}, o);
})();
