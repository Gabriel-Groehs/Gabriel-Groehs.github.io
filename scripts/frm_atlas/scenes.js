/* ===== FRM2 · Cenas: modelos animados por leitura =====
 * Anatomia: trilha de passos · explicação e valores ao vivo · diagrama técnico + resultado · controles · fórmula com termos numerados · cartões · tabela.
 * FRM2.defScene(id, {n, read, lo, title, sub, prov, provT, col, vars, compute(v), steps, dia, panels, eqs(c), formula, kpis(c), cards, table(c), cases, sim, fix(v, id)})
 *  - compute(v) é a única fonte de números: diagrama, gráfico, fórmula, indicadores e tabela leem o mesmo R.
 *  - col[i]: cor do passo i, igual na trilha, nos blocos, nos termos da fórmula e no gráfico.
 *  - dia: {w, h, draw(D, c), alt(c)}; D é o kit de peças abaixo; cada peça diz em que passo entra (s), de quem é a cor (n) e quando acende (hot).
 *  - panels[i].draw(c, w, h): gráfico em escala 1:1 com o espaço real. c = {v, R, k (passo), ref (R da referência A ou null), en (acabou de entrar no passo), zoom, sim, cur}
 *  - passo: {h, d (mini-fórmula), t(c), ctl:[controles], cam:[x, y, w, h] (enquadramento do diagrama no celular), zoom, pred, enter, leave}
 *  - eqs(c): um {s, num} por passo, com os números do momento. fix(v, id): mantém os controles coerentes entre si.
 * O estado sobrevive à troca de idioma. ?qa ou movimento reduzido: sem transições.
 */
(function(){
'use strict';
const L = o => o == null ? '' : typeof o === 'string' ? o : tr(o.pt, o.en);
const nf = (x, d) => { if (!isFinite(x)) return '—'; if (Math.abs(x) < .5 * Math.pow(10, -d)) x = 0; return x.toLocaleString(state.lang === 'en' ? 'en-US' : 'pt-BR', {minimumFractionDigits:d, maximumFractionDigits:d}).replace(/^-/, '−'); };
const pc = (x, d) => nf(x * 100, d) + '%';
const sg = (x, d) => (x > 0 && Math.abs(x) >= .5 * Math.pow(10, -d) ? '+' : '') + nf(x, d);
const still = () => /[?&]qa\b/.test(location.search) || matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- risco de uma distribuição discreta: a mesma função serve à cena e aos testes ----------
 * xs crescente, ps soma 1, perdas positivas.
 * quantile: menor x com F(x) ≥ c · es: média dos piores (1−c), repartindo a massa que cai em cima do quantil */
const risk = {
 quantile(xs, ps, c){ let F = 0; for (let i = 0; i < xs.length; i++){ F += ps[i]; if (F >= c - 1e-12) return xs[i]; } return xs[xs.length - 1]; },
 es(xs, ps, c){ const a = 1 - c; let left = a, s = 0; for (let i = xs.length - 1; i >= 0 && left > 1e-15; i--){ const w = Math.min(left, ps[i]); s += w * xs[i]; left -= w; } return s / a; },
 moments(xs, ps){ const m = xs.reduce((s, x, i)=>s + x * ps[i], 0); return {m, sd:Math.sqrt(xs.reduce((s, x, i)=>s + (x - m) ** 2 * ps[i], 0))}; },
 /* inadimplências em n empréstimos iguais, com correlação rho entre os indicadores: beta-binomial (rho = 0: binomial) */
 defaults(n, p, rho){
  const P = new Array(n + 1);
  if (rho < 1e-9){ P[0] = Math.pow(1 - p, n); for (let k = 0; k < n; k++) P[k + 1] = P[k] * (n - k) / (k + 1) * p / (1 - p); return P; }
  const s = 1 / rho - 1, a = p * s, b2 = (1 - p) * s; let l0 = 0; for (let i = 0; i < n; i++) l0 += Math.log((b2 + i) / (s + i));
  P[0] = Math.exp(l0); for (let k = 0; k < n; k++) P[k + 1] = P[k] * (n - k) / (k + 1) * (k + a) / (n - k - 1 + b2); return P;
 }
};
FRM2.risk = risk;

/* ---------- peças de desenho ---------- */
const f1 = x => (+x).toFixed(1);
const txt = (x, y, s, o = {}) => '<text x="' + f1(x) + '" y="' + f1(y) + '"' + (o.a ? ' text-anchor="' + o.a + '"' : '') + ' class="' + (o.c || 'n') + '"' + (o.f ? ' style="fill:' + o.f + '"' : '') + '>' + s + '</text>';
const line = (x1, y1, x2, y2, c, w, o = '') => '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" stroke="' + c + '" stroke-width="' + (w || 1.5) + '" ' + o + '/>';
const box = (x, y, w, h, o = {}) => '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(h) + '" rx="' + (o.r ?? 6) + '" fill="' + (o.fill || '#fff') + '" stroke="' + (o.st || 'none') + '" stroke-width="' + (o.sw || 1.4) + '" ' + (o.x || '') + '/>';
/* chave horizontal entre x1 e x2, com pontas */
const span = (x1, x2, y, c, w = 2) => line(x1, y, x2, y, c, w) + line(x1, y - 5, x1, y + 5, c, w) + line(x2, y - 5, x2, y + 5, c, w);
/* rótulo com fundo do papel, para ler por cima de barras e linhas; fica dentro de [lo, hi] */
function tag(x, y, s, c, lo, hi, fill){ const w = s.length * 7 + 14, x0 = Math.max(lo, Math.min(hi - w, x - w / 2)); return '<rect x="' + f1(x0) + '" y="' + f1(y - 14) + '" width="' + f1(w) + '" height="19" rx="4" fill="' + (fill || '#fffdf9') + '" stroke="' + c + '"/>' + txt(x0 + w / 2, y, esc(s), {a:'middle', c:'b'}); }
/* eixos e marcas dos gráficos: F converte valores em pixels */
const frame = (w, h, o) => ({w, h, l:42, r:w - 12, t:16, b:h - 38, ...o, X(x){ return this.l + (x - this.x0) / (this.x1 - this.x0) * (this.r - this.l); }, Y(y){ return this.b - (y - this.y0) / (this.y1 - this.y0) * (this.b - this.t); }});
function axes(F, xs, ys, fx, fy, xl, yl){ return ys.map(y=>line(F.l, F.Y(y), F.r, F.Y(y), '#e6ebe9', 1) + txt(F.l - 5, F.Y(y) + 4, fy(y), {a:'end', c:'s'})).join('') + line(F.l, F.b, F.r, F.b, '#8b9ea2', 1) + xs.map(x=>txt(F.X(x), F.b + 15, fx(x), {a:'middle', c:'s'})).join('') + txt((F.l + F.r) / 2, F.b + 32, xl, {a:'middle', c:'s'}) + txt(F.l, F.t - 5, yl, {c:'s'}); }
const path = (F, pts, c, w, o = '') => '<path pathLength="1" d="' + pts.map((p, i)=>(i ? 'L' : 'M') + f1(F.X(p[0])) + ' ' + f1(F.Y(p[1]))).join('') + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linejoin="round" ' + o + '/>';
const pt = (F, x, y, c, r, o = '') => '<circle cx="' + f1(F.X(x)) + '" cy="' + f1(F.Y(y)) + '" r="' + r + '" fill="' + c + '" stroke="#fff" stroke-width="2" ' + o + '/>';
const dia4 = (F, x, y, c, r) => '<path d="M' + f1(F.X(x)) + ' ' + f1(F.Y(y) - r) + 'l' + r + ' ' + r + 'l-' + r + ' ' + r + 'l-' + r + ' -' + r + 'z" fill="' + c + '" stroke="#fff" stroke-width="1.8"/>';
const lab = (F, x, y, s, c, o = {}) => txt(Math.max(F.l + 2, Math.min(F.r - 2, F.X(x) + (o.dx ?? 9))), F.Y(y) + (o.dy ?? 4), s, {a:o.a, c:'b', f:c});
FRM2.scenePieces = {nf, pc, sg, txt, line, box, span, tag, f1, frame, axes, path, pt, dia4, lab};

/* ---------- diagrama técnico ----------
 * Peças que devolvem SVG com marcas: s = passo em que entra; n = passo dono da cor e do selo; hot = passos em que acende.
 * Texto entre $…$ vira variável em itálico, com _ e ^. Desenhos menores (série, barras, grade, medidor) leem os números do modelo. */
let COL = [];
const hue = n => COL[n] || '#167d78';
const mth = s => esc(s).replace(/([_^])(\{[^}]*\}|.)/g, (_, k, g)=>'\u0001' + k + g.replace(/[{}]/g, '') + '\u0002').split(/(\u0001[^\u0002]*\u0002)/).map(p=>p[0] === '\u0001' ? '<tspan font-size="75%" dy="' + (p[1] === '_' ? 3 : -5) + '">' + p.slice(2, -1) + '</tspan><tspan dy="' + (p[1] === '_' ? -3 : 5) + '">\u200b</tspan>' : p.replace(/[A-Za-zΑ-Ωα-ω]+/g, '<tspan class="mi">$&</tspan>')).join('');
const tx = s => String(s ?? '').split('$').map((p, i)=>i % 2 ? '<tspan class="mt">' + mth(p) + '</tspan>' : esc(p)).join('');
const at = (o, own) => { const s = o.s || 0, n = o.n ?? s, h = o.hot || (own ? [n] : []); return 'data-s="' + s + '" data-h=" ' + h.join(' ') + ' " style="--b:' + (o.col || hue(n)) + '"'; };
const K = {
 box(o){
  const L2 = [].concat(o.sub ?? []), rows = [];
  if (o.t) rows.push(['t1', o.t, 15]); if (o.v !== undefined) rows.push(['tv', o.v, 17]); L2.forEach(z=>rows.push(['t2', z, 13]));
  const th = rows.reduce((a, r)=>a + r[2], 0); let y = o.top !== undefined ? o.y + o.top : o.y + (o.h - th) / 2, g = '';
  rows.forEach(r=>{ y += r[2]; g += '<text class="' + r[0] + '" x="' + f1(o.x + o.w / 2) + '" y="' + f1(y - 3.6) + '" text-anchor="middle">' + tx(r[1]) + '</text>'; });
  return '<g class="bx ' + (o.c || '') + '"' + (o.n !== undefined ? ' data-n="' + o.n + '"' : '') + ' ' + at(o, true) + '><rect x="' + f1(o.x) + '" y="' + f1(o.y) + '" width="' + f1(o.w) + '" height="' + f1(o.h) + '" rx="' + (o.rx ?? 8) + '"/>' + g + (o.n !== undefined && o.badge !== false ? '<g class="nb"><circle cx="' + f1(o.x + 2) + '" cy="' + f1(o.y + 2) + '" r="8.5"/><text x="' + f1(o.x + 2) + '" y="' + f1(o.y + 5.6) + '" text-anchor="middle">' + (o.n + 1) + '</text></g>' : '') + '</g>';
 },
 op: o => '<g class="bx op" ' + (o.n !== undefined ? 'data-n="' + o.n + '" ' : '') + at(o, true) + '><circle cx="' + o.x + '" cy="' + o.y + '" r="' + (o.r || 11.5) + '"/><text class="t1" x="' + o.x + '" y="' + f1(o.y + 5.4) + '" text-anchor="middle" style="font-size:16px">' + tx(o.t) + '</text></g>',
 /* fio ortogonal com cantos arredondados, seta e partícula */
 edge(p, o = {}){
  let d = 'M' + f1(p[0][0]) + ' ' + f1(p[0][1]), len = 0; const r = o.r ?? 7;
  for (let i = 1; i < p.length; i++){ const [ax, ay] = p[i - 1], [bx, by] = p[i], l1 = Math.hypot(bx - ax, by - ay) || 1; len += l1; if (i === p.length - 1){ d += 'L' + f1(bx) + ' ' + f1(by); break; } const [cx, cy] = p[i + 1], l2 = Math.hypot(cx - bx, cy - by) || 1, q = Math.min(r, l1 / 2, l2 / 2); d += 'L' + f1(bx - (bx - ax) / l1 * q) + ' ' + f1(by - (by - ay) / l1 * q) + 'Q' + f1(bx) + ' ' + f1(by) + ' ' + f1(bx + (cx - bx) / l2 * q) + ' ' + f1(by + (cy - by) / l2 * q); }
  const [ux, uy] = p[p.length - 2], [vx, vy] = p[p.length - 1], a = Math.atan2(vy - uy, vx - ux), c = Math.cos(a), s = Math.sin(a), dur = Math.max(1.2, len / 75).toFixed(2);
  return '<g class="ed' + (o.dash ? ' ds' : '') + '" ' + at(o, true) + '><path class="ln" pathLength="1" d="' + d + '"/>' + (o.noarrow ? '' : '<polygon class="ah" points="' + f1(vx) + ',' + f1(vy) + ' ' + f1(vx - 8 * c + 4 * s) + ',' + f1(vy - 8 * s - 4 * c) + ' ' + f1(vx - 8 * c - 4 * s) + ',' + f1(vy - 8 * s + 4 * c) + '"/>') + (still() ? '' : '<circle class="pt" r="3.2"><animateMotion dur="' + dur + 's" repeatCount="indefinite" path="' + d + '"/></circle>') + (o.lbl ? '<text class="el" x="' + o.lp[0] + '" y="' + o.lp[1] + '" text-anchor="' + (o.la || 'middle') + '">' + tx(o.lbl) + '</text>' : '') + '</g>';
 },
 txt: (x, y, t, o = {}) => '<text class="lb ' + (o.c || 't2') + '" x="' + f1(x) + '" y="' + f1(y) + '" text-anchor="' + (o.a || 'middle') + '" ' + at(o) + '>' + tx(t) + '</text>',
 plate: o => '<g class="pl" ' + at(o) + '><rect x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + o.h + '" rx="11"/>' + (o.label ? '<text class="plt" x="' + (o.x + 10) + '" y="' + (o.y + 14) + '">' + tx(o.label) + '</text>' : '') + '</g>',
 rect: (x, y, w, h, o = {}) => '<rect class="rc ' + (o.c || '') + '" x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(Math.max(0, w)) + '" height="' + f1(Math.max(0, h)) + '" rx="' + (o.rx ?? 2) + '" ' + at(o) + '/>',
 dot: (x, y, r, o = {}) => '<circle class="dt ' + (o.c || '') + '" cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" ' + at(o) + '/>',
 line: (x1, y1, x2, y2, o = {}) => '<line class="li ' + (o.c || '') + '" x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" ' + at(o) + '/>',
 /* caminho de pontos [x, y] já em coordenadas do desenho */
 curve: (pts, o = {}) => '<path class="cv ' + (o.c || '') + '" pathLength="1" d="' + pts.map((p, i)=>(i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join('') + (o.close ? 'Z' : '') + '" ' + at(o) + '/>',
 sv(data, o){ const lo = o.lo ?? Math.min(...data), hi = o.hi ?? Math.max(...data), n = data.length - 1 || 1; return data.map((z, i)=>[o.x + i / n * o.w, o.y + o.h - (Math.max(lo, Math.min(hi, z)) - lo) / (hi - lo || 1) * o.h]); },
 spark: o => K.curve(K.sv(o.data, o), o),
 bars(o){ const n = o.data.length, lo = o.lo ?? Math.min(0, ...o.data), hi = o.hi ?? Math.max(...o.data, 1e-12), bw = o.w / n, Y = z => o.y + o.h - (Math.max(lo, Math.min(hi, z)) - lo) / (hi - lo || 1) * o.h, y0 = Y(0); return '<g class="mb" ' + at(o) + '>' + o.data.map((z, i)=>{ const y = Y(z); return '<rect class="' + (z < 0 ? 'ng' : '') + '" x="' + f1(o.x + i * bw + bw * .1) + '" y="' + f1(Math.min(y, y0)) + '" width="' + f1(bw * .8) + '" height="' + f1(Math.max(.6, Math.abs(y - y0))) + '"' + (o.fill ? ' style="fill:' + o.fill(i) + '"' : '') + '/>'; }).join('') + '</g>'; },
 grid(o){ const g = o.gap ?? 1.4; return '<g class="gd" ' + at(o) + '>' + o.vals.map((r, i)=>r.map((z, j)=>'<rect x="' + f1(o.x + j * o.cw) + '" y="' + f1(o.y + i * o.ch) + '" width="' + f1(o.cw - g) + '" height="' + f1(o.ch - g) + '" rx="1.6" style="fill-opacity:' + (.08 + .92 * Math.min(1, Math.abs(z))).toFixed(3) + (o.fill ? ';fill:' + o.fill(i, j, z) : '') + '"/>').join('')).join('') + '</g>'; },
 gate: o => '<g class="gt" ' + at(o) + '><rect class="gb" x="' + o.x + '" y="' + o.y + '" width="' + o.w + '" height="' + (o.h || 5) + '" rx="2.5"/><rect class="gf" x="' + o.x + '" y="' + o.y + '" width="' + f1(o.w * Math.max(0, Math.min(1, o.v))) + '" height="' + (o.h || 5) + '" rx="2.5"/></g>'
};
FRM2.sceneKit = K;
/* atualiza o desenho no lugar: só atributos e textos mudam, então partículas e transições não recomeçam */
function morph(a, b){
 if (a.nodeType === 3){ if (a.data !== b.data) a.data = b.data; return; }
 for (const t of b.attributes) if (t.name !== 'class' && a.getAttribute(t.name) !== t.value) a.setAttribute(t.name, t.value);
 const x = a.childNodes, y = b.childNodes;
 if (x.length !== y.length || [...x].some((n, i)=>n.nodeName !== y[i].nodeName)){ a.replaceChildren(...y); return; }
 for (let i = 0; i < x.length; i++) morph(x[i], y[i]);
}
const rich = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\$([^$]+)\$/g, (_, x)=>FRM2.mx(x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')));

/* ---------- motor ---------- */
const SC = {}, MEM = {};
FRM2.scenes = SC;
FRM2.defScene = (id, spec) => { SC[id] = Object.assign({id}, spec); };
const byRead = c => Object.values(SC).filter(s=>s.read === c).sort((a, b)=>a.n - b.n);
const phone = () => innerWidth <= 750;

function mount(host, id){
 const sp = SC[id], m = MEM[id] || (MEM[id] = {v:Object.fromEntries(sp.vars.map(x=>[x.id, x.val])), k:0, ref:null, zoom:0, sim:null, pred:{}, all:false}), v = m.v, last = sp.steps.length - 1;
 let raf = 0, craf = 0, timer = 0, R = sp.compute(v), en = false, cur = null, vb = null;
 const dead = () => !host.isConnected, B = (a, h, c = 'outline', l = '') => '<button class="' + c + '" data-a="' + a + '"' + (l ? ' aria-label="' + esc(l) + '"' : '') + '>' + h + '</button>';
 host.innerHTML = '<section class="paper sc" id="scene-' + id + '" aria-label="' + esc(L(sp.title)) + '"><header class="sc-h no-gl"><b class="sc-no">' + String(sp.n).padStart(2, '0') + '</b><div><h3>' + esc(L(sp.title)) + '</h3><p>' + esc(L(sp.sub)) + '</p></div><div class="sc-pl">' + B('play', '', 'primary') + B('prev', '←', 'outline', tr('Passo anterior','Previous step')) + B('next', '→', 'outline', tr('Próximo passo','Next step')) + B('reset', esc(tr('Reiniciar','Reset'))) + '</div></header>' +
  '<ol class="sc-tr no-gl">' + sp.steps.map((s, i)=>'<li style="--b:' + sp.col[i] + '"><button data-k="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(L(s.h)) + '</span><small>' + rich(L(s.d)) + '</small></button></li>').join('') + '</ol>' +
  '<div class="sc-now no-gl"><div class="sc-cap"><b></b><div><p aria-live="polite"></p><div class="sc-pred"></div></div></div><div class="sc-eqs"><span class="sc-k">' + esc(tr('Ao vivo','Live')) + '</span><div></div></div></div>' +
  '<div class="sc-main no-gl"><figure class="sc-d"><figcaption><span class="sc-k">' + esc(tr('Diagrama técnico','Technical diagram')) + '</span><span class="sc-stp"></span></figcaption><div class="sc-dia"></div></figure>' +
  sp.panels.map(p=>'<figure class="sc-p" data-p="' + p.id + '"' + (p.hover ? ' tabindex="0"' : '') + '><figcaption><span class="sc-k">' + esc(tr('Resultado da execução','Result of the run')) + '</span><span class="sc-pt"></span></figcaption><div class="sc-kpi"></div><div class="sc-svg"></div>' + (p.hover ? '<div class="sc-ro" aria-live="polite"></div>' : '') + '</figure>').join('') + '</div>' +
  '<div class="sc-ctl no-gl" style="--q:' + sp.vars.length + '">' + sp.vars.map(x=>'<label data-v="' + x.id + '" title="' + esc(L(x.name)) + '"><span><b>' + L(x.sym) + '</b> ' + esc(L(x.name)) + '</span><output></output><input type="range" min="' + x.min + '" max="' + x.max + '" step="' + x.step + '"></label>').join('') + '<button class="outline sc-all"></button></div><div class="sc-act no-gl">' +
   (sp.cases ? '<span class="sc-k">' + esc(tr('Casos','Cases')) + '</span>' + sp.cases.map((x, i)=>'<button class="outline" data-c="' + i + '">' + esc(L(x.h)) + '</button>').join('') : '') + (sp.sim ? B('sim1', esc(L(sp.sim.one))) + B('sim100', esc(L(sp.sim.many))) : '') + B('ref', '') + '<span class="sc-sim" aria-live="polite"></span></div>' +
  '<div class="sc-math no-gl"><div class="sc-fm">' + sp.formula.map(r=>'<div>' + r.map(t=>typeof t === 'string' ? '<span class="fx">' + FRM2.mx(t) + '</span>' : '<button class="ft" data-k="' + t[0] + '" style="--b:' + sp.col[t[0]] + '"><i>' + (t[0] + 1) + '</i>' + FRM2.mx(L(t[1])) + '</button>').join('') + '</div>').join('') + '</div></div>' +
  '<div class="sc-cards">' + [['what', tr('O que é','What it is')], ['when', tr('Quando usar','When to use it')], ['limit', tr('Limite','Limits')]].map(([k, h])=>'<div><h4>' + esc(h) + '</h4><p>' + rich(L(sp.cards[k])) + '</p></div>').join('') + '</div>' +
  '<details class="sc-tab"><summary>' + esc(tr('Dados do gráfico em tabela','Chart data as a table')) + '</summary><div></div></details>' +
  '<footer class="sc-f no-gl"><span class="sc-prov" title="' + esc(L(sp.provT)) + '">' + esc(L(sp.prov)) + '</span>' + sp.lo.map(n=>'<button class="outline" data-lo="' + n + '">' + esc(tr('Testar o objetivo ','Test objective ') + n) + '</button>').join('') + '</footer></section>';
 const root = host.firstChild, q = s => root.querySelector(s), qa = s => [...root.querySelectorAll(s)], DB = [0, 0, sp.dia.w, sp.dia.h];
 const ctx = () => ({v, R, k:m.k, ref:m.ref, en:en && !still(), zoom:m.zoom, sim:m.sim, cur, nf, L});
 /* no celular a câmera do diagrama enquadra o bloco do passo */
 function camera(jump){
  const g = q('.sc-dia svg'), to = phone() && sp.steps[m.k].cam || DB, from = vb || to; cancelAnimationFrame(craf);
  const put = z => { vb = z; g.setAttribute('viewBox', z.map(f1).join(' ')); }; if (jump || still() || from.every((z, i)=>z === to[i])) return put(to);
  const t0 = performance.now(), go = t => { if (dead()) return; const u = Math.max(0, Math.min(1, (t - t0) / 650)), e = 1 - (1 - u) ** 3; put(from.map((z, i)=>z + (to[i] - z) * e)); if (u < 1) craf = requestAnimationFrame(go); }; craf = requestAnimationFrame(go);
 }
 function marks(){ const k = m.k; qa('.sc-dia [data-s]').forEach(e=>{ const s = +e.dataset.s, h = e.dataset.h.includes(' ' + k + ' '); e.classList.toggle('in', s <= k); e.classList.toggle('hot', h && s <= k); }); q('.sc-dia svg').classList.toggle('fin', k === last); }
 function diagram(c){
  COL = sp.col; const s = '<svg viewBox="' + DB.join(' ') + '" role="img" aria-label="' + esc(L(sp.dia.alt(c))) + '">' + sp.dia.draw(K, c) + '</svg>', d = q('.sc-dia');
  if (!d.firstChild){ d.innerHTML = s; camera(true); marks(); return; }
  const t = document.createElement('div'); t.innerHTML = s; const n = t.firstChild; n.setAttribute('viewBox', d.firstChild.getAttribute('viewBox')); morph(d.firstChild, n); marks();
 }
 function visuals(){
  const c = ctx(); diagram(c);
  const ks = sp.kpis(c).map(x=>'<span class="' + (x.s === m.k ? 'on' : '') + (m.k < x.s ? ' off' : '') + '" style="--b:' + x.c + '" title="' + esc(L(x.d)) + '"><i>' + esc(L(x.h)) + '</i><b>' + x.val + '</b>' + (m.ref && x.ref ? '<small>A: ' + x.ref + '</small>' : '') + '</span>').join('');
  sp.panels.forEach(p=>{ const f = q('[data-p="' + p.id + '"]'), el = f.querySelector('.sc-svg'), ro = f.querySelector('.sc-ro'); f.querySelector('.sc-pt').textContent = L(typeof p.h === 'function' ? p.h(c) : p.h); f.querySelector('.sc-kpi').innerHTML = ks; const w = Math.max(200, el.clientWidth), h = phone() ? p.hm : Math.round(Math.max(p.hd, Math.min(470, q('.sc-dia').clientWidth * sp.dia.h / sp.dia.w - f.querySelector('.sc-kpi').offsetHeight - (ro ? 20 : 0))));
   el.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(L(p.alt(c))) + '"' + (c.en ? ' class="en"' : '') + '>' + p.draw(c, w, h) + '</svg>'; p._h = h; if (ro) ro.textContent = c.k < (p.hover.from || 0) ? '' : cur === null ? L(p.note || T0) : L(p.hover.read(c, cur)); });
  const e = sp.eqs(c).find(x=>x.s === m.k); q('.sc-eqs>div').innerHTML = e ? '<div class="on">' + FRM2.mx(e.num) + '</div>' : '';
  sp.vars.forEach(x=>{ const l = q('[data-v="' + x.id + '"]'); l.querySelector('output').textContent = x.fmt(v[x.id]); const r = l.querySelector('input'); r.setAttribute('aria-valuetext', x.fmt(v[x.id])); if (document.activeElement !== r || +r.value !== v[x.id]) r.value = v[x.id]; r.style.setProperty('--f', ((v[x.id] - x.min) / (x.max - x.min) * 100).toFixed(1) + '%'); });
  q('.sc-sim').textContent = sp.sim && m.sim ? L(sp.sim.text(c)) : '';
  if (q('.sc-tab').open) q('.sc-tab>div').innerHTML = sp.table(c);
  en = false;
 }
 function text(){
  const s = sp.steps[m.k], c = ctx(), pr = s.pred, ans = pr ? m.pred[m.k] : undefined; root.style.setProperty('--ac', sp.col[m.k]);
  q('.sc-cap p').innerHTML = '<strong class="sc-ct">' + esc(L(s.h)) + '.</strong> ' + rich(L(s.t(c))); q('.sc-cap>b').textContent = m.k + 1; q('.sc-stp').textContent = tr('passo ','step ') + (m.k + 1) + '/' + (last + 1) + ' · ' + L(s.h);
  q('.sc-pred').innerHTML = !pr || timer ? '' : ans === undefined ? '<span>' + esc(L(pr.q)) + '</span>' + pr.o.map((o, i)=>'<button class="outline" data-g="' + i + '">' + esc(L(o)) + '</button>').join('') : '<span class="' + (ans === pr.a ? 'ok' : 'no') + '">' + esc((ans === pr.a ? tr('Isso. ','Right. ') : tr('Não: a resposta é “','No: the answer is “') + L(pr.o[pr.a]) + '”. ') + L(pr.why)) + '</span>';
  qa('.sc-tr button').forEach((b2, i)=>{ b2.classList.toggle('on', i === m.k); b2.classList.toggle('past', i < m.k); if (i === m.k) b2.setAttribute('aria-current', 'step'); else b2.removeAttribute('aria-current'); });
  qa('.ft').forEach(b2=>{ const i = +b2.dataset.k; b2.classList.toggle('on', i === m.k); b2.classList.toggle('past', i < m.k); });
  root.classList.toggle('playing', !!timer);
  qa('.sc-ctl label').forEach(l=>l.classList.toggle('hot', (s.ctl || []).includes(l.dataset.v))); q('.sc-ctl').classList.toggle('all', m.all);
  q('.sc-all').textContent = m.all ? tr('Só os controles deste passo','Only this step’s controls') : tr('Mostrar todos os controles','Show all controls');
  qa('.sc-p').forEach(p=>p.classList.toggle('main', p.dataset.p === (s.p || sp.panels[0].id)));
  q('[data-a=play]').textContent = timer ? '❚❚ ' + tr('Pausar','Pause') : '▶ ' + tr('Animar','Animate');
  const rb = q('[data-a=ref]'); rb.textContent = m.ref ? tr('Soltar referência A','Release reference A') : tr('Fixar referência A','Pin reference A'); rb.title = tr('Guarda os valores de agora para comparar com os próximos','Keeps the current values to compare with the next ones'); rb.setAttribute('aria-pressed', String(!!m.ref));
 }
 const paint = () => { R = sp.compute(v); visuals(); };
 /* destino da transição em curso: quem a interrompe assenta nele, nunca num valor do meio do caminho */
 let pend = null;
 const settle = () => { cancelAnimationFrame(raf); if (pend) for (const x in pend){ if (x === '_z') m.zoom = pend[x]; else v[x] = pend[x]; } pend = null; R = sp.compute(v); };
 function tween(to, ms = 900, done){
  pend = to = {...pend, ...to};
  cancelAnimationFrame(raf); const a = {...v, _z:m.zoom}, t0 = performance.now(), ks = Object.keys(to), fin = () => { pend = null; ks.forEach(x=>{ if (x === '_z') m.zoom = to[x]; else v[x] = to[x]; }); paint(); text(); if (done) done(); };
  if (still() || !ks.some(x=>a[x] !== to[x])) return fin();
  const go = t => { if (dead()) return; const u = Math.max(0, Math.min(1, (t - t0) / ms)), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; if (u >= 1) return fin(); ks.forEach(x=>{ const y = a[x] + (to[x] - a[x]) * e, vr = sp.vars.find(z=>z.id === x); if (x === '_z') m.zoom = y; else v[x] = vr && vr.int ? Math.round(y) : y; }); paint(); raf = requestAnimationFrame(go); };
  raf = requestAnimationFrame(go);
 }
 function goto(k){
  k = Math.max(0, Math.min(last, k)); if (pend) delete pend._z; settle(); const old = sp.steps[m.k]; if (old.leave) old.leave({v, hold:m}); m.k = k; en = true; const s = sp.steps[k];
  text(); paint(); camera(); const z = s.zoom || 0, api = {v, tween, asked:()=>!!s.pred && m.pred[k] === undefined && !timer, hold:m};
  if (s.enter) s.enter(api, z); else if (m.zoom !== z) tween({_z:z}, 800);
 }
 const stop = () => { clearInterval(timer); timer = 0; };
 function play(){ if (timer){ stop(); text(); return; } const from = m.k >= last ? 0 : m.k; timer = setInterval(()=>{ if (dead()) return stop(); if (m.k >= last){ stop(); text(); return; } goto(m.k + 1); }, 6500); goto(from); }
 root.addEventListener('click', e=>{
  const bk = e.target.closest('.sc-dia [data-n]'); if (bk){ stop(); goto(+bk.dataset.n); return; }
  const b2 = e.target.closest('button'); if (!b2) return; const d = b2.dataset;
  if (d.k !== undefined){ stop(); goto(+d.k); }
  else if (d.a === 'play') play();
  else if (d.a === 'prev' || d.a === 'next'){ stop(); goto(m.k + (d.a === 'next' ? 1 : -1)); }
  else if (d.a === 'reset'){ stop(); cancelAnimationFrame(raf); pend = null; sp.vars.forEach(x=>v[x.id] = x.val); m.ref = null; m.sim = null; m.pred = {}; m.zoom = 0; cur = null; goto(0); }
  else if (d.a === 'ref'){ settle(); m.ref = m.ref ? null : Object.assign({}, R, {v:{...v}}); paint(); text(); }
  else if (d.a === 'sim1' || d.a === 'sim100'){ stop(); settle(); const n = d.a === 'sim1' ? 1 : 100; m.sim = m.sim || {key:'', xs:[]}; const x = sp.sim.draw(R, n); m.sim.xs = m.sim.xs.concat(x).slice(-2000); tween({[sp.sim.v]:x[x.length - 1]}, 500); }
  else if (d.c !== undefined){ stop(); m.sim = null; tween(sp.cases[+d.c].v, 900); }
  else if (d.g !== undefined){ const s = sp.steps[m.k]; m.pred[m.k] = +d.g; text(); if (s.pred.then) s.pred.then({v, tween, hold:m}); }
  else if (b2.classList.contains('sc-all')){ m.all = !m.all; text(); }
  else if (d.lo){ const it = document.querySelectorAll('#content .lo-item')[+d.lo - 1]; if (it){ it.scrollIntoView({block:'start', behavior:still() ? 'auto' : 'smooth'}); const tb = it.querySelector('.lo-try'); if (tb && !it.querySelector('.lo-qzb').innerHTML) tb.click(); } }
 });
 qa('.sc-ctl input').forEach(r=>r.oninput = () => { stop(); settle(); const id2 = r.closest('label').dataset.v; v[id2] = +r.value; if (m.rho0 && id2 === 'rho') m.rho0 = v.rho; if (sp.fix) sp.fix(v, id2); if (sp.sim && id2 !== sp.sim.v) m.sim = null; paint(); text(); });
 q('.sc-tab').ontoggle = () => { if (q('.sc-tab').open) q('.sc-tab>div').innerHTML = sp.table(ctx()); };
 sp.panels.filter(p=>p.hover).forEach(p=>{ const f = q('[data-p="' + p.id + '"]'), bx = f.querySelector('.sc-svg');
  bx.onpointermove = e => { const g = bx.getBoundingClientRect(), n = p.hover.at(ctx(), e.clientX - g.left, bx.clientWidth, p._h, e.clientY - g.top); if (n !== cur){ cur = n; visuals(); } };
  bx.onpointerleave = () => { cur = null; visuals(); };
  f.onkeydown = e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault(); cur = p.hover.move(ctx(), cur, e.key === 'ArrowRight' ? 1 : -1); visuals(); };
  f.onblur = () => { if (cur !== null){ cur = null; visuals(); } }; });
 let lw = 0; if (typeof ResizeObserver !== 'undefined') new ResizeObserver(()=>{ const w = root.clientWidth; if (w && Math.abs(w - lw) > 1){ lw = w; visuals(); camera(true); } }).observe(root);
 text(); paint();
 return {goto, state:m, get R(){ return R; }, paint, ctx};
}
const T0 = {pt:'Passe o mouse ou use ← → para ler o gráfico.', en:'Hover or use ← → to read the chart.'};
FRM2.mountScene = mount;

/* a cena abre a leitura, logo depois da introdução da lição */
const _ac = FRM2.afterChapter;
FRM2.afterChapter = function(rd){
 if (_ac) _ac(rd);
 const c = $('content'), S = byRead(rd.c); if (!S.length || c.querySelector('.sc')) return;
 const at = c.querySelector('.dp-stg') || c.querySelector('#dpS0') || c.querySelector('.lo-sec'); if (!at) return;
 S.forEach(s=>{ const d = document.createElement('div'); d.className = 'sc-host'; at.before(d); FRM2.live1 = mount(d, s.id); });
};
})();
