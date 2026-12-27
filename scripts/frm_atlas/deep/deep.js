<script id="frm2-deep">
/* Lição dissertativa por leitura: prosa longa, fórmula remontada termo a termo, gráfico de sensibilidade e referências no fim.
   Também move a navegação para a barra superior e deixa a lateral para o plano de estudo. */
(function(){
'use strict';
const J = id => { try { return JSON.parse(document.getElementById(id).textContent); } catch (e) { return null; } };
const DP = J('frm27-deep') || {}, DOI = J('frm27-doi') || {};
const DATA = FRM2.curriculum;
FRM2.deep = DP;
const T = o => o == null ? '' : typeof o === 'string' ? o : (tr(o.pt || '', o.en || '') || o.en || o.pt || '');
const md = s => esc(s).replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>').replace(/\$([^$]+)\$([.,;:)]*)/g, (_, x, z)=>'<span class="dp-im">' + mx(unesc(x)) + z + '</span>');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const paras = s => String(s || '').split(/\n\s*\n/).filter(Boolean).map(p=>'<p>' + md(p.trim()) + '</p>').join('');

/* ---------- mini-notação → MathML: \frac{}{} \sqrt{} \text{} \sum \int _ ^ e @id{...} para marcar um termo ---------- */
function mx(src, disp){
 const s = String(src); let i = 0;
 const E = x => esc(x);
 const group = () => { while (s[i] === ' ') i++; if (s[i] === '{'){ i++; const r = seq('}'); i++; return '<mrow>' + r + '</mrow>'; } return atom(); };
 function atom(){
  while (s[i] === ' ') i++;
  const c = s[i];
  if (c === '{'){ return group(); }
  if (c === '@'){ i++; let id = ''; while (/[A-Za-z0-9]/.test(s[i] || '')) id += s[i++]; const g = group(); return '<mrow class="tm" data-t="' + id + '">' + g + '</mrow>'; }
  if (c === '\\'){ i++; let n = ''; while (/[a-zA-Z]/.test(s[i] || '')) n += s[i++];
   if (n === 'frac'){ const a = group(), b2 = group(); return '<mfrac>' + a + b2 + '</mfrac>'; }
   if (n === 'sqrt') return '<msqrt>' + group() + '</msqrt>';
   if (n === 'hat' || n === 'bar') return '<mover accent="true">' + group() + '<mo stretchy="false">' + (n === 'hat' ? '^' : '¯') + '</mo></mover>';
   if (n === 'text'){ while (s[i] === ' ') i++; i++; let t = ''; while (i < s.length && s[i] !== '}') t += s[i++]; i++; return '<mtext>' + E(t) + '</mtext>'; }
   if (n === 'sum') return '<mo class="big" data-lim="1">∑</mo>'; if (n === 'int') return '<mo class="big">∫</mo>'; if (n === 'prod') return '<mo class="big" data-lim="1">∏</mo>';
   return '<mi mathvariant="normal">' + E(n) + '</mi>'; }
  if (/[0-9]/.test(c)){ let n = ''; while (/[0-9.,]/.test(s[i] || '') && !(/[.,]/.test(s[i]) && !/[0-9]/.test(s[i + 1] || ''))) n += s[i++]; return '<mn>' + E(n) + '</mn>'; }
  if (/[A-Za-z\u0370-\u03ff\u1d00-\u1dbfℓ]/.test(c)){ let n = ''; while (/[A-Za-z\u0370-\u03ff\u1d00-\u1dbfℓ]/.test(s[i] || '')) n += s[i++]; return n.length > 1 ? '<mi mathvariant="normal">' + E(n) + '</mi>' : '<mi>' + E(n) + '</mi>'; }
  if (/[-−+]/.test(c)){ const q = s.slice(0, i).replace(/@[A-Za-z0-9]+\{|[\s{]/g, '').slice(-1); if (!q || /[=(<>≤≥≈×·,\[+\-−/]/.test(q)){ i++; return '<mo form="prefix" lspace="0" rspace="0">' + (c === '+' ? '+' : '−') + '</mo>'; } }
  i++; return '<mo' + (/[()[\]|]/.test(c) ? ' stretchy="true"' : '') + '>' + E(c === '-' ? '−' : c === '*' ? '·' : c) + '</mo>';
 }
 function seq(end){
  let o = '';
  while (i < s.length && s[i] !== end){
   if (s[i] === ' '){ i++; continue; }
   let a = atom(), sub = null, sup = null;
   while (s[i] === ' ' && /[_^]/.test(s[i + 1] || '')) i++;
   while (s[i] === '_' || s[i] === '^'){ const k = s[i++], g = group(); if (k === '_') sub = g; else sup = g; }
   if (sub !== null || sup !== null){ const lim = /data-lim/.test(a); a = sub !== null && sup !== null ? (lim ? '<munderover>' : '<msubsup>') + a + sub + sup + (lim ? '</munderover>' : '</msubsup>') : sub !== null ? (lim ? '<munder>' : '<msub>') + a + sub + (lim ? '</munder>' : '</msub>') : '<msup>' + a + sup + '</msup>'; }
   o += a;
  }
  return o;
 }
 const body = seq('\u0000');
 return '<math' + (disp ? ' display="block"' : '') + '><mrow>' + body + '</mrow></math>';
}
FRM2.mx = mx;

/* ---------- avaliação numérica (mesmas funções em calc_env do Python) ---------- */
const erf = x => { const t = 1 / (1 + .5 * Math.abs(x)), y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return x >= 0 ? y : -y; };
const cdf = x => .5 * (1 + erf(x / Math.SQRT2)), pdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
const inv = p => { if (!(p > 0 && p < 1)) return NaN; let a = -9, b2 = 9; for (let k = 0; k < 60; k++){ const m = (a + b2) / 2; if (cdf(m) < p) a = m; else b2 = m; } return (a + b2) / 2; };
const ENV = {N:cdf, n:pdf, Ninv:inv, exp:Math.exp, ln:Math.log, sqrt:Math.sqrt, abs:Math.abs, max:Math.max, min:Math.min, floor:Math.floor, pi:Math.PI, iff:(c, a, b2)=>c ? a : b2};
const FN = {};
function ev(expr, v){
 const ks = Object.keys(v), key = expr + '|' + ks.join();
 if (!FN[key]) FN[key] = Function(...Object.keys(ENV), ...ks, '"use strict";return (' + expr + ')');
 try { return FN[key](...Object.values(ENV), ...ks.map(k=>v[k])); } catch (e) { return NaN; }
}
FRM2.deepEval = ev;
const nf = (x, d, f) => { if (!isFinite(x)) return '—'; const L = state.lang === 'en' ? 'en-US' : 'pt-BR'; if (f === 'pct') return (x * 100).toLocaleString(L, {minimumFractionDigits:d ?? 2, maximumFractionDigits:d ?? 2}) + '%'; if (d == null) d = Math.abs(x) >= 1000 ? 0 : Math.abs(x) >= 10 ? 2 : 4; return x.toLocaleString(L, {minimumFractionDigits:d, maximumFractionDigits:d}).replace(/^-/, '−'); };
const tick = x => { const L = state.lang === 'en' ? 'en-US' : 'pt-BR'; if (Math.abs(x) >= 1e6) return (x / 1e6).toLocaleString(L, {maximumFractionDigits:2}) + 'M'; return x.toLocaleString(L, {maximumFractionDigits:Math.abs(x) >= 100 ? 0 : Math.abs(x) >= 1 ? 2 : 4}).replace(/^-/, '−'); };

/* ---------- gráfico cartesiano ---------- */
const COL = ['#1f5f99','#c2851f','#7a5ca8'];
function niceTicks(a, b2, n){ const r = (b2 - a) / n, p = Math.pow(10, Math.floor(Math.log10(r || 1))), m = r / p, st = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p, o = []; for (let t = Math.ceil(a / st - 1e-9) * st; t <= b2 + st * 1e-9; t += st) o.push(Math.abs(t) < st * 1e-9 ? 0 : t); return o; }
/* spec: {x:{label,min,max,pct}, y:{label,min,max,pct}, curves:[{name,f:x=>y,dash,fill:[a,b]}], vl:[{x,label}], pts:[{x,y,label}]} */
function xy(sp){
 const W = 620, H = 330, l = 66, r = 18, t = 22, bt = 48, n = 160, X = [], cs = sp.curves;
 for (let i = 0; i <= n; i++) X.push(sp.x.min + (sp.x.max - sp.x.min) * i / n);
 const V = cs.map(c=>X.map(c.f)); let lo = Infinity, hi = -Infinity;
 V.flat().concat((sp.pts || []).map(p=>p.y)).forEach(y=>{ if (isFinite(y)){ lo = Math.min(lo, y); hi = Math.max(hi, y); } });
 if (!isFinite(lo)){ lo = 0; hi = 1; } if (lo > 0 && lo < .45 * hi) lo = 0; if (hi < 0 && hi > .45 * lo) hi = 0;
 if (sp.cap && V.length > 1){ const m = V[0].filter(isFinite), M1 = Math.max(...m), M0 = Math.min(...m), R1 = (M1 - M0) || Math.abs(M1); hi = Math.min(hi, M1 + 1.2 * R1); lo = Math.max(lo, Math.min(0, M0) - 1.2 * R1 * (lo < 0 ? 1 : 0)); }
 if (hi - lo < 1e-12){ const k = Math.abs(hi) * .1 || 1; lo -= k; hi += k; } else { const k = (hi - lo) * .06; hi += k; if (lo !== 0) lo -= k; }
 if (sp.y.min != null) lo = sp.y.min; if (sp.y.max != null) hi = sp.y.max;
 const px = x => l + (x - sp.x.min) / (sp.x.max - sp.x.min) * (W - l - r), py = y => H - bt - (y - lo) / (hi - lo) * (H - t - bt);
 const fx = x => sp.x.pct ? tick(x * 100) + '%' : tick(x), fy = y => sp.y.pct ? tick(y * 100) + '%' : tick(y);
 let g = '';
 niceTicks(lo, hi, 5).forEach(y=>g += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + py(y) + '" y2="' + py(y) + '" class="gr' + (y === 0 ? ' ax' : '') + '"/><text x="' + (l - 7) + '" y="' + (py(y) + 4) + '" text-anchor="end">' + fy(y) + '</text>');
 niceTicks(sp.x.min, sp.x.max, 6).forEach(x=>g += '<line x1="' + px(x) + '" x2="' + px(x) + '" y1="' + (H - bt) + '" y2="' + (H - bt + 4) + '" class="ax"/><text x="' + px(x) + '" y="' + (H - bt + 17) + '" text-anchor="middle">' + fx(x) + '</text>');
 g += '<text x="' + ((l + W - r) / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="lb">' + esc(T(sp.x.label)) + '</text><text x="12" y="13" class="lb">' + esc(T(sp.y.label)) + '</text>';
 g += '<clipPath id="cp' + (++UID) + '"><rect x="' + l + '" y="' + t + '" width="' + (W - l - r) + '" height="' + (H - t - bt) + '"/></clipPath><g clip-path="url(#cp' + UID + ')">';
 cs.forEach((c, k)=>{ if (c.fill){ const [a, b2] = c.fill, P = X.map((x, i)=>[x, V[k][i]]).filter(p=>p[0] >= a && p[0] <= b2 && isFinite(p[1])); if (P.length > 1) g += '<path d="M' + px(P[0][0]) + ' ' + py(Math.max(lo, 0)) + P.map(p=>'L' + px(p[0]) + ' ' + py(p[1])).join('') + 'L' + px(P[P.length - 1][0]) + ' ' + py(Math.max(lo, 0)) + 'Z" fill="' + COL[k] + '" opacity=".2"/>'; } });
 cs.forEach((c, k)=>{ let d = '', pen = false; X.forEach((x, i)=>{ const y = V[k][i]; if (!isFinite(y)){ pen = false; return; } d += (pen ? 'L' : 'M') + px(x).toFixed(1) + ' ' + py(y).toFixed(1); pen = true; }); g += '<path d="' + d + '" fill="none" stroke="' + COL[k] + '" stroke-width="2.4"' + (c.dash ? ' stroke-dasharray="7 5"' : '') + '/>'; });
 g += '</g>';
 (sp.vl || []).filter(v=>isFinite(v.x) && v.x >= sp.x.min && v.x <= sp.x.max).forEach((v, k, A)=>{ const rt = px(v.x) > W * .72 || (px(v.x) > W * .3 && A.some(o=>o.x > v.x && px(o.x) - px(v.x) < 90)); g += '<line x1="' + px(v.x) + '" x2="' + px(v.x) + '" y1="' + t + '" y2="' + (H - bt) + '" stroke="#32495b" stroke-width="1.2" stroke-dasharray="4 4"/><text x="' + (px(v.x) + (rt ? -5 : 5)) + '" y="' + (t + 12 + k * 15) + '" text-anchor="' + (rt ? 'end' : 'start') + '" class="dl">' + esc(T(v.label)) + '</text>'; });
 (sp.pts || []).filter(p=>isFinite(p.y)).forEach(p=>{ const rt = px(p.x) > W * .7; g += '<circle cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="5.5" fill="' + (p.c || COL[0]) + '" stroke="#fffdf9" stroke-width="2"/>' + (p.label ? '<text x="' + (px(p.x) + (rt ? -9 : 9)) + '" y="' + (py(p.y) - 9) + '" text-anchor="' + (rt ? 'end' : 'start') + '" class="dl">' + esc(T(p.label)) + '</text>' : ''); });
 const svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(T(sp.y.label) + ' × ' + T(sp.x.label)) + '">' + g + '<g class="hv"><line y1="' + t + '" y2="' + (H - bt) + '"/></g></svg>';
 const leg = cs.length > 1 ? '<div class="dp-leg no-gl">' + cs.map((c, k)=>'<span><i style="border-top:3px ' + (c.dash ? 'dashed' : 'solid') + ' ' + COL[k] + '"></i>' + esc(T(c.name)) + '</span>').join('') + '</div>' : '';
 return {html:'<div class="dp-xy">' + leg + svg + '<div class="dp-ro" aria-live="off">' + esc(tr('Passe o mouse no gráfico para ler os valores.','Hover the chart to read values.')) + '</div></div>', bind:el=>{
  const sv = el.querySelector('svg'), hv = el.querySelector('.hv'), ro = el.querySelector('.dp-ro');
  sv.onpointermove = e => { const q = sv.getBoundingClientRect(), k = Math.max(0, Math.min(1, ((e.clientX - q.left) / q.width * W - l) / (W - l - r))), x = sp.x.min + k * (sp.x.max - sp.x.min); hv.setAttribute('transform', 'translate(' + px(x) + ',0)'); hv.classList.add('on'); ro.innerHTML = '<b>' + esc(T(sp.x.label)) + ' = ' + fx(x) + '</b>' + cs.map((c, j)=>' · <i style="background:' + COL[j] + '"></i>' + esc(cs.length > 1 ? T(c.name) : T(sp.y.label)) + ' ' + fy(c.f(x))).join(''); };
  sv.onpointerleave = () => hv.classList.remove('on');
 }};
}
let UID = 0;

/* ---------- fórmula remontada ---------- */
const FM = {};
function formulaHTML(f, key){
 FM[key] = f;
 const c = f.calc;
 let h = '<div class="dp-fig dp-f" data-f="' + key + '"><div class="dp-fh no-gl"><span>' + esc(tr('Fórmula remontada','Formula rebuilt')) + '</span><b>' + esc(T(f.name)) + '</b></div><div class="dp-eq">' + mx(f.tex, true) + '</div>';
 h += '<div class="dp-pl"><button class="outline" data-p="play">▶ ' + esc(tr('Remontar passo a passo','Rebuild step by step')) + '</button><button class="outline" data-p="prev" aria-label="' + esc(tr('Passo anterior','Previous step')) + '">‹</button><span class="dp-n"></span><button class="outline" data-p="next" aria-label="' + esc(tr('Próximo passo','Next step')) + '">›</button><button class="outline" data-p="all">' + esc(tr('Fórmula inteira','Full formula')) + '</button></div>';
 h += '<ol class="dp-st">' + f.steps.map((s, i)=>'<li data-i="' + i + '"><button class="dp-sb" type="button">' + (i + 1) + '</button><div><h5>' + (s.tex ? '<span class="dp-sx">' + mx(s.tex) + '</span> ' : '') + esc(T(s.h)) + '</h5><p>' + md(T(s.t)) + '</p></div></li>').join('') + '</ol>';
 if (c) h += '<div class="dp-calc"><div class="dp-ch"><h5>' + esc(tr('A mesma fórmula com números, e o que a faz mudar','The same formula with numbers, and what moves it')) + '</h5>' + (c.context ? '<p>' + md(T(c.context)) + '</p>' : '') + '</div><div class="dp-num no-gl"></div><div class="dp-g"><div class="dp-vars">' + c.vars.map(v=>'<label><span><b>' + mx(v.sym) + '</b> ' + esc(T(v.name)) + '</span><output data-o="' + v.id + '"></output><input type="range" data-v="' + v.id + '" min="' + v.min + '" max="' + v.max + '" step="' + (v.step || (v.max - v.min) / 100) + '" value="' + v.val + '"></label>').join('') + '<button class="outline dp-rs">↺ ' + esc(tr('Valores do exemplo','Example values')) + '</button></div><div class="dp-c1"><div class="dp-ct"><label>' + esc(tr('Variar no eixo x: ','Vary on the x-axis: ')) + '<select>' + c.vars.map(v=>'<option value="' + v.id + '"' + (v.id === (c.x || c.vars[0].id) ? ' selected' : '') + '>' + esc(T(v.name)) + '</option>').join('') + '</select></label></div><div class="dp-sw"></div></div></div><div class="dp-tor no-gl"></div>' + (c.read ? '<div class="dp-read"><b>' + esc(tr('Como interpretar. ','How to read this. ')) + '</b>' + md(T(c.read)) + '</div>' : '') + '</div>';
 return h + '</div>';
}
function bindFormula(el){
 const f = FM[el.dataset.f], c = f.calc, eq = el.querySelector('.dp-eq'), n = f.steps.length; let k = n, tm = 0;
 const all = [...eq.querySelectorAll('.tm')], lis = [...el.querySelectorAll('.dp-st li')];
 const stop = () => { clearInterval(tm); tm = 0; el.querySelector('[data-p=play]').textContent = '▶ ' + tr('Remontar passo a passo','Rebuild step by step'); };
 const set = q => { k = q; const seen = new Set(), now = new Set(k < n ? f.steps[k].on || [] : []); for (let i = 0; i <= Math.min(k, n - 1); i++) (f.steps[i].on || []).forEach(x=>seen.add(x));
  all.forEach(m=>{ const t = m.dataset.t, inner = [...m.querySelectorAll('.tm')].some(z=>seen.has(z.dataset.t)); m.classList.toggle('off', k < n && !seen.has(t) && !inner); m.classList.toggle('now', k < n && now.has(t)); });
  eq.classList.toggle('step', k < n); lis.forEach((li, i)=>li.classList.toggle('on', i === k)); el.querySelector('.dp-n').textContent = k < n ? (k + 1) + ' / ' + n : n + tr(' passos',' steps'); };
 el.querySelector('.dp-pl').onclick = e => { const b2 = e.target.closest('[data-p]'); if (!b2) return; const p = b2.dataset.p;
  if (p === 'play'){ if (tm) return stop(); set(0); b2.textContent = '❚❚ ' + tr('Pausar','Pause'); tm = setInterval(()=>{ if (!el.isConnected || k >= n - 1){ stop(); if (el.isConnected) setTimeout(()=>{ if (!tm) set(n); }, 0); } else set(k + 1); }, 3200); return; }
  stop(); set(p === 'all' ? n : p === 'next' ? (k >= n ? 0 : Math.min(n - 1, k + 1)) : Math.max(0, (k >= n ? n : k) - 1)); };
 lis.forEach((li, i)=>li.querySelector('.dp-sb').onclick = () => { stop(); set(i); });
 all.forEach(m=>m.onclick = () => { const i = f.steps.findIndex(s=>(s.on || []).includes(m.dataset.t)); if (i >= 0){ stop(); set(i); lis[i].scrollIntoView({block:'nearest', behavior:'smooth'}); } });
 set(n);
 if (!c) return;
 const val = Object.fromEntries(c.vars.map(v=>[v.id, v.val])), sel = el.querySelector('select');
 const fm = (v, x) => nf(x, v.d, v.f);
 const draw = () => {
  const y = ev(c.expr, val);
  c.vars.forEach(v=>el.querySelector('[data-o="' + v.id + '"]').textContent = fm(v, val[v.id]));
  const num = c.num ? c.num.replace(/\{\{(\w+)\}\}/g, (_, id)=>{ if (id === 'out') return '\\text{' + fm(c.out, y) + '}'; const v = c.vars.find(z=>z.id === id); if (v) return '\\text{' + (val[id] < 0 ? '(' + fm(v, val[id]) + ')' : fm(v, val[id])) + '}'; const a = (c.aux || []).find(z=>z.id === id); return a ? '\\text{' + nf(ev(a.expr, val), a.d, a.f) + '}' : '?'; }) : '';
  el.querySelector('.dp-num').innerHTML = (num ? mx(num, true) : '') + '<div class="dp-res no-gl">' + esc(T(c.out.name)) + ' = <b>' + fm(c.out, y) + '</b></div>';
  const xv = c.vars.find(v=>v.id === sel.value), at = e2 => x => ev(e2, {...val, [xv.id]:x});
  const G = xy({cap:true, x:{label:xv.name, min:xv.min, max:xv.max, pct:xv.f === 'pct'}, y:{label:c.out.name, pct:c.out.f === 'pct'}, curves:[{name:c.out.name, f:at(c.expr)}, ...(c.compare || []).slice(0, 2).map(q=>({name:q.name, f:at(q.expr), dash:true}))], pts:[{x:val[xv.id], y, label:fm(c.out, y)}]});
  const sw = el.querySelector('.dp-sw'); sw.innerHTML = G.html; G.bind(sw);
  const rows = c.vars.filter(v=>v.shock).map(v=>{ const u = ev(c.expr, {...val, [v.id]:Math.min(v.max, val[v.id] + v.shock)}) - y, d = ev(c.expr, {...val, [v.id]:Math.max(v.min, val[v.id] - v.shock)}) - y; return {v, u, d, m:Math.max(Math.abs(u), Math.abs(d))}; }).filter(q=>isFinite(q.m)).sort((a, b2)=>b2.m - a.m), mxv = Math.max(...rows.map(q=>q.m), 1e-300);
  el.querySelector('.dp-tor').innerHTML = rows.length ? '<h5>' + esc(tr('Sensibilidade: quanto o resultado muda quando cada variável muda sozinha','Sensitivity: how much the result moves when each input moves alone')) + '</h5><table><thead><tr><th>' + esc(tr('Variável e choque','Input and shock')) + '</th><th>' + esc(tr('Choque para baixo','Shock down')) + '</th><th aria-hidden="true"></th><th>' + esc(tr('Choque para cima','Shock up')) + '</th></tr></thead><tbody>' + rows.map(q=>{ const bar = (x, k2)=>'<i style="background:' + COL[k2] + ';width:' + (Math.abs(x) / mxv * 50).toFixed(1) + '%;left:' + (x < 0 ? 50 - Math.abs(x) / mxv * 50 : 50).toFixed(1) + '%;top:' + (k2 ? 3 : 14) + 'px"></i>', sg = x => (x > 0 ? '+' : '') + fm(c.out, x); return '<tr><td>' + mx(q.v.sym) + ' ' + esc(T(q.v.name)) + ' <small>± ' + (q.v.f === 'pct' ? nf(q.v.shock * 100, null) .replace(/([.,]\d*?)0+$/, '$1').replace(/[.,]$/, '') + tr(' p.p.',' pp') : fm(q.v, q.v.shock)) + '</small></td><td class="r">' + sg(q.d) + '</td><td class="b"><span>' + bar(q.d, 1) + bar(q.u, 0) + '</span></td><td>' + sg(q.u) + '</td></tr>'; }).join('') + '</tbody></table><div class="dp-leg no-gl"><span><i style="border-top:7px solid ' + COL[1] + '"></i>' + esc(tr('choque para baixo','shock down')) + '</span><span><i style="border-top:7px solid ' + COL[0] + '"></i>' + esc(tr('choque para cima','shock up')) + '</span></div>' : '';
 };
 el.querySelectorAll('[data-v]').forEach(r=>r.oninput = () => { val[r.dataset.v] = +r.value; draw(); });
 el.querySelector('.dp-rs').onclick = () => { c.vars.forEach(v=>{ val[v.id] = v.val; el.querySelector('[data-v="' + v.id + '"]').value = v.val; }); draw(); };
 sel.onchange = draw; draw();
}

/* ---------- figuras: xy, bars, flow, table ---------- */
function figHTML(g, key){
 FM[key] = g;
 return '<div class="dp-fig dp-x" data-x="' + key + '"><div class="dp-fh no-gl"><span>' + esc(g.type === 'flow' ? tr('Diagrama','Diagram') : g.type === 'table' ? tr('Quadro','Table') : tr('Gráfico','Chart')) + '</span><b>' + esc(T(g.title)) + '</b></div><div class="dp-xb"></div>' + (g.params ? '<div class="dp-vars">' + g.params.map(v=>'<label><span>' + esc(T(v.name)) + '</span><output data-o="' + v.id + '"></output><input type="range" data-v="' + v.id + '" min="' + v.min + '" max="' + v.max + '" step="' + (v.step || (v.max - v.min) / 100) + '" value="' + v.val + '"></label>').join('') + '</div>' : '') + (g.read ? '<div class="dp-read"><b>' + esc(tr('Como ler. ','How to read it. ')) + '</b>' + md(T(g.read)) + '</div>' : '') + '</div>';
}
function bindFig(el){
 const g = FM[el.dataset.x], box = el.querySelector('.dp-xb'), val = Object.fromEntries((g.params || []).map(v=>[v.id, v.val]));
 const draw = () => {
  (g.params || []).forEach(v=>el.querySelector('[data-o="' + v.id + '"]').textContent = nf(val[v.id], v.d, v.f));
  if (g.type === 'xy'){ const q = e2 => typeof e2 === 'number' ? e2 : ev(e2, val);
   const G = xy({x:{...g.x, min:q(g.x.min), max:q(g.x.max)}, y:g.y, curves:g.curves.slice(0, 3).map(c=>({name:c.name, dash:c.dash, f:x=>ev(c.expr, {...val, x}), fill:c.fill ? c.fill.map(q) : null})), vl:(g.vlines || []).map(v=>({x:q(v.at), label:v.label})), pts:(g.points || []).map(p=>({x:q(p.x), y:q(p.y), label:p.label}))}); box.innerHTML = G.html; G.bind(box); return; }
  if (g.type === 'flow'){ box.innerHTML = '<div class="dp-flow">' + g.nodes.map((n, i)=>'<div class="dp-nd"><small>' + (i + 1) + '</small><b>' + esc(T(n.h)) + '</b><p>' + md(T(n.t)) + '</p></div>').join('<span class="dp-ar" aria-hidden="true">→</span>') + '</div>'; return; }
  if (g.type === 'table'){ box.innerHTML = '<div class="dp-tw"><table class="dp-tb"><thead><tr>' + g.head.map(h=>'<th>' + esc(T(h)) + '</th>').join('') + '</tr></thead><tbody>' + g.rows.map(r=>'<tr>' + r.map((x, i)=>i ? '<td>' + md(T(x)) + '</td>' : '<th scope="row">' + md(T(x)) + '</th>').join('') + '</tr>').join('') + '</tbody></table></div>'; return; }
  if (g.type === 'bars'){ const S = g.series.slice(0, 3), m = Math.max(...S.flatMap(s=>s.vals.map(Math.abs)), 1e-300), neg = S.some(s=>s.vals.some(v=>v < 0));
   box.innerHTML = '<div class="dp-bars">' + (S.length > 1 ? '<div class="dp-leg no-gl">' + S.map((s, k)=>'<span><i style="border-top:9px solid ' + COL[k] + '"></i>' + esc(T(s.name)) + '</span>').join('') + '</div>' : '') + g.cats.map((c, i)=>'<div class="dp-br no-gl"><span>' + esc(T(c)) + '</span><div>' + S.map((s, k)=>{ const v = s.vals[i], w = Math.abs(v) / m * (neg ? 42 : 82); return '<div class="dp-bl" title="' + esc(T(c) + ' · ' + T(s.name) + ': ' + nf(v, g.d, g.f)) + '"><i style="background:' + COL[k] + ';width:' + w + '%;margin-left:' + (neg ? (v < 0 ? 50 - w : 50) : 0) + '%"></i><em style="left:' + (neg ? (v < 0 ? 50 : 50 + w) : w) + '%">' + nf(v, g.d, g.f) + '</em></div>'; }).join('') + '</div></div>').join('') + '</div>'; }
 };
 el.querySelectorAll('[data-v]').forEach(r=>r.oninput = () => { val[r.dataset.v] = +r.value; draw(); });
 draw();
}

/* ---------- referências com link ---------- */
const rk = c => String(c).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '').slice(0, 90);
const refURL = r => r.url || DOI[rk(r.cite)] || '';
function refLI(r){ const u = refURL(r); return '<li>' + md(r.cite) + (u ? ' <a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(tr('abrir artigo ↗','open paper ↗')) + '</a>' : '') + ((r.why || r.why_pt) ? '<p>' + md(r.why ? T(r.why) : tr(r.why_pt, r.why_en)) + '</p>' : '') + '</li>'; }
function refsHTML(rd){
 const s = (FRM2.study || {})[rd.c] || {}, d = DP[rd.c] || {}, seen = new Set(), L = [];
 (d.refs || []).concat(s.refs || []).forEach(r=>{ const y = (r.cite.match(/\((\d{4})/) || [])[1], a = norm(r.cite).replace(/[^a-z]/g, '').slice(0, 6), k = a + y; if (!seen.has(k)){ seen.add(k); L.push(r); } });
 return '<section class="paper dp-refs no-gl" id="dpRefs"><div class="kicker">' + esc(tr('Referências','References')) + '</div><h3>' + esc(tr('De onde vêm estas ideias','Where these ideas come from')) + '</h3><ul><li><b>' + esc(tr('Leitura oficial. ','Official reading. ')) + '</b>' + esc(rd.t) + '. ' + esc(rd.b || '') + '</li>' + L.map(refLI).join('') + '</ul><p class="st-note">' + esc(tr('O exame cobra a leitura oficial e seus objetivos. Os artigos servem para aprofundar.','The exam tests the official reading and its objectives. The papers are for going deeper.')) + '</p></section>';
}

/* ---------- lição ---------- */
function lessonHTML(rd){
 const d = DP[rd.c]; if (!d) return '';
 let words = 0; d.sections.forEach(s=>words += T(s.body).split(/\s+/).length + (s.formulas || []).reduce((a, f)=>a + f.steps.reduce((q, z)=>q + T(z.t).split(/\s+/).length, 0), 0));
 let h = '<section class="paper dp-in" id="dpTop"><div class="kicker">' + esc(tr('Lição · texto original, não oficial GARP','Lesson · original text, not official GARP')) + ' · ' + Math.max(1, Math.round(words / 200)) + ' min</div><div class="dp-lead">' + paras(T(d.intro)) + '</div><nav class="dp-toc no-gl" aria-label="' + esc(tr('Nesta lição','In this lesson')) + '">' + d.sections.map((s, i)=>'<a href="#" data-sec="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(T(s.h)) + '</span></a>').join('') + '</nav></section>';
 h += d.sections.map((s, i)=>{ const los = (s.los || []).filter(n=>rd.o[n - 1]);
  return '<section class="paper dp-sec" id="dpS' + i + '"><h3 class="no-gl"><b>' + (i + 1) + '</b>' + esc(T(s.h)) + '</h3><div class="dp-row"><div class="dp-body">' + paras(T(s.body)) + '</div>' + (los.length || s.exam || s.optional ? '<aside class="dp-side">' + (s.optional ? '<p class="dp-op">' + esc(tr('Aprofundamento: não consta nos objetivos da GARP.','Going deeper: not in the GARP objectives.')) + '</p>' : '') + (los.length ? '<h5>' + esc(tr('O que a GARP pede','What GARP asks')) + '</h5>' + los.map(n=>'<p class="dp-lo"><b>LO ' + n + '</b> ' + esc(rd.o[n - 1].t) + '</p>').join('') : '') + (s.exam ? '<h5>' + esc(tr('Na prova','In the exam')) + '</h5><p>' + md(T(s.exam)) + '</p>' : '') + '</aside>' : '') + '</div>' +
   (s.formulas || []).map((f, k)=>formulaHTML(f, rd.c + '.' + i + '.f' + k)).join('') + (s.figs || []).map((g, k)=>figHTML(g, rd.c + '.' + i + '.g' + k)).join('') + (s.after ? '<div class="dp-body dp-af">' + paras(T(s.after)) + '</div>' : '') + '</section>'; }).join('');
 return h;
}
const _ac = FRM2.afterChapter;
FRM2.afterChapter = function(rd){
 if (_ac) _ac(rd);
 const c = $('content'), g = c.querySelector('#stGuide'), nav = c.querySelector('.bottom-nav');
 const rf = c.querySelector('.st-ref'); if (rf) rf.remove();
 if (nav && !c.querySelector('#dpRefs')) nav.insertAdjacentHTML('beforebegin', refsHTML(rd));
 const d = DP[rd.c]; if (!d){ stageSection(rd, g || c.querySelector('.lo-sec')); return; } if (c.querySelector('#dpTop')) return;
 const jb = c.querySelector('.st-jump'); if (jb) jb.parentElement.remove();
 if (g){ g.insertAdjacentHTML('beforebegin', lessonHTML(rd)); g.querySelector('.kicker').textContent = tr('Fixação','Consolidate'); g.querySelector('h3').textContent = tr('Resumo, frases-chave, exemplo e armadilhas','Summary, key statements, example and traps'); }
 bindAll(c); stageSection(rd, c.querySelector('#dpS0'));
};
function bindAll(c){
 c.querySelectorAll('[data-sec]').forEach(a=>a.onclick = e => { e.preventDefault(); $('dpS' + a.dataset.sec).scrollIntoView({behavior:'smooth'}); });
 c.querySelectorAll('.dp-f').forEach(bindFormula); c.querySelectorAll('.dp-x').forEach(bindFig);
}

/* ---------- integração: o palco animado do capítulo dentro da leitura, e o texto da leitura dentro do capítulo ---------- */
let embedding = false;
FRM2.live = id => (state.view === 'lesson' && state.id === id) || (state.view === 'garp' && state.garpLesson === id && !!$('dpStage'));
function stageSection(rd, before){
 const ch = (rd.l || []).map(id=>findLesson(id)).filter(Boolean); if (!ch.length || !before || $('dpStage')) return;
 before.insertAdjacentHTML('beforebegin', '<section class="dp-stg"><div class="dp-sth no-gl"><h3>' + esc(tr('Modelo animado','Animated model')) + '</h3><p>' + esc(tr('Clique em Animar para ver o cálculo percorrer o diagrama, passo a passo. Mude os valores e o gráfico responde. A explicação completa vem logo abaixo.','Press Animate to watch the calculation run through the diagram step by step. Change the inputs and the chart responds. The full explanation follows below.')) + '</p>' + (ch.length > 1 ? '<div class="dp-tabs" role="group">' + ch.map((l, i)=>'<button data-ch="' + l.id + '" aria-pressed="' + (i === 0) + '">' + esc(b(l.title)) + '</button>').join('') + '</div>' : '') + '</div><div id="dpStage"></div></section>');
 const sec = before.previousElementSibling;
 sec.querySelectorAll('[data-ch]').forEach(bt=>bt.onclick = () => { sec.querySelectorAll('[data-ch]').forEach(x=>x.setAttribute('aria-pressed', String(x === bt))); mountStage(findLesson(bt.dataset.ch)); });
 mountStage(ch[0]);
}
function mountStage(l){
 const c = $('content'), host = $('dpStage'), crumb = $('crumb').textContent;
 stopPlay(); stopSweep();
 state.values = l.vars.map(v=>v.value); state.axis = preferredAxis(l); state.chartRange = 'local'; state.step = 0; state.quiz = makeQuestion(l); state.garpLesson = l.id;
 embedding = true; c.id = 'contentOuter'; host.id = 'content';
 try { window.renderLesson(l); } finally { host.id = 'dpStage'; c.id = 'content'; embedding = false; $('crumb').textContent = crumb; }
 host.querySelectorAll('.bottom-nav,.lo-sec,.sources').forEach(x=>x.remove());
 const hd = host.querySelector('.x-head'); if (hd) hd.outerHTML = '<div class="dp-chh"><h4>' + esc(b(l.title)) + '</h4><p>' + esc(b(l.theory)) + '</p></div>';
}
const _rl = window.renderLesson;
window.renderLesson = function(l){
 const r = _rl.apply(this, arguments), c = $('content'), dg = c.querySelector('.x-diag'), nt = c.querySelector('.x-notes');
 if (dg && nt){ const w = document.createElement('div'); w.className = 'dp-lc'; dg.before(w); w.append(dg, nt); }
 if (embedding) return r;
 const rd = FRM2.garp.readingOfLesson(l.id), at = c.querySelector('.x-lesson > .grid2'), nav = c.querySelector('.bottom-nav');
 if (!rd || !at) return r;
 const lg = c.querySelector('.lo-sec');
 at.insertAdjacentHTML('beforebegin', '<div class="dp-from no-gl">' + esc(tr('Leitura GARP ligada a este modelo: ','GARP reading behind this model: ')) + '<button data-go="g/' + rd.c + '">' + esc(rd.c + ' · ' + FRM2.title(rd)) + '</button></div>' + (DP[rd.c] ? lessonHTML(rd) : FRM2.studyHTML(rd)));
 const sr = c.querySelector('.st-ref'); if (sr) sr.remove();
 FRM2.bindStudy(c); bindAll(c);
 if (nav && !c.querySelector('#dpRefs')) nav.insertAdjacentHTML('beforebegin', refsHTML(rd));
 return r;
};

/* ---------- navegação superior ---------- */
const MENU = () => [
 {k:'home', l:'Atlas'}, {k:'study-plan', l:tr('Hoje','Today')},
 {l:tr('Estudar','Study'), i:[['fundamentos', tr('Fundamentos','Fundamentals')], ['formulas', tr('Fórmulas','Formulas')], ['labs', tr('Laboratórios','Labs')], ['glossario', tr('Glossário','Glossary')]]},
 {l:tr('Praticar','Practice'), i:[['treino', tr('Treino por objetivo','Training by objective')], ['simulado-1', tr('Simulado Part I','Mock exam Part I')], ['simulado-2', tr('Simulado Part II','Mock exam Part II')], ['cartoes', tr('Cartões','Flashcards')], ['practice', tr('Exercícios de fórmula','Formula drills')]]},
 {l:tr('Mais','More'), i:[['coverage', tr('Matriz 2027','2027 matrix')], ['sources', tr('Referências','References')], ['tests', tr('Testes do atlas','Atlas tests')], ['@biblioteca.html', tr('Biblioteca de estudos','Study library')]]}];
function topNav(){
 let el = $('topNav');
 if (!el){ el = document.createElement('nav'); el.id = 'topNav'; document.querySelector('.toolbar-actions').before(el);
  el.addEventListener('click', e=>{ const s = e.target.closest('summary'); if (s) el.querySelectorAll('details[open]').forEach(d=>{ if (d !== s.parentElement) d.open = false; }); else if (e.target.closest('button,a')) el.querySelectorAll('details[open]').forEach(d=>d.open = false); });
  document.addEventListener('click', e=>{ if (!el.contains(e.target)) el.querySelectorAll('details[open]').forEach(d=>d.open = false); });
  document.addEventListener('keydown', e=>{ if (e.key === 'Escape') el.querySelectorAll('details[open]').forEach(d=>d.open = false); }); }
 el.setAttribute('aria-label', tr('Navegação principal','Main navigation'));
 const h = location.hash.slice(1) || 'home';
 el.innerHTML = MENU().map(m=>m.i ? '<details' + (m.i.some(x=>x[0] === h) ? ' class="cur"' : '') + '><summary>' + esc(m.l) + '</summary><div>' + m.i.map(([k, l])=>k[0] === '@' ? '<a href="' + k.slice(1) + '">' + esc(l) + '</a>' : '<button data-go="' + k + '"' + (k === h ? ' aria-current="page"' : '') + '>' + esc(l) + '</button>').join('') + '</div></details>' : '<button data-go="' + m.k + '"' + (h === m.k ? ' aria-current="page"' : '') + '>' + esc(m.l) + '</button>').join('');
}
const _uf = window.updateFrame; window.updateFrame = function(){ const r = _uf.apply(this, arguments); topNav(); return r; };
const _nv = window.navigate; window.navigate = function(){ const r = _nv.apply(this, arguments); topNav(); return r; };
document.addEventListener('DOMContentLoaded', ()=>{ topNav(); if (state.view === 'garp' && !document.getElementById('dpRefs')) renderView(); });
})();
</script>
