/* =====================================================================
   Time Series Atlas · Laboratório "Modelos em execução" — motor comum
   Cada modelo tem quatro peças sincronizadas pela cor do passo:
     1. diagrama técnico em SVG que se monta passo a passo (partículas nas arestas ativas);
     2. fórmula em KaTeX com termos numerados que acendem no passo;
     3. linha "ao vivo" com os números da execução;
     4. gráfico de resultado calculado em JS, com camadas que entram por passo.
   Organização: Tipo › Família, com filtro por Aplicação. Autoria: Gabriel Groehs.
   ===================================================================== */
(function(){
'use strict';
const LAB = window.LAB = {defs:[], byId:{}, byTopic:{}, inst:new Set(), live:new Set()};
const COLS = ['#2b6cb0','#c8572a','#0b8a5f','#b7862b','#b03a6a','#5b4a9b','#1f7a8c'];
const col = n => COLS[((+n % COLS.length) + COLS.length) % COLS.length];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const hs = h => h == null ? '' : [].concat(h).join(' ');
const f1 = v => (Math.round(v * 10) / 10).toString();
const nf = (v, d = 2) => Number(v).toLocaleString('pt-BR', {minimumFractionDigits:d, maximumFractionDigits:d});
const NOFX = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]nofx/.test(location.search);
LAB.col = col; LAB.COLS = COLS; LAB.esc = esc; LAB.nf = nf; LAB.f1 = f1;
LAB.STEP_MS = 3000; LAB.NOFX = NOFX;

/* ---------- taxonomia: Tipo › Família, e Aplicação ---------- */
LAB.TIPOS = [
  {id:'estat',     name:'Estatística clássica',                     d:'Benchmarks, Box-Jenkins e suavização exponencial: poucos parâmetros, estrutura explícita e a régua que todo modelo precisa superar.'},
  {id:'econ',      name:'Econometria: volatilidade e sistemas',      d:'Modelos para a variância condicional dos retornos e para vários indicadores que se movem juntos.'},
  {id:'estados',   name:'Espaço de estados e regimes',               d:'Um estado latente evolui no tempo e é observado com ruído; o filtro o reconstrói a cada nova observação.'},
  {id:'regdin',    name:'Regressão dinâmica e decomponíveis',         d:'A série é uma soma de componentes interpretáveis: regressores, Fourier, feriados, tendência por partes e hierarquias coerentes.'},
  {id:'ml',        name:'Machine learning',                           d:'A previsão vira regressão supervisionada sobre defasagens, janelas e calendário; árvores, kernels e lineares regularizados.'},
  {id:'dl',        name:'Deep learning',                              d:'Redes que aprendem a representação da série: memória recorrente, convoluções causais, MLPs profundos e atenção.'},
  {id:'fund',      name:'Modelos fundacionais',                       d:'Pré-treinados em bilhões de pontos e usados sem treino (zero-shot): a série vira tokens ou patches.'},
  {id:'incerteza', name:'Incerteza e combinação',                     d:'Intervalos com cobertura garantida, reamostragem e combinação de previsões.'},
  {id:'base',      name:'Fundamentos, treino e avaliação',             d:'O que sustenta qualquer modelo: decompor a série, treinar a rede, medir o erro, validar no tempo e escolher a janela.'}
];
LAB.FAMS = [
  ['estat','bench','Benchmarks ingênuos'],
  ['estat','bj','Box-Jenkins (ARIMA)'],
  ['estat','es','Suavização exponencial'],
  ['econ','vol','Volatilidade condicional'],
  ['econ','sys','Sistemas multivariados'],
  ['estados','ss','Espaço de estados e filtros'],
  ['estados','reg','Regimes e não linearidade'],
  ['regdin','dr','Regressão dinâmica e componentes'],
  ['regdin','hier','Hierarquias'],
  ['ml','lin','Lineares, kernels e análogos'],
  ['ml','tree','Árvores e boosting'],
  ['ml','strat','Estratégias de previsão'],
  ['dl','rnn','Recorrentes'],
  ['dl','cnn','Convolucionais'],
  ['dl','mlp','MLP profundos'],
  ['dl','trf','Transformers'],
  ['fund','fm','Fundacionais'],
  ['incerteza','unc','Intervalos e reamostragem'],
  ['incerteza','comb','Combinação'],
  ['base','anat','Decomposição'],
  ['base','tre','Ativações e treinamento'],
  ['base','val','Métricas, backtesting e janelas']
].map(([tipo,id,name],i) => ({tipo,id,name,i}));
LAB.APPS = {
  demanda:'Demanda e varejo', energia:'Energia e carga', financas:'Finanças e risco', macro:'Macroeconomia',
  estoque:'Estoque intermitente', operacoes:'Operações e sensores', escala:'Milhares de séries',
  causal:'Intervenção e causalidade', planejamento:'Planejamento hierárquico'
};
const TIPO = Object.fromEntries(LAB.TIPOS.map((t,i) => [t.id, Object.assign(t,{i})]));
const FAM = Object.fromEntries(LAB.FAMS.map(f => [f.id, f]));

LAB.add = function(def){
  const need = ['id','name','title','tipo','fam','apps','steps','diagram','formula','chart'];
  const miss = need.filter(k => def[k] == null);
  if (miss.length){ console.error('LAB.add: faltam campos', def.id, miss); return; }
  if (!TIPO[def.tipo] || !FAM[def.fam]) { console.error('LAB.add: tipo/família desconhecidos', def.id, def.tipo, def.fam); return; }
  if (LAB.byId[def.id]) { console.error('LAB.add: id duplicado', def.id); return; }
  def.ord = def.ord ?? 50; def.exec = def.exec || 'real'; def.W = def.W || 680; def.H = def.H || 300;
  LAB.defs.push(def); LAB.byId[def.id] = def;
  (def.topics || []).forEach(t => { (LAB.byTopic[t] = LAB.byTopic[t] || []).push(def.id); });
};
LAB.sorted = function(){
  return [...LAB.defs].sort((a,b) => TIPO[a.tipo].i - TIPO[b.tipo].i || FAM[a.fam].i - FAM[b.fam].i || a.ord - b.ord || a.name.localeCompare(b.name));
};

/* ---------- texto com matemática dentro do SVG ----------
   'Filtro $\phi(B)$' : trechos entre $…$ viram matemática: letras em itálico,
   _x / _{…} subscrito, ^x / ^{…} sobrescrito. Use os caracteres gregos diretamente. */
const ITAL = /[A-Za-zα-ωϑϕϵ̀-ͯ]/;
const TEXFN = new Set(['log', 'ln', 'exp', 'max', 'min', 'sin', 'cos', 'tanh', 'det', 'arg', 'sup', 'inf', 'lim', 'diag', 'tr', 'softmax', 'Var', 'E']);
const TEXSYM = {alpha:'α', beta:'β', gamma:'γ', delta:'δ', epsilon:'ε', varepsilon:'ε', zeta:'ζ', eta:'η', theta:'θ', vartheta:'ϑ', iota:'ι', kappa:'κ', lambda:'λ', mu:'μ', nu:'ν', xi:'ξ', pi:'π', rho:'ρ', sigma:'σ', tau:'τ', phi:'φ', varphi:'φ', chi:'χ', psi:'ψ', omega:'ω',
  Gamma:'Γ', Delta:'Δ', Theta:'Θ', Lambda:'Λ', Xi:'Ξ', Pi:'Π', Sigma:'Σ', Phi:'Φ', Psi:'Ψ', Omega:'Ω', nabla:'∇', partial:'∂', infty:'∞', sum:'Σ', prod:'Π', cdot:'·', times:'×', odot:'⊙', otimes:'⊗', oplus:'⊕',
  le:'≤', leq:'≤', ge:'≥', geq:'≥', ne:'≠', neq:'≠', approx:'≈', sim:'∼', to:'→', rightarrow:'→', leftarrow:'←', mid:'|', pm:'±', ldots:'…', dots:'…', cdots:'⋯', top:'⊤', in:'∈', propto:'∝', ell:'ℓ', star:'*'};
function mathRun(s){
  let out = '', i = 0, buf = '', it = null;
  const flush = () => { if (!buf) return; out += it ? `<tspan class="mi">${esc(buf)}</tspan>` : esc(buf); buf = ''; it = null; };
  const group = () => {
    if (s[i] === '{'){ let d = 1, j = i + 1; while (j < s.length && d){ if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; } const g = s.slice(i + 1, j - 1); i = j; return g; }
    const ch = String.fromCodePoint(s.codePointAt(i)); i += ch.length; return ch;
  };
  while (i < s.length){
    const c = s[i];
    if (c === '_' || c === '^'){ flush(); i++; const g = group(); out += `<tspan class="${c === '_' ? 'msb' : 'msp'}" baseline-shift="${c === '_' ? 'sub' : 'super'}">${mathRun(g)}</tspan>`; continue; }
    if (c === '{' || c === '}'){ i++; continue; }
    if (c === '\\'){
      /* subconjunto de comandos TeX para texto SVG: espaços, funções retas, gregas, \sqrt, \mathbf, acentos */
      flush(); i++;
      if (/[,;:! ]/.test(s[i] || '')){ out += s[i] === ',' || s[i] === ':' ? ' ' : s[i] === '!' ? '' : ' '; i++; continue; }
      let nm = ''; while (i < s.length && /[A-Za-z]/.test(s[i])) nm += s[i++];
      if (!nm){ if (i < s.length){ out += esc(s[i]); i++; } continue; }
      if (TEXFN.has(nm)){ out += esc(nm); continue; }
      if (TEXSYM[nm] !== undefined){ buf = TEXSYM[nm]; it = ITAL.test(buf) && /^[a-z]/.test(nm); flush(); continue; }
      if (nm === 'quad' || nm === 'qquad'){ out += nm === 'quad' ? ' ' : '  '; continue; }
      if (nm === 'sqrt'){ out += '√' + mathRun(group()); continue; }
      if (nm === 'mathbf' || nm === 'boldsymbol' || nm === 'bm'){ out += `<tspan font-weight="700">${mathRun(group())}</tspan>`; continue; }
      if (nm === 'text' || nm === 'mathrm' || nm === 'operatorname'){ out += esc(group()); continue; }
      if (/^(hat|bar|tilde|widehat|overline|vec|dot|mathit|mathcal|left|right|big|Big)$/.test(nm)) continue; /* o argumento segue normalmente */
      out += esc(nm); continue;
    }
    const ch = String.fromCodePoint(s.codePointAt(i)); i += ch.length;
    const isIt = ITAL.test(ch);
    if (it === null) it = isIt; else if (isIt !== it && !/[̀-ͯ]/.test(ch)){ flush(); it = isIt; }
    buf += ch;
  }
  flush(); return out;
}
const tx = s => String(s ?? '').split('$').map((p,i) => i % 2 ? `<tspan class="mth">${mathRun(p)}</tspan>` : esc(p)).join('');
LAB.tx = tx;

/* ---------- KaTeX e texto rico em HTML ---------- */
function tex(src, display){
  if (window.katex){ try { return katex.renderToString(String(src), {displayMode:!!display, throwOnError:false, strict:'ignore'}); } catch(e){} }
  return `<code>${esc(src)}</code>`;
}
const rich = s => (window.DD && DD.rich) ? DD.rich(s) : esc(s);
LAB.tex = tex;
/* número para dentro de TeX com vírgula decimal: 0{,}62 */
LAB.tn = (v, d = 2) => isFinite(v) ? nf(v, d).replace(',', '#').replace(/\./g, '\\,').replace('#', '{,}') : '\\text{—}';

/* ---------- peças do diagrama (todas devolvem string SVG) ----------
   s  = passo em que a peça entra (fica visível de s em diante)
   n  = passo dono da cor (padrão s)       hot = passos em que acende */
function sh(o, mode){
  const s = o.s || 0, n = o.n !== undefined ? o.n : s;
  let hot = o.hot;
  if (hot === undefined) hot = mode === 'n' ? (o.n !== undefined ? [o.n] : []) : mode === 's' ? [n] : [];
  return {s, n, a:`data-s="${s}" data-h="${hs(hot)}" style="--bc:${o.col || col(n)}${o.style ? ';' + o.style : ''}"`};
}
const K = LAB.K = {};
K.box = o => {
  const x = +o.x, y = +o.y, w = +o.w, h = +o.h, rx = o.rx ?? 8, m = sh(o, 'n'), cx = x + w / 2;
  const subs = o.sub == null ? [] : [].concat(o.sub);
  /* linhas com sub/sobrescrito ganham respiro extra para não encostar na vizinha */
  const ss = s => /\$[^$]*[_^]/.test(String(s || ''));
  const lines = (o.t ? [{s:o.t, c:'t1', h:17 + (ss(o.t) ? 4 : 0) + (o.tg || 0), b:11.2 + (ss(o.t) && /\^/.test(o.t) ? 2 : 0)}] : [])
    .concat(subs.map(s => ({s, c:'t2', h:12.5 + (ss(s) ? 4 : 0), b:9.4 + (/\$[^$]*\^/.test(s) ? 2 : 0)})));
  const tot = lines.reduce((a, l) => a + l.h, 0); let yy = y + (h - tot) / 2, t = '';
  lines.forEach(l => { t += `<text class="${l.c}" x="${f1(cx)}" y="${f1(yy + l.b)}" text-anchor="middle">${tx(l.s)}</text>`; yy += l.h; });
  const badge = (o.n !== undefined && o.badge !== false) ? `<g class="nb"><circle cx="${x + 2}" cy="${y + 2}" r="8"/><text x="${x + 2}" y="${y + 5.2}" text-anchor="middle">${o.n + 1}</text></g>` : '';
  return `<g class="bx ${o.c || ''}" ${m.a}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>${t}${badge}</g>`;
};
K.op = o => {
  const x = +o.x, y = +o.y, r = +(o.r ?? 12), m = sh(o, 'n');
  return `<g class="bx op ${o.c || ''}" ${m.a}><circle class="core" cx="${x}" cy="${y}" r="${r}"/><text class="t1" x="${x}" y="${f1(y + (o.fs || 15) * .34)}" text-anchor="middle" style="font-size:${o.fs || 15}px">${tx(o.t)}</text></g>`;
};
K.delay = o => K.box(Object.assign({w:38, h:26, rx:5, c:'dl ' + (o.c || ''), t:o.t || '$z^{-1}$'}, o, {badge:false}));
function roundPath(pts, r){
  if (pts.length < 3 || r <= 0) return 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join(' L');
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++){
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by), rr = Math.min(r, l1 / 2, l2 / 2);
    const p1 = [bx - (bx - ax) / l1 * rr, by - (by - ay) / l1 * rr], p2 = [bx + (cx - bx) / l2 * rr, by + (cy - by) / l2 * rr];
    d += ` L${f1(p1[0])} ${f1(p1[1])} Q${f1(bx)} ${f1(by)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const e = pts[pts.length - 1]; return d + ` L${f1(e[0])} ${f1(e[1])}`;
}
K.edge = (pts, o = {}) => {
  const m = sh(o, 's');
  let d, a1, a2;
  if (o.curve && pts.length === 2){
    const [p, q] = pts.map(r => [+r[0], +r[1]]);
    if (o.curve === 'v'){ const my = (p[1] + q[1]) / 2; d = `M${p[0]} ${p[1]} C${p[0]} ${f1(my)} ${q[0]} ${f1(my)} ${q[0]} ${q[1]}`; a1 = [q[0], q[1] - 10]; }
    else { const mx = (p[0] + q[0]) / 2; d = `M${p[0]} ${p[1]} C${f1(mx)} ${p[1]} ${f1(mx)} ${q[1]} ${q[0]} ${q[1]}`; a1 = [q[0] - 10, q[1]]; }
    a2 = q;
  } else { d = roundPath(pts, o.r ?? 7); a1 = pts[pts.length - 2]; a2 = pts[pts.length - 1]; }
  const ang = Math.atan2(a2[1] - a1[1], a2[0] - a1[0]), L = 7.5, W = 3.6;
  const ah = o.noarrow ? '' : `<polygon class="ah" points="${f1(a2[0])},${f1(a2[1])} ${f1(a2[0] - L * Math.cos(ang) + W * Math.sin(ang))},${f1(a2[1] - L * Math.sin(ang) - W * Math.cos(ang))} ${f1(a2[0] - L * Math.cos(ang) - W * Math.sin(ang))},${f1(a2[1] - L * Math.sin(ang) + W * Math.cos(ang))}"/>`;
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const dur = Math.max(1.1, len / 85).toFixed(2), beg = (-(Math.abs(Math.sin(pts[0][0] * 12.9898 + pts[0][1] * 78.233)) * dur)).toFixed(2);
  const pt = o.flow === false ? '' : `<circle class="pt" r="3.1"><animateMotion dur="${dur}s" begin="${beg}s" repeatCount="indefinite" path="${d}"/></circle>`;
  const lbl = o.lbl ? `<text class="el" x="${o.lp ? o.lp[0] : f1((pts[0][0] + a2[0]) / 2)}" y="${o.lp ? o.lp[1] : f1((pts[0][1] + a2[1]) / 2 - 5)}" text-anchor="${o.la || 'middle'}">${tx(o.lbl)}</text>` : '';
  return `<g class="ed ${o.dash ? 'dsh' : ''} ${o.c || ''}" ${m.a}><path class="ln" pathLength="1" d="${d}"/>${ah}${pt}${lbl}</g>`;
};
K.txt = (x, y, t, o = {}) => { const m = sh(o, 'x'); return `<text class="${o.c || 't2'} lbl" x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" ${m.a}>${tx(t)}</text>`; };
K.plate = o => {
  const m = sh(o, 'x');
  return `<g class="pl ${o.c || ''}" ${m.a}><rect class="plate" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.rx || 12}"/>${o.label ? `<text class="plt" x="${o.x + 11}" y="${o.y + 15}">${tx(o.label)}</text>` : ''}</g>`;
};
K.rect = (x, y, w, h, o = {}) => { const m = sh(o, 'x'); return `<rect class="rc ${o.c || ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 3}" ${o.fill ? `fill="${o.fill}"` : ''} ${m.a}/>`; };
K.circle = (x, y, r, o = {}) => { const m = sh(o, 'x'); return `<circle class="ci ${o.c || ''}" cx="${x}" cy="${y}" r="${r}" ${o.fill ? `fill="${o.fill}"` : ''} ${m.a}/>`; };
K.line = (x1, y1, x2, y2, o = {}) => { const m = sh(o, 'x'); return `<line class="li ${o.c || ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${m.a}/>`; };
K.curve = (d, o = {}) => { const m = sh(o, 's'); return `<path class="cv ${o.c || ''} ${o.dash ? 'dsh' : ''}" pathLength="1" d="${d}" ${m.a}/>`; };
/* caminho de uma série dentro de uma caixa (para curvas no diagrama) */
K.sv = (data, b) => {
  const v = data.filter(z => z != null && isFinite(z));
  const lo = b.lo ?? Math.min(...v), hi = b.hi ?? Math.max(...v), n = data.length;
  let d = '', pen = false;
  data.forEach((z, i) => { if (z == null || !isFinite(z)){ pen = false; return; } const x = b.x + (n === 1 ? 0 : i / (n - 1)) * b.w, y = b.y + b.h - (z - lo) / ((hi - lo) || 1) * b.h; d += (pen ? 'L' : 'M') + f1(x) + ' ' + f1(y); pen = true; });
  return d;
};
K.spark = o => {
  const m = sh(o, 's'), d = K.sv(o.data, o);
  const area = o.fill ? `<path class="spa" d="${d}L${f1(o.x + o.w)} ${o.y + o.h}L${o.x} ${o.y + o.h}Z"/>` : '';
  return `<g class="sk ${o.c || ''}" ${m.a}>${area}<path class="sp" pathLength="1" d="${d}" ${o.w2 ? `style="stroke-width:${o.w2}"` : ''}/></g>`;
};
K.bars = o => {
  const m = sh(o, 's'), n = o.data.length, gap = o.gap ?? .25, bw = o.w / n;
  const lo = o.lo ?? Math.min(0, ...o.data), hi = o.hi ?? Math.max(0, ...o.data);
  const Y = v => o.y + o.h - (v - lo) / ((hi - lo) || 1) * o.h, y0 = Y(Math.max(lo, Math.min(hi, 0)));
  const r = o.data.map((v, i) => { const yy = Math.min(Y(v), y0), hh = Math.max(.6, Math.abs(Y(v) - y0)); return `<rect class="mb ${o.signed && v < 0 ? 'neg' : ''}" x="${f1(o.x + i * bw + bw * gap / 2)}" y="${f1(yy)}" width="${f1(bw * (1 - gap))}" height="${f1(hh)}" style="transition-delay:${(i * 18) % 900}ms"/>`; }).join('');
  return `<g class="mbs ${o.c || ''}" ${m.a}>${r}</g>`;
};
K.npos = (x, y, k, gap = 18) => Array.from({length:k}, (_, i) => [x, y + (i - (k - 1) / 2) * gap]);
K.neurons = (pts, o = {}) => { const m = sh(o, 's'); return `<g class="nr ${o.c || ''}" ${m.a}>${pts.map((p, i) => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${o.r ?? 6}" style="transition-delay:${i * 40}ms"/>`).join('')}</g>`; };
K.links = (A, B, o = {}) => { const m = sh(o, 's'); return `<g class="lk ${o.c || ''}" ${m.a}>${A.map(p => B.map(q => `<line x1="${f1(p[0] + (o.r ?? 6))}" y1="${f1(p[1])}" x2="${f1(q[0] - (o.r ?? 6))}" y2="${f1(q[1])}"/>`).join('')).join('')}</g>`; };
K.grid = o => {
  const m = sh(o, 's'), R = o.vals.length, C = o.vals[0].length, cw = o.cw || 14, ch = o.ch || 14;
  let cells = '';
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++){ const v = Math.max(0, Math.min(1, o.vals[i][j])); cells += `<rect x="${f1(o.x + j * cw)}" y="${f1(o.y + i * ch)}" width="${f1(cw - (o.gap ?? 1.4))}" height="${f1(ch - (o.gap ?? 1.4))}" rx="2" style="fill-opacity:${(.07 + .93 * v).toFixed(3)};transition-delay:${((i + j) * 22) % 900}ms"/>`; }
  return `<g class="gd ${o.c || ''}" ${m.a}>${cells}</g>`;
};
K.tree = o => {
  const m = sh(o, 's'), {x, y, w, h} = o, D = o.depth || 2, lv = [];
  for (let d = 0; d <= D; d++){ const k = 2 ** d; lv.push(Array.from({length:k}, (_, i) => [x + w * (i + .5) / k, y + h * d / D])); }
  let s = '';
  for (let d = 0; d < D; d++) lv[d].forEach((p, i) => { [lv[d + 1][2 * i], lv[d + 1][2 * i + 1]].forEach(q => { s += `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}"/>`; }); });
  lv.forEach((L, d) => L.forEach(p => { s += d === D ? `<rect class="lf" x="${f1(p[0] - 5)}" y="${f1(p[1] - 4)}" width="10" height="8" rx="2"/>` : `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="4"/>`; }));
  return `<g class="tr ${o.c || ''}" ${m.a}>${s}</g>`;
};
K.gate = o => {
  const m = sh(o, 'n'), v = Math.max(0, Math.min(1, o.v ?? .5));
  return `<g class="gt ${o.c || ''}" ${m.a}><rect class="gtb" x="${o.x}" y="${o.y}" width="${o.w || 10}" height="${o.h}" rx="3"/><rect class="gtf" x="${o.x}" y="${f1(o.y + o.h * (1 - v))}" width="${o.w || 10}" height="${f1(o.h * v)}" rx="3"/></g>`;
};

/* ---------- utilidades numéricas comuns ---------- */
const M = LAB.M = {};
M.rng = seed => (window.TS ? TS.rng(seed) : (() => { let a = seed >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; })());
M.randn = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
M.noise = (n, seed = 1, sd = 1) => { const r = M.rng(seed); return Array.from({length:n}, () => sd * M.randn(r)); };
M.mean = a => a.reduce((s, v) => s + v, 0) / a.length;
M.sd = a => { const m = M.mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / Math.max(1, a.length - 1)); };
M.sum = a => a.reduce((s, v) => s + v, 0);
M.range = (n, a = 0) => Array.from({length:n}, (_, i) => a + i);
M.solve = (A, b) => {
  const n = b.length, a = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++){
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-12;
    for (let r = 0; r < n; r++){ if (r === c) continue; const f = a[r][c] / d; for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r, i) => r[n] / (r[i] || 1e-12));
};
/* mínimos quadrados (com ridge opcional, sem penalizar a 1ª coluna se intercept=true) */
M.ols = (X, y, lambda = 0, intercept = false) => {
  const p = X[0].length, A = Array.from({length:p}, () => Array(p).fill(0)), b = Array(p).fill(0);
  X.forEach((row, t) => { for (let i = 0; i < p; i++){ b[i] += row[i] * y[t]; for (let j = 0; j < p; j++) A[i][j] += row[i] * row[j]; } });
  for (let i = 0; i < p; i++) if (!(intercept && i === 0)) A[i][i] += lambda;
  return M.solve(A, b);
};
M.dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
M.mae = (a, b) => M.mean(a.map((v, i) => Math.abs(v - b[i])));
M.rmse = (a, b) => Math.sqrt(M.mean(a.map((v, i) => (v - b[i]) ** 2)));
/* MASE com escala do sazonal ingênuo de período m no treino */
M.mase = (yTrue, yPred, yTrain, m = 1) => { const sc = M.mean(yTrain.slice(m).map((v, i) => Math.abs(v - yTrain[i]))); return M.mae(yTrue, yPred) / (sc || 1); };
M.quantile = (a, q) => { const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, lo = Math.floor(p), hi = Math.ceil(p); return s[lo] + (s[hi] - s[lo]) * (p - lo); };
M.zq = p => (window.TS ? TS.normInv(p) : 1.96);
M.sigmoid = z => 1 / (1 + Math.exp(-z));
/* série sintética: nível + tendência + sazonalidade (aditiva ou multiplicativa) + ruído AR(1) */
M.series = ({n = 120, m = 12, level = 100, trend = .3, amp = 10, noise = 2, phi = .3, seed = 7, mult = false, amp2 = 0} = {}) => {
  const e = M.noise(n + 50, seed, noise); let u = 0; const out = [];
  for (let t = 0; t < n + 50; t++){ u = phi * u + e[t]; if (t < 50) continue; const k = t - 50, s = Math.sin(2 * Math.PI * k / m) + amp2 * Math.cos(4 * Math.PI * k / m), base = level + trend * k; out.push(mult ? base * (1 + amp / 100 * s) + u : base + amp * s + u); }
  return out;
};

/* ---------- gráfico de resultado ----------
   spec = {W,H, x:[x0,x1], xticks?, fmtX?, xlabel?, origin?:{x,label,s},
           panels:[{h, y?:[lo,hi], ylabel?, fmtY?, zero?, layers:[...]}], readouts?:[{label,v,dec,suf,s,n}]}
   camadas: line · band · area · dots · bars · stems · vline · hline · region · text · pt · heat · scan
   dados: data (array de y, com x0 e dx) ou pts ([[x,y],…]); band: lo/hi (arrays) com x0/dx. */
function niceTicks(a, b, n = 5){
  if (a === b) b = a + 1; const st0 = (b - a) / n, mag = Math.pow(10, Math.floor(Math.log10(st0))), r = st0 / mag;
  const st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = [];
  for (let v = Math.ceil(a / st) * st; v <= b + st * 1e-9; v += st) out.push(+v.toFixed(10));
  return out;
}
LAB.niceTicks = niceTicks;
const fmtTick = v => { const a = Math.abs(v); if (a >= 1e4) return nf(v / 1e3, 0) + 'k'; if (a >= 100 || Number.isInteger(v)) return nf(v, 0); if (a >= 1) return nf(v, 1).replace(/,0$/, ''); return nf(v, 2); };
/* formata uma escala inteira: casas decimais suficientes para o passo, sem rótulos repetidos */
const tickFmt = ts => { if (ts.length < 2) return fmtTick; const lab = ts.map(fmtTick); if (new Set(lab).size === lab.length) return fmtTick; const st = Math.abs(ts[1] - ts[0]); const d = Math.min(6, Math.max(0, Math.ceil(-Math.log10(st) - 1e-9))); return v => nf(v, d); };
function lpts(l){
  if (l.pts) return l.pts;
  const x0 = l.x0 || 0, dx = l.dx || 1; return (l.data || []).map((v, i) => [x0 + i * dx, v]);
}
function pathFrom(P, X, Y, step){
  let d = '', pen = false, prev = null;
  P.forEach(p => {
    if (p == null || p[1] == null || !isFinite(p[1])){ pen = false; return; }
    if (pen && step) d += `L${f1(X(p[0]))} ${f1(Y(prev[1]))}`;
    d += (pen ? 'L' : 'M') + f1(X(p[0])) + ' ' + f1(Y(p[1])); pen = true; prev = p;
  });
  return d;
}
function buildChart(L, spec){
  const W = spec.W || 520, H = spec.H || 300, uid = L.uid, panels = spec.panels;
  const leg = []; panels.forEach(p => p.layers.forEach(l => { if (l.label) leg.push(l); }));
  let lx = 0, rows = leg.length ? 1 : 0; const legPos = leg.map(l => { const w = 24 + l.label.replace(/\$([^$]*)\$/g, (m, g) => g.replace(/\\[a-zA-Z]+/g, 'x').replace(/[_^{}\\]/g, '')).length * 5.6; if (lx + w > W - 60 && lx > 0){ rows++; lx = 0; } const p = [lx, rows]; lx += w + 10; return p; });
  const pad = {l:spec.padL || 46, r:12, t:8 + rows * 15 + (rows ? 6 : 4), b:spec.xlabel ? 34 : 22};
  const [x0, x1] = spec.x, X = v => pad.l + (v - x0) / ((x1 - x0) || 1) * (W - pad.l - pad.r);
  const gap = 12, tot = H - pad.t - pad.b - gap * (panels.length - 1), hsum = M.sum(panels.map(p => p.h || 1));
  let out = '', yTop = pad.t, li = 0; const scans = [];
  const xt = spec.xticks ? spec.xticks.map(v => Array.isArray(v) ? v : [v, (spec.fmtX || fmtTick)(v)]) : (xs => { const xf = spec.fmtX || tickFmt(xs); return xs.map(v => [v, xf(v)]); })(niceTicks(x0, x1, 6).filter(v => v >= x0 && v <= x1));
  panels.forEach((p, pi) => {
    const ph = tot * (p.h || 1) / hsum, box = {l:pad.l, r:W - pad.r, t:yTop, b:yTop + ph};
    let lo, hi;
    if (p.y){ [lo, hi] = p.y; } else {
      lo = Infinity; hi = -Infinity;
      p.layers.forEach(l => {
        if (['line','dots','area','bars','stems','scan','pt'].includes(l.type)) (l.type === 'pt' ? [[l.x, l.y]] : lpts(l)).forEach(q => { if (q && q[1] != null && Number.isFinite(q[1])){ lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); } });
        if (l.type === 'band'){ const x0b = l.x0 || 0; l.lo.forEach((v, i) => { if (isFinite(v) && isFinite(l.hi[i])){ lo = Math.min(lo, v); hi = Math.max(hi, l.hi[i]); } }); }
        if (l.type === 'hline'){ lo = Math.min(lo, l.y); hi = Math.max(hi, l.y); }
      });
      if (p.zero || p.layers.some(l => l.type === 'bars' || l.type === 'stems')){ lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
      if (!isFinite(lo)){ lo = 0; hi = 1; }
      const pd = (hi - lo) * .08 || 1; lo -= pd; hi += pd;
    }
    const Y = v => box.b - (Math.max(lo, Math.min(hi, v)) - lo) / ((hi - lo) || 1) * (box.b - box.t);
    let g = `<g class="ch-ax">`;
    if (!p.noGrid){ const yts = niceTicks(lo, hi, p.ticks || (ph > 120 ? 4 : 2)).filter(v => v >= lo && v <= hi), yf = p.fmtY || tickFmt(yts); yts.forEach(v => { g += `<line class="ch-grid" x1="${box.l}" x2="${box.r}" y1="${f1(Y(v))}" y2="${f1(Y(v))}"/><text class="ch-tk" x="${box.l - 6}" y="${f1(Y(v) + 3.4)}" text-anchor="end">${esc(yf(v))}</text>`; }); }
    g += `<line class="ch-axl" x1="${box.l}" x2="${box.r}" y1="${box.b}" y2="${box.b}"/><line class="ch-axl" x1="${box.l}" x2="${box.l}" y1="${box.t}" y2="${box.b}"/>`;
    if (p.ylabel) g += `<text class="ch-lab" x="${box.l + 6}" y="${box.t + 11}">${tx(p.ylabel)}</text>`;
    out += g + `</g>`;
    p.layers.forEach(l => {
      li++; const n = l.n !== undefined ? l.n : (l.s || 0), bc = l.col || col(n);
      const hot = l.hot !== undefined ? l.hot : [];
      const attr = `data-s="${l.s || 0}" data-h="${hs(hot)}" style="--bc:${bc}"`;
      const P = l.type === 'band' ? null : lpts(l);
      const xs = l.type === 'band' ? l.lo.map((_, i) => (l.x0 || 0) + i * (l.dx || 1)) : (P || []).map(q => q[0]);
      const xa = xs.length ? X(Math.min(...xs)) : box.l, xb = xs.length ? X(Math.max(...xs)) : box.r;
      const rv = inner => { const id = `${uid}c${li}`; return `<clipPath id="${id}"><rect class="rvr" x="${f1(xa - 3)}" y="${f1(box.t - 6)}" width="${f1(Math.max(6, xb - xa + 6))}" height="${f1(box.b - box.t + 12)}" style="transform-origin:${f1(xa - 3)}px 0px"/></clipPath><g clip-path="url(#${id})">${inner}</g>`; };
      if (l.type === 'line'){
        const d = pathFrom(P, X, Y, l.step);
        if (l.dash) out += `<g class="ly lyl rv ${l.c || ''}" ${attr}>${rv(`<path class="dsh" d="${d}" style="stroke-width:${l.w || 1.8}"/>`)}</g>`;
        else out += `<g class="ly lyl ${l.c || ''}" ${attr}><path pathLength="1" d="${d}" style="stroke-width:${l.w || 2}"/></g>`;
      } else if (l.type === 'band' || l.type === 'area'){
        let d = '';
        if (l.type === 'band'){ const pts = l.lo.map((v, i) => [(l.x0 || 0) + i * (l.dx || 1), v, l.hi[i]]).filter(q => Number.isFinite(q[1]) && Number.isFinite(q[2])); pts.forEach((q, j) => { d += (j ? 'L' : 'M') + f1(X(q[0])) + ' ' + f1(Y(q[2])); }); for (let j = pts.length - 1; j >= 0; j--) d += 'L' + f1(X(pts[j][0])) + ' ' + f1(Y(pts[j][1])); d += 'Z'; }
        else { const base = l.base ?? Math.max(lo, 0); const ok = P.filter(q => Number.isFinite(q[1])); ok.forEach((q, j) => { d += (j ? 'L' : 'M') + f1(X(q[0])) + ' ' + f1(Y(q[1])); }); if (ok.length) d += `L${f1(X(ok[ok.length - 1][0]))} ${f1(Y(base))}L${f1(X(ok[0][0]))} ${f1(Y(base))}Z`; }
        out += `<g class="ly lyb rv ${l.c || ''}" ${attr}>${rv(`<path d="${d}" style="fill-opacity:${l.op ?? .17}"/>`)}</g>`;
      } else if (l.type === 'dots'){
        out += `<g class="ly lyd rv ${l.c || ''}" ${attr}>${rv(P.filter(q => Number.isFinite(q[1])).map(q => `<circle cx="${f1(X(q[0]))}" cy="${f1(Y(q[1]))}" r="${l.r || 2.2}"/>`).join(''))}</g>`;
      } else if (l.type === 'bars' || l.type === 'stems'){
        const bw = Math.max(1, (X(x0 + (l.dx || 1)) - X(x0)) * (l.wf || .62)), y0 = Y(l.base ?? 0);
        const r = P.filter(q => Number.isFinite(q[1])).map(q => { const yy = Y(q[1]), cls = l.signed ? (q[1] >= 0 ? 'pos' : 'neg') : ''; return l.type === 'bars' ? `<rect class="${cls}" x="${f1(X(q[0]) - bw / 2)}" y="${f1(Math.min(yy, y0))}" width="${f1(bw)}" height="${f1(Math.max(.6, Math.abs(yy - y0)))}"/>` : `<line class="${cls}" x1="${f1(X(q[0]))}" x2="${f1(X(q[0]))}" y1="${f1(y0)}" y2="${f1(yy)}"/><circle class="${cls}" cx="${f1(X(q[0]))}" cy="${f1(yy)}" r="2.3"/>`; }).join('');
        out += `<g class="ly lyr rv ${l.c || ''}" ${attr}>${rv(r)}</g>`;
      } else if (l.type === 'vline'){
        out += `<g class="ly lyv ${l.c || ''}" ${attr}><line x1="${f1(X(l.x))}" x2="${f1(X(l.x))}" y1="${box.t}" y2="${box.b}"/>${l.text ? `<text x="${f1(X(l.x) + (l.a === 'end' ? -4 : 4))}" y="${box.t + 10}" text-anchor="${l.a || 'start'}">${tx(l.text)}</text>` : ''}</g>`;
      } else if (l.type === 'hline'){
        out += `<g class="ly lyv ${l.c || ''}" ${attr}><line x1="${box.l}" x2="${box.r}" y1="${f1(Y(l.y))}" y2="${f1(Y(l.y))}"/>${l.text ? `<text x="${box.r - 4}" y="${f1(Y(l.y) - 4)}" text-anchor="end">${tx(l.text)}</text>` : ''}</g>`;
      } else if (l.type === 'region'){
        out += `<g class="ly lyg ${l.c || ''}" ${attr}><rect x="${f1(X(l.from))}" y="${box.t}" width="${f1(Math.max(0, X(l.to) - X(l.from)))}" height="${f1(box.b - box.t)}"/>${l.text ? `<text x="${f1((X(l.from) + X(l.to)) / 2)}" y="${box.t + 10}" text-anchor="middle">${tx(l.text)}</text>` : ''}</g>`;
      } else if (l.type === 'text'){
        out += `<g class="ly lyt ${l.c || ''}" ${attr}><text x="${f1(X(l.x))}" y="${f1(Y(l.y))}" text-anchor="${l.a || 'middle'}">${tx(l.text)}</text></g>`;
      } else if (l.type === 'pt'){
        out += `<g class="ly lyp ${l.c || ''}" ${attr}><circle cx="${f1(X(l.x))}" cy="${f1(Y(l.y))}" r="${l.r || 4}"/>${l.text ? `<text x="${f1(X(l.x) + (l.a === 'end' ? -7 : 7))}" y="${f1(Y(l.y) - 6)}" text-anchor="${l.a || 'start'}">${tx(l.text)}</text>` : ''}</g>`;
      } else if (l.type === 'heat'){
        const Rr = l.M.length, Cc = l.M[0].length, lw = l.rowLbl ? 34 : 0, th = l.colLbl ? 12 : 0;
        const cw = (box.r - box.l - lw) / Cc, chh = (box.b - box.t - th) / Rr; let s = '';
        const mn = l.min ?? Math.min(...l.M.flat()), mx = l.max ?? Math.max(...l.M.flat());
        for (let i = 0; i < Rr; i++) for (let j = 0; j < Cc; j++){ const v = (l.M[i][j] - mn) / ((mx - mn) || 1); s += `<rect x="${f1(box.l + lw + j * cw)}" y="${f1(box.t + th + i * chh)}" width="${f1(cw - 1)}" height="${f1(chh - 1)}" rx="1.5" style="fill-opacity:${(.05 + .95 * v).toFixed(3)};transition-delay:${((i * 3 + j) * 14) % 1000}ms"/>`; }
        if (l.rowLbl) l.rowLbl.forEach((t, i) => { s += `<text class="ch-tk" x="${box.l + lw - 4}" y="${f1(box.t + th + (i + .5) * chh + 3)}" text-anchor="end">${tx(t)}</text>`; });
        if (l.colLbl) l.colLbl.forEach((t, j) => { if (t) s += `<text class="ch-tk" x="${f1(box.l + lw + (j + .5) * cw)}" y="${box.t + 9}" text-anchor="middle">${tx(t)}</text>`; });
        out += `<g class="ly lyh ${l.c || ''}" ${attr}>${s}</g>`;
      } else if (l.type === 'scan'){
        const pp = P.filter(q => Number.isFinite(q[1])).map(q => [X(q[0]), Y(q[1])]);
        scans.push(pp);
        out += `<g class="ly lys" ${attr} data-scan="${scans.length - 1}"><line class="sg" x1="0" x2="0" y1="${box.t}" y2="${box.b}"/><circle class="sc" r="4.2"/></g>`;
      }
    });
    if (spec.origin && (spec.origin.panel ?? 0) <= pi){}
    yTop += ph + gap;
  });
  const bot = yTop - gap;
  out += `<g class="ch-ax">` + xt.map(([v, t]) => `<line class="ch-axl" x1="${f1(X(v))}" x2="${f1(X(v))}" y1="${f1(bot)}" y2="${f1(bot + 4)}"/><text class="ch-tk" x="${f1(X(v))}" y="${f1(bot + 14)}" text-anchor="middle">${esc(t)}</text>`).join('') + (spec.xlabel ? `<text class="ch-lab" x="${f1((pad.l + W - pad.r) / 2)}" y="${H - 4}" text-anchor="middle">${tx(spec.xlabel)}</text>` : '') + `</g>`;
  if (spec.origin){ const o = spec.origin, s = o.s || 0; out += `<g class="ly lyo" data-s="${s}" data-h="" style="--bc:${col(o.n ?? s)}"><line x1="${f1(X(o.x))}" x2="${f1(X(o.x))}" y1="${pad.t - 2}" y2="${f1(bot)}"/><text x="${f1(X(o.x) - 4)}" y="${pad.t + 9}" text-anchor="end">${tx(o.label || 'origem')}</text></g>`; }
  const lg = leg.map((l, i) => { const [x, r] = legPos[i], y = 10 + (r - 1) * 15, n = l.n !== undefined ? l.n : (l.s || 0), c = l.col || (/(^|\s)obs(\s|$)/.test(l.c || '') ? '#14202b' : col(n)); const sw = l.type === 'band' || l.type === 'area' || l.type === 'region' ? `<rect x="${pad.l + x}" y="${y - 5}" width="16" height="9" rx="2" style="fill:${c};fill-opacity:.25"/>` : l.type === 'dots' ? `<circle cx="${pad.l + x + 8}" cy="${y}" r="3" style="fill:#fff;stroke:${c};stroke-width:1.6"/>` : l.type === 'bars' || l.type === 'stems' ? `<rect x="${pad.l + x + 4}" y="${y - 6}" width="8" height="11" rx="1" style="fill:${c}"/>` : `<line x1="${pad.l + x}" x2="${pad.l + x + 16}" y1="${y}" y2="${y}" style="stroke:${c};stroke-width:2.4${l.dash ? ';stroke-dasharray:4 3' : ''}"/>`; const on = /(^|\s)only(\s|$)/.test(l.c || ''); return `<g class="ch-lg${on ? ' ly only' : ''}" data-s="${l.s || 0}" data-h="${on ? hs(l.hot) : ''}">${sw}<text x="${pad.l + x + 21}" y="${y + 3.6}">${tx(l.label)}</text></g>`; }).join('');
  L.scans = scans;
  return `<svg class="lab-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Resultado da execução">${out}${lg}</svg>`;
}

/* ---------- montagem de um laboratório ---------- */
let UID = 0;
function getR(def){ if (!def._R){ try { def._R = def.run ? def.run() : {}; } catch(e){ console.error('LAB run', def.id, e); def._R = {}; } } return def._R; }
const EXEC = {real:'execução real em JS', hibrida:'execução híbrida', ilustrativa:'execução ilustrativa'};
function fmHTML(rows){
  const R = Array.isArray(rows[0]) || rows.length === 0 ? rows : [rows];
  return R.map(r => `<div class="lab-fr">${r.map(it => Array.isArray(it) ? `<span class="ft" data-h="${hs(it[0])}" style="--bc:${col([].concat(it[0])[0])}"><span class="nb">${[].concat(it[0])[0] + 1}</span>${tex(it[1])}</span>` : `<span class="fx">${tex(it)}</span>`).join('')}</div>`).join('');
}
function topicLinks(def, arch){
  if (typeof ARCHS === 'undefined' || !window.DD) return '';
  const out = [];
  (def.topics || []).forEach(k => { const t = DD.topics[k]; if (!t) return; for (const a of [...ARCHS].sort((x, y) => (y.id === arch) - (x.id === arch))){ const n = a.nodes.find(x => DD.nodeTopic[x.id] === k); if (n){ out.push(`<button type="button" class="lab-tl" data-a="${esc(a.id)}" data-n="${esc(n.id)}">${esc(t.title.split(':')[0])} <span>↗</span></button>`); break; } } });
  return out.length ? `<div class="lab-links"><span class="lab-k">Teoria completa</span>${out.join('')}</div>` : '';
}
function labHTML(L){
  const d = L.def, R = L.R, n = d.steps.length;
  const apps = (d.apps || []).map(a => `<span class="lab-tag apl">${esc(LAB.APPS[a] || a)}</span>`).join('');
  const track = d.steps.map((s, i) => `<button type="button" class="lab-st" data-k="${i}" style="--bc:${col(i)}"><span class="n">${i + 1}</span><span class="t">${rich(s.t).replace(/([\u0370-\u03ff]+)(?![^<]*>)/g, '<span class="nc">$1</span>')}</span><span class="d">${rich(s.d || '')}</span></button>`).join('<span class="lab-ar" aria-hidden="true"><svg viewBox="0 0 20 12"><path d="M1 6H14"/><polygon points="13,2 19,6 13,10"/></svg></span>');
  let dia = '', chart = '', ros = '';
  try { dia = d.diagram(K, R); } catch(e){ console.error('LAB diagram', d.id, e); dia = `<text x="20" y="30" class="t2">erro no diagrama: ${esc(e.message)}</text>`; }
  let spec = null;
  try { spec = d.chart(R); chart = buildChart(L, spec); } catch(e){ console.error('LAB chart', d.id, e); chart = `<svg class="lab-chart" viewBox="0 0 520 300"><text x="20" y="30">erro no gráfico: ${esc(e.message)}</text></svg>`; }
  L.spec = spec;
  ros = ((spec && spec.readouts) || []).map(r => `<span class="lab-ro" data-s="${r.s || 0}" data-h="" style="--bc:${col(r.n ?? r.s ?? 0)}" data-v="${r.v}" data-dec="${r.dec ?? 2}" data-suf="${esc(r.suf || '')}"><b>${rich(r.label)}</b><i>${isFinite(r.v) ? nf(r.v, r.dec ?? 2) + (r.suf || '') : '—'}</i></span>`).join('');
  const head = L.compact ? `<header class="lab-hd"><div class="lab-tags"><span class="lab-tag fam">${esc(FAM[d.fam].name)}</span><span class="lab-tag ex ${d.exec}">${EXEC[d.exec]}</span></div><div class="lab-ctl"><button type="button" class="lab-play">▶ Executar</button><button type="button" class="lab-prev" aria-label="Passo anterior">←</button><button type="button" class="lab-next" aria-label="Próximo passo">→</button></div></header>`
    : `<header class="lab-hd"><div class="lab-id"><span class="lab-no">${String(L.num || 0).padStart(2, '0')}</span><div><h3 class="lab-nm">${esc(d.name)}</h3><p class="lab-tt">${esc(d.title)}</p></div></div><div class="lab-ctl"><button type="button" class="lab-play">▶ Executar</button><button type="button" class="lab-prev" aria-label="Passo anterior">←</button><button type="button" class="lab-next" aria-label="Próximo passo">→</button></div>
       <div class="lab-tags"><span class="lab-tag tipo">${esc(TIPO[d.tipo].name)}</span><span class="lab-sep">›</span><span class="lab-tag fam">${esc(FAM[d.fam].name)}</span>${apps}<span class="lab-tag ex ${d.exec}">${EXEC[d.exec]}</span></div></header>`;
  const cards = L.compact ? '' : `<div class="lab-cards">${[['O que é', d.oque], ['Quando usar', d.quando], ['Limite', d.limite]].filter(c => c[1]).map(c => `<div><h5>${c[0]}</h5><p>${rich(c[1])}</p></div>`).join('')}</div>`;
  return `<article class="lab ${L.compact ? 'compact' : ''}" data-lab="${esc(d.id)}" id="${L.compact ? '' : (L.top ? 'topo-' : 'lab-') + esc(d.id)}">
    ${head}
    <div class="lab-track">${track}</div>
    <div class="lab-main">
      <figure class="lab-dia"><figcaption><span class="lab-k">Diagrama técnico</span><span class="lab-stepno"></span></figcaption>
        <svg class="lab-svg" viewBox="0 0 ${d.W} ${d.H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Diagrama técnico de ${esc(d.name)}">${dia}</svg></figure>
      <figure class="lab-res"><figcaption><span class="lab-k">Resultado da execução</span><span class="lab-ros">${ros}</span></figcaption>${chart}
        ${d.execNote ? `<p class="lab-exn">${rich(d.execNote)}</p>` : ''}</figure>
    </div>
    <div class="lab-math">
      <div class="lab-fm"><span class="lab-k">Fórmula</span><div class="lab-fx">${fmHTML(d.formula)}</div></div>
      <div class="lab-lv"><span class="lab-k">Ao vivo</span><div class="lab-live"></div></div>
      <div class="lab-cap" aria-live="polite"></div>
    </div>
    ${cards}${L.compact ? '' : topicLinks(d, L.arch)}
  </article>`;
}
function countUp(el){
  const v = +el.dataset.v, dec = +el.dataset.dec, suf = el.dataset.suf || '', i = el.querySelector('i');
  if (!isFinite(v) || !i) return;
  if (NOFX || document.documentElement.classList.contains('lab-qa')){ i.textContent = nf(v, dec) + suf; return; }
  const t0 = performance.now(), D = 950;
  const tick = t => { const u = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - u, 3); i.textContent = nf(v * e, dec) + suf; if (u < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function apply(L, k){
  const d = L.def, n = d.steps.length, root = L.root; L.k = k;
  root.style.setProperty('--ac', col(Math.max(0, k)));
  root.querySelectorAll('[data-s]').forEach(e => {
    const on = +e.dataset.s <= k;
    if (on && !e.classList.contains('in') && e.classList.contains('lab-ro')) countUp(e);
    e.classList.toggle('in', on);
  });
  root.querySelectorAll('[data-h]').forEach(e => {
    const h = e.getAttribute('data-h').trim();
    if (!h){ e.classList.remove('hot', 'past'); return; }
    const Ls = h.split(/\s+/).map(Number), on = Ls.includes(k);
    e.classList.toggle('hot', on); e.classList.toggle('past', !on && Math.max(...Ls) < k);
  });
  root.querySelectorAll('.lab-st').forEach(b => { const i = +b.dataset.k; b.classList.toggle('on', i === k); b.classList.toggle('done', i < k); });
  const sn = root.querySelector('.lab-stepno'); if (sn) sn.textContent = k < 0 ? '' : `passo ${k + 1} / ${n}`;
  const s = d.steps[k], cap = root.querySelector('.lab-cap'), lv = root.querySelector('.lab-live');
  if (s){
    cap.innerHTML = `<span class="cn" style="--bc:${col(k)}">${k + 1}</span><div><b>${rich(s.t)}</b> ${rich(s.cap || '')}</div>`;
    let live = '';
    try { live = s.live ? s.live(L.R) : (d.live ? d.live(L.R) : ''); } catch(e){ console.error('LAB live', d.id, k, e); }
    lv.innerHTML = live ? tex(live) : '<span class="lab-nolive">—</span>';
    lv.style.setProperty('--bc', col(k));
    lv.classList.remove('flash'); void lv.offsetWidth; lv.classList.add('flash');
    cap.classList.remove('flash'); void cap.offsetWidth; cap.classList.add('flash');
  } else if (k < 0){ cap.innerHTML = ''; lv.innerHTML = ''; }
}
function settle(L){
  const d = L.def, n = d.steps.length; apply(L, n - 1);
  L.root.querySelectorAll('[data-h]').forEach(e => e.classList.remove('hot', 'past'));
  L.root.classList.add('settled');
  const cap = L.root.querySelector('.lab-cap'), lv = L.root.querySelector('.lab-live');
  cap.innerHTML = `<span class="cn all">✓</span><div><b>Execução completa.</b> ${rich(d.summary || 'Todas as peças estão montadas e em operação; clique em um passo para revisitá-lo.')}</div>`;
  let live = ''; try { live = d.live ? d.live(L.R) : (d.steps[n - 1].live ? d.steps[n - 1].live(L.R) : ''); } catch(e){}
  lv.innerHTML = live ? tex(live) : '<span class="lab-nolive">—</span>'; lv.style.setProperty('--bc', 'var(--lab-ac)');
  const sn = L.root.querySelector('.lab-stepno'); if (sn) sn.textContent = 'execução completa';
  L.root.querySelectorAll('.lab-st').forEach(b => { b.classList.remove('on'); b.classList.add('done'); });
}
function stop(L){ clearTimeout(L.timer); L.timer = null; L.playing = false; L.root.classList.remove('playing'); const b = L.root.querySelector('.lab-play'); if (b) b.textContent = '▶ Executar'; }
function play(L, from = 0){
  stop(L); const n = L.def.steps.length; L.playing = true; L.root.classList.add('playing'); L.root.classList.remove('settled');
  const b = L.root.querySelector('.lab-play'); if (b) b.textContent = '❚❚ Pausar';
  let k = from;
  const go = () => {
    const ms = L.def.steps[k].ms || LAB.STEP_MS; L.root.style.setProperty('--stepms', ms + 'ms');
    apply(L, k);
    L.timer = setTimeout(() => { if (k < n - 1){ k++; go(); } else { stop(L); settle(L); } }, ms);
  };
  go();
}
function goStep(L, k){ stop(L); L.root.classList.remove('settled'); apply(L, Math.max(0, Math.min(L.def.steps.length - 1, k))); }
function wire(L){
  const r = L.root;
  r.querySelectorAll('.lab-st').forEach(b => b.onclick = () => goStep(L, +b.dataset.k));
  const pb = r.querySelector('.lab-play'); if (pb) pb.onclick = () => { if (L.playing) stop(L); else play(L, (L.k >= 0 && L.k < L.def.steps.length - 1 && !r.classList.contains('settled')) ? L.k : 0); };
  const pv = r.querySelector('.lab-prev'); if (pv) pv.onclick = () => goStep(L, (L.k < 0 ? 0 : L.k - 1));
  const nx = r.querySelector('.lab-next'); if (nx) nx.onclick = () => goStep(L, r.classList.contains('settled') ? 0 : L.k + 1);
  r.querySelectorAll('.lab-tl').forEach(b => b.onclick = () => { if (window.DD) DD.goto(b.dataset.a, b.dataset.n); });
  r.addEventListener('mouseenter', () => { LAB.focus = L; });
}
LAB.mount = function(def, host, opts = {}){
  const L = {def, uid:'lb' + (++UID), k:-1, timer:null, playing:false, compact:!!opts.compact, top:!!opts.top, arch:opts.arch, num:opts.num, started:false};
  L.R = getR(def);
  host.innerHTML = labHTML(L);
  L.root = host.querySelector('.lab'); L.svgs = [...L.root.querySelectorAll('svg.lab-svg, svg.lab-chart')];
  wire(L); LAB.inst.add(L);
  if (NOFX || opts.final){ settle(L); L.started = true; } else apply(L, -1);
  return L;
};
LAB.destroy = L => { stop(L); LAB.inst.delete(L); LAB.live.delete(L); if (LAB.focus === L) LAB.focus = null; };
LAB.play = play; LAB.apply = apply; LAB.settle = settle; LAB.stop = stop;

/* ---------- visibilidade: autoplay, pausa das animações fora da tela, cursor de varredura ---------- */
function watch(L, rootEl, thr = .3){
  if (!('IntersectionObserver' in window)){ if (!L.started){ L.started = true; play(L, 0); } return; }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting){
      LAB.live.add(L); L.svgs.forEach(s => { try { s.unpauseAnimations(); } catch(_){} });
      if (!L.started){ L.started = true; if (!NOFX) play(L, 0); }
    } else { LAB.live.delete(L); L.svgs.forEach(s => { try { s.pauseAnimations(); } catch(_){} }); }
  }), {root:rootEl || null, threshold:thr});
  io.observe(L.root); L.io = io;
}
LAB.watch = watch;
(function loop(t){
  if (!NOFX) LAB.live.forEach(L => {
    if (!L.scans || !L.scans.length) return;
    L.root.querySelectorAll('.lys').forEach(g => {
      const P = L.scans[+g.dataset.scan]; if (!P || P.length < 2) return;
      if (!g.classList.contains('in')) return;
      const u = ((t / 5200) % 1), f = u * (P.length - 1), i = Math.floor(f), a = f - i, p = P[i], q = P[Math.min(P.length - 1, i + 1)];
      const x = p[0] + (q[0] - p[0]) * a, y = p[1] + (q[1] - p[1]) * a;
      const ln = g.querySelector('.sg'), c = g.querySelector('.sc');
      ln.setAttribute('x1', f1(x)); ln.setAttribute('x2', f1(x)); c.setAttribute('cx', f1(x)); c.setAttribute('cy', f1(y));
    });
  });
  requestAnimationFrame(loop);
})(0);
document.addEventListener('keydown', e => {
  const L = LAB.focus; if (!L || !L.root || !document.body.contains(L.root)) return;
  if (!(LAB.pageOpen || document.getElementById('drawer')?.classList.contains('open'))) return;
  if (e.key === 'ArrowRight'){ goStep(L, L.root.classList.contains('settled') ? 0 : L.k + 1); e.stopImmediatePropagation(); }
  if (e.key === 'ArrowLeft'){ goStep(L, L.k - 1); e.stopImmediatePropagation(); }
}, true);

/* ---------- página do laboratório ---------- */
const state = {mode:'tipo', app:null, solo:null};
LAB.pageOpen = false;
function stageEl(){ return document.querySelector('.stage'); }
function counts(){ const fams = new Set(LAB.defs.map(d => d.fam)), tipos = new Set(LAB.defs.map(d => d.tipo)); return {m:LAB.defs.length, f:fams.size, t:tipos.size}; }
function pageShell(){
  const c = counts();
  const appsUsed = Object.keys(LAB.APPS).filter(a => LAB.defs.some(d => d.apps.includes(a)));
  return `<header class="lp-hd">
      <div class="lp-kick">Laboratório · Parte VII</div>
      <h2>Modelos em execução</h2>
      <p class="lp-lead">Cada modelo aparece montado por dentro: o <b>diagrama técnico</b> se constrói peça por peça, a <b>fórmula</b> acende o termo correspondente, a linha <b>ao vivo</b> mostra os números da execução e o <b>gráfico de resultado</b> é calculado aqui mesmo, sobre dados sintéticos reprodutíveis. A cor de cada passo é a mesma nas quatro peças.</p>
      <div class="lp-stats"><span><b>${c.m}</b> modelos</span><span><b>${c.t}</b> tipos</span><span><b>${c.f}</b> famílias</span><span><b>${appsUsed.length}</b> aplicações</span></div>
    </header>
    <nav class="lp-bar" aria-label="Organização do laboratório">
      <div class="lp-row"><span class="lab-k">Organizar por</span><div class="lp-seg"><button type="button" data-mode="tipo" class="on">Tipo › Família</button><button type="button" data-mode="app">Aplicação</button></div>
        <div class="lp-tabs" id="lpTabs"></div></div>
      <div class="lp-row"><span class="lab-k">Aplicação</span><div class="lp-apps"><button type="button" data-app="" class="on">Todas</button>${appsUsed.map(a => `<button type="button" data-app="${a}">${esc(LAB.APPS[a])} <i>${LAB.defs.filter(d => d.apps.includes(a)).length}</i></button>`).join('')}</div></div>
    </nav>
    <div class="lp-list" id="lpList"></div>`;
}
let slotIO = null;
function destroyAll(){ LAB.inst.forEach(L => { if (!L.compact && !L.top){ L.io && L.io.disconnect(); LAB.destroy(L); } }); if (slotIO) slotIO.disconnect(); }
function renderList(){
  const list = document.getElementById('lpList'); if (!list) return;
  destroyAll();
  let defs = LAB.sorted(); const numOf = new Map(defs.map((d, i) => [d.id, i + 1]));
  if (state.solo) defs = defs.filter(d => d.id === state.solo);
  if (state.app) defs = defs.filter(d => d.apps.includes(state.app));
  const groups = [];
  if (state.mode === 'tipo'){
    LAB.TIPOS.forEach(t => { const ds = defs.filter(d => d.tipo === t.id); if (!ds.length) return;
      groups.push({id:'t-' + t.id, name:t.name, d:t.d, sub:LAB.FAMS.filter(f => f.tipo === t.id).map(f => ({name:f.name, ds:ds.filter(d => d.fam === f.id)})).filter(f => f.ds.length)}); });
  } else {
    Object.keys(LAB.APPS).forEach(a => { const ds = defs.filter(d => d.apps[0] === a || (state.app === a && d.apps.includes(a))); if (!ds.length) return;
      groups.push({id:'a-' + a, name:LAB.APPS[a], d:'Modelos cuja aplicação principal é ' + LAB.APPS[a].toLowerCase() + '.', sub:LAB.TIPOS.map(t => ({name:t.name, ds:ds.filter(d => d.tipo === t.id)})).filter(f => f.ds.length)}); });
  }
  list.innerHTML = groups.map((g, gi) => `<section class="lp-sec" id="lp-${g.id}"><div class="lp-sh"><span class="lp-sn">${state.mode === 'tipo' ? 'Tipo ' + (gi + 1) : 'Aplicação'}</span><h3>${esc(g.name)}</h3><p>${esc(g.d)}</p></div>
      ${g.sub.map(f => `<div class="lp-fam"><h4><span>${state.mode === 'tipo' ? 'Família' : 'Tipo'}</span>${esc(f.name)} <i>${f.ds.length} ${f.ds.length > 1 ? 'modelos' : 'modelo'}</i></h4>
        ${f.ds.map(d => `<div class="lab-slot" data-id="${esc(d.id)}" data-num="${numOf.get(d.id)}"></div>`).join('')}</div>`).join('')}</section>`).join('') || '<p class="lp-empty">Nenhum modelo nesta combinação de filtros.</p>';
  const tabs = document.getElementById('lpTabs');
  tabs.innerHTML = groups.map(g => `<a href="#" data-go="lp-${g.id}">${esc(g.name)} <i>${M.sum(g.sub.map(f => f.ds.length))}</i></a>`).join('');
  tabs.querySelectorAll('a').forEach(a => a.onclick = e => { e.preventDefault(); const el = document.getElementById(a.dataset.go); if (el) scrollToEl(el); });
  const st = stageEl();
  slotIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ buildSlot(e.target); slotIO.unobserve(e.target); } }), {root:st, rootMargin:'900px 0px'});
  list.querySelectorAll('.lab-slot').forEach(s => slotIO.observe(s));
}
function buildSlot(slot){
  if (slot.dataset.built) return slot._L; slot.dataset.built = '1';
  const def = LAB.byId[slot.dataset.id]; if (!def) return null;
  const L = LAB.mount(def, slot, {num:+slot.dataset.num}); slot._L = L; slot.style.minHeight = '';
  watch(L, stageEl()); return L;
}
function scrollToEl(el){ const st = stageEl(); if (!st) return; const top = el.getBoundingClientRect().top - st.getBoundingClientRect().top + st.scrollTop - 74; st.scrollTo({top, behavior:NOFX ? 'auto' : 'smooth'}); }
LAB.open = function(opt = {}){
  const st = stageEl(), pg = document.getElementById('labPage'); if (!st || !pg) return;
  if (typeof closeDrawer === 'function') closeDrawer();
  if (!pg.dataset.built){ pg.innerHTML = pageShell(); pg.dataset.built = '1'; wirePage(pg); }
  if (opt.solo !== undefined && opt.solo !== state.solo){ state.solo = opt.solo; renderList(); }
  else if (!pg.querySelector('.lab-slot, .lp-empty')) renderList();
  st.classList.add('labMode'); LAB.pageOpen = true;
  document.querySelectorAll('.archBtn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.labTocBtn').forEach(b => b.classList.toggle('active', b.dataset.tipo === (opt.tipo || '') || (!opt.tipo && b.dataset.tipo === '')));
  const lb = document.getElementById('labBtn'); if (lb) lb.classList.add('active');
  let target = null;
  if (opt.id){ if (state.app && !LAB.byId[opt.id]?.apps.includes(state.app)){ state.app = null; syncApps(pg); renderList(); } const slot = pg.querySelector(`.lab-slot[data-id="${opt.id}"]`); if (slot){ buildSlot(slot); target = slot; } }
  else if (opt.tipo){ if (state.mode !== 'tipo'){ state.mode = 'tipo'; syncMode(pg); renderList(); } target = document.getElementById('lp-t-' + opt.tipo); }
  if (target) setTimeout(() => scrollToEl(target), 30); else st.scrollTo({top:0});
  try { history.replaceState(null, '', '#lab' + (opt.id ? '/' + opt.id : opt.tipo ? '/' + opt.tipo : '')); } catch(e){}
};
LAB.close = function(){
  const st = stageEl(); if (!st || !LAB.pageOpen) return;
  st.classList.remove('labMode'); LAB.pageOpen = false;
  LAB.inst.forEach(L => { if (!L.compact) stop(L); });
  LAB.live.forEach(L => { if (!L.compact) LAB.live.delete(L); });
  document.querySelectorAll('.labTocBtn').forEach(b => b.classList.remove('active'));
  const lb = document.getElementById('labBtn'); if (lb) lb.classList.remove('active');
  st.scrollTo({top:0});
};
function syncMode(pg){ pg.querySelectorAll('.lp-seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === state.mode)); }
function syncApps(pg){ pg.querySelectorAll('.lp-apps button').forEach(b => b.classList.toggle('on', (b.dataset.app || null) === state.app)); }
function wirePage(pg){
  pg.querySelectorAll('.lp-seg button').forEach(b => b.onclick = () => { state.mode = b.dataset.mode; syncMode(pg); renderList(); });
  pg.querySelectorAll('.lp-apps button').forEach(b => b.onclick = () => { state.app = b.dataset.app || null; syncApps(pg); renderList(); });
}

/* ---------- integração: barra lateral, sumário, painel de aprofundamento ---------- */
function sidebar(){
  const shelf = document.getElementById('shelfBtn');
  if (shelf && !document.getElementById('labBtn')){
    const c = counts();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'labBtn'; b.id = 'labBtn';
    b.innerHTML = `<span class="labIco" aria-hidden="true"><svg viewBox="0 0 34 34"><rect x="2" y="9" width="11" height="9" rx="2"/><rect x="21" y="3" width="11" height="9" rx="2"/><rect x="21" y="21" width="11" height="9" rx="2"/><path d="M13 13.5h4v-6h4M17 13.5v12h4"/><circle class="d1" r="1.8"><animateMotion dur="2.2s" repeatCount="indefinite" path="M13 13.5h4v-6h4"/></circle><circle class="d2" r="1.8"><animateMotion dur="2.6s" begin="-1s" repeatCount="indefinite" path="M13 13.5h4v12h4"/></circle></svg></span><span><b>Modelos em execução</b><small>${c.m} modelos · diagrama, fórmula e resultado</small></span>`;
    b.onclick = () => LAB.open({});
    shelf.insertAdjacentElement('afterend', b);
  }
  const menu = document.getElementById('menu');
  if (menu && !menu.querySelector('.labToc')){
    const sec = document.createElement('div'); sec.className = 'labToc';
    sec.innerHTML = `<div class="menuSection"><span>Parte VII</span>Laboratório: modelos em execução</div>` + LAB.TIPOS.filter(t => LAB.defs.some(d => d.tipo === t.id)).map((t, i) => { const n = LAB.defs.filter(d => d.tipo === t.id).length, fams = LAB.FAMS.filter(f => f.tipo === t.id && LAB.defs.some(d => d.fam === f.id)).map(f => f.name); return `<button type="button" class="labTocBtn" data-tipo="${t.id}"><span class="num">L${i + 1}</span><strong>${esc(t.name)}</strong><small>${n} ${n > 1 ? 'modelos' : 'modelo'} · ${esc(fams.join(' · '))}</small></button>`; }).join('');
    menu.appendChild(sec);
    sec.querySelectorAll('.labTocBtn').forEach(b => b.onclick = () => LAB.open({tipo:b.dataset.tipo}));
  }
}
function drawerHook(){
  if (!window.DD || DD._labHooked) return; DD._labHooked = true;
  const orig = DD.render;
  DD.render = function(n){
    LAB.inst.forEach(L => { if (L.compact){ L.io && L.io.disconnect(); LAB.destroy(L); } });
    orig.apply(this, arguments);
    try {
      const t = DD.topicFor(n), ids = t && LAB.byTopic[t.key]; if (!ids || !ids.length) return;
      const body = document.getElementById('ddBody'), after = document.getElementById('dd-deep') || document.getElementById('dd-flow');
      const sec = document.createElement('section'); sec.className = 'ddSec ddLabSec'; sec.id = 'dd-lab'; sec.style.setProperty('--i', 2);
      sec.innerHTML = `<h3 class="ddH">Modelo em execução</h3><p class="ddLabLead">Diagrama técnico, fórmula e resultado sincronizados: cada passo acende a peça, o termo e a camada do gráfico na mesma cor.</p>`;
      if (after && after.nextSibling) body.insertBefore(sec, after.nextSibling); else body.appendChild(sec);
      ids.forEach(id => {
        const def = LAB.byId[id]; const host = document.createElement('div'); sec.appendChild(host);
        if (ids.length > 1) host.insertAdjacentHTML('beforebegin', `<h4 class="ddLabSub">${esc(def.name)}</h4>`);
        const L = LAB.mount(def, host, {compact:true}); watch(L, document.getElementById('drawer'));
        const go = document.createElement('button'); go.type = 'button'; go.className = 'ddLabGo'; go.innerHTML = `Ampliar no laboratório <span>↗</span>`;
        go.onclick = () => LAB.open({id}); host.appendChild(go);
      });
      const nav = document.getElementById('ddNav'), tb = nav && nav.querySelector('[data-s="deep"]');
      const nb = document.createElement('button'); nb.type = 'button'; nb.dataset.s = 'lab'; nb.textContent = 'Execução'; nb.className = 'ddNavLab';
      nb.onclick = () => { const dr = document.getElementById('drawer'); dr.scrollTo({top:sec.offsetTop - 64, behavior:'smooth'}); };
      if (tb && tb.nextSibling) nav.insertBefore(nb, tb.nextSibling); else if (nav) nav.appendChild(nb);
    } catch(e){ console.error('LAB drawer', e); }
  };
}
function routing(){
  if (typeof window.loadArch === 'function' && !window.loadArch._lab){
    const orig = window.loadArch; window.loadArch = function(){ LAB.close(); return orig.apply(this, arguments); }; window.loadArch._lab = true;
  }
  const h = decodeURIComponent((window.__initHash ?? location.hash).slice(1));
  if (/^lab(\/|$)/.test(h)){
    const p = h.split('/')[1] || '';
    const g = document.getElementById('onboardingGuide'); if (g) g.classList.remove('show');
    setTimeout(() => LAB.open(LAB.byId[p] ? {id:p} : TIPO[p] ? {tipo:p} : {}), 60);
  }
}

/* ---------- ganchos de QA (scripts/ts_atlas_lab/qa.py) ---------- */
window.__lab = {
  ids: () => LAB.sorted().map(d => d.id),
  solo(id, k, compact){
    const def = LAB.byId[id]; if (!def) return null;
    document.documentElement.classList.add('lab-qa');
    let L;
    if (compact){
      LAB.close(); let host = document.getElementById('labQaHost');
      if (!host){ host = document.createElement('div'); host.id = 'labQaHost'; document.body.appendChild(host); }
      host.innerHTML = ''; L = LAB.mount(def, host, {compact:true});
    } else { const qh = document.getElementById('labQaHost'); if (qh) qh.remove(); LAB.open({solo:id}); const slot = document.querySelector(`.lab-slot[data-id="${id}"]`); L = buildSlot(slot); }
    L.started = true; stop(L);
    if (k === 'all' || k == null) settle(L); else { L.root.classList.remove('settled'); apply(L, +k); }
    const r = L.root.getBoundingClientRect(); return {x:r.left + scrollX, y:r.top + scrollY, w:r.width, h:r.height};
  },
  unsolo(){ document.documentElement.classList.remove('lab-qa'); state.solo = null; renderList(); },
  lint(id){
    const def = LAB.byId[id]; if (!def) return ['id desconhecido'];
    const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;width:1180px;visibility:hidden'; document.body.appendChild(host);
    const L = LAB.mount(def, host, {final:true}); const iss = []; L.root.querySelectorAll('.pt').forEach(c => c.remove());
    const svg = L.root.querySelector('.lab-svg'), vb = svg.viewBox.baseVal;
    svg.querySelectorAll('g.bx').forEach(g => {
      const r = g.querySelector('rect, circle.core'); if (!r) return; const rb = r.getBBox();
      g.querySelectorAll(':scope > text').forEach(t => { const b = t.getBBox(); if (b.width > rb.width - 4 || b.height > rb.height + 2) iss.push(`texto estoura a caixa: "${t.textContent}" (${b.width.toFixed(0)} > ${(rb.width - 4).toFixed(0)})`); });
    });
    [...svg.children].forEach(e => { if (!e.getBBox) return; try { const b = e.getBBox(); if (b.width + b.height === 0) return; if (b.x < vb.x - 1 || b.y < vb.y - 1 || b.x + b.width > vb.x + vb.width + 1 || b.y + b.height > vb.y + vb.height + 1) iss.push(`peça fora do viewBox: ${(e.textContent || e.getAttribute('class') || e.tagName).slice(0, 40)} [${b.x.toFixed(0)},${b.y.toFixed(0)},${b.width.toFixed(0)}×${b.height.toFixed(0)}]`); } catch(_){} });
    const texts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim()).map(t => ({t, b:t.getBBox()}));
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++){
      const a = texts[i].b, b = texts[j].b, ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (ox > 1.5 && oy > 2.5 && ox * oy > .18 * Math.min(a.width * a.height, b.width * b.height)) iss.push(`textos sobrepostos: "${texts[i].t.textContent}" × "${texts[j].t.textContent}"`);
    }
    const ch = L.root.querySelector('.lab-chart');
    if (ch){ const ct = [...ch.querySelectorAll('.ch-lg text, .lyv text, .lyo text, .lyt text, .lyp text, .lyg text')].map(t => ({t, b:t.getBBox()})); for (let i = 0; i < ct.length; i++) for (let j = i + 1; j < ct.length; j++){ const a = ct[i].b, b = ct[j].b; if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1.5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 2.5) iss.push(`rótulos do gráfico sobrepostos: "${ct[i].t.textContent}" × "${ct[j].t.textContent}"`); } }
    const html = L.root.innerHTML;
    ['NaN', 'undefined', 'Infinity'].forEach(w => { if (html.includes(w)) iss.push('contém ' + w); });
    if (L.root.querySelector('.katex-error')) iss.push('erro KaTeX: ' + L.root.querySelector('.katex-error').getAttribute('title'));
    const n = def.steps.length;
    for (let k = 0; k < n; k++){
      const has = sel => [...L.root.querySelectorAll(sel)].some(e => (e.getAttribute('data-h') || '').split(/\s+/).includes(String(k)));
      if (!has('.lab-svg [data-h]')) iss.push(`passo ${k + 1}: nada acende no diagrama`);
      if (!has('.ft[data-h]')) iss.push(`passo ${k + 1}: nenhum termo da fórmula acende`);
      if (!L.root.querySelector(`.lab-svg [data-s="${k}"]`) && k > 0) iss.push(`passo ${k + 1}: nenhuma peça nova entra no diagrama`);
      if (!L.root.querySelector(`.lab-chart [data-s="${k}"]`)) iss.push(`aviso: passo ${k + 1}: nenhuma camada nova no gráfico`);
      try { const lv = def.steps[k].live ? def.steps[k].live(L.R) : ''; if (!lv) iss.push(`aviso: passo ${k + 1}: sem linha ao vivo`); else if (/NaN|undefined|Infinity/.test(lv)) iss.push(`passo ${k + 1}: linha ao vivo com ${lv.match(/NaN|undefined|Infinity/)[0]}`); } catch(e){ iss.push(`passo ${k + 1}: live lança ${e.message}`); }
    }
    LAB.destroy(L); host.remove();
    return iss;
  }
};

function boot(){ sidebar(); drawerHook(); routing(); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
