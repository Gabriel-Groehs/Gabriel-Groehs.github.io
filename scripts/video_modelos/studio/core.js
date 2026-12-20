/* =====================================================================
   Estúdio de vídeo vertical — núcleo comum (quadro, marca, linha do tempo,
   câmera do diagrama, textos). Cada atlas tem uma "cola" que preenche o
   quadro e reage aos segmentos: intro → passos → resultado → encerramento.
   ===================================================================== */
(function(){
'use strict';
const ST = window.STUDIO = {};
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
ST.$ = $; ST.$$ = $$;
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
ST.esc = esc;
const clamp = (v,a=0,b=1) => Math.max(a, Math.min(b, v));
const easeIO = t => { t = clamp(t); return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2; };
const lerp = (a,b,t) => a + (b-a)*t;
ST.clamp = clamp; ST.easeIO = easeIO; ST.lerp = lerp;

const LOGO = '<svg class="lg" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><g transform="translate(50 50) rotate(45) translate(-50 -50)"><rect x="12" y="21.5" width="76" height="8"/><rect x="12" y="70.5" width="76" height="8"/><rect x="21.5" y="12" width="8" height="76"/><rect x="70.5" y="12" width="8" height="76"/></g><g transform="translate(50 50) rotate(-20) scale(1.04)"><path d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/><path transform="rotate(120)" d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/><path transform="rotate(240)" d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/></g></g></svg>';
ST.LOGO = LOGO;
const CRED = 'Mestrado em Computação Aplicada · UNIVALI';
ST.CRED = CRED;
/* formato: 9:16 (Reels/Shorts/TikTok, padrão) ou 4:5 (?fmt=45, feed do LinkedIn/Instagram) */
const FMT = ST.FMT = new URLSearchParams(location.search).get('fmt') === '45' ? '45' : '916';
if (FMT === '45') document.documentElement.classList.add('f45');
/* tema: escuro (padrão) ou claro (window.VTHEME = 'light', V03: diagrama → fórmula → gráfico empilhados) */
const LIGHT = ST.LIGHT = window.VTHEME === 'light';
if (LIGHT) document.documentElement.classList.add('lt');
/* tipografia por formato: [máx, mín, caracteres] */
ST.TY = FMT === '45'
  ? {cap:[14.5, 12.5, 170], hook:[16, 13.5, 160], take:[14.5, 12.5, 120], res:[14.5, 12.5, 170]}
  : {cap:[14.5, 12.5, 140], hook:[15.5, 13, 125], take:[15.5, 13, 100], res:[14.5, 12.5, 140]};
window.VFONTK = 1.2;   /* texto dos gráficos em canvas do motor DL */
/* referência completa com autores e ano em destaque */
ST.refHTML = function(t){
  const s = String(t || ''), m = /^(.*?)\s*\((\d{4}[a-z]?)\)\.?\s*(.*)$/.exec(s);
  if (!m) return esc(s);
  return `<b class="au">${esc(m[1])}</b> <span class="yr">(${m[2]})</span>. ${esc(m[3])}`;
};

/* ---------- quadro ---------- */
ST.frame = function(o){
  const v = document.createElement('div');
  v.className = 'v' + (FMT === '45' ? ' f45' : '') + (LIGHT ? ' lt' : ''); v.id = o.rootId || 'V';
  v.innerHTML = `
  <div class="bg"></div>
  <header class="brand">${LOGO}<div class="nm"><b>Gabriel Groehs</b><span>${CRED}</span></div><span class="chip" style="--fc:${o.chipColor||'var(--vgold)'}"><i></i>${esc(o.atlas)}</span></header>
  <div class="prog" id="prog"></div>
  <section class="ttl"><div class="eye">${o.eye||''}${o.chip?`<em class="fam" style="--fc:${o.chipColor||'var(--vgold)'}">${esc(o.chip)}</em>`:''}</div><h1 id="vName">${esc(o.name)}</h1>${o.full?`<div class="full">${o.full}</div>`:''}${o.ref?`<div class="rf" id="vRf">${ST.refHTML(o.ref)}</div>`:(o.by?`<div class="by">${o.by}</div>`:'')}</section>
  <section class="stage" id="vStage"><div class="kick" id="vKick"><span class="pill" id="vPill">${esc(o.pill||'visão geral')}</span><span id="vKickT">${esc(o.kick||'diagrama técnico')}</span></div>
    <div class="dia" id="vDia"></div>
    <div class="res" id="vRes"></div></section>
  <section class="cap" id="vCap"></section>
  <section class="fm" id="vFm"></section>
  <footer class="foot"><span class="url">${o.url||''}</span><span class="sp"></span>${o.footR||''}</footer>
  <div class="ov end"><div class="box">${LOGO}<div class="nm">Gabriel Groehs</div><div class="cred">${CRED}</div><div class="t">${esc(o.atlas)}</div>
    <div class="ref" id="vRef"></div><div class="cta">${esc(o.cta||'Atlas completo com diagrama interativo')}</div><div class="url">${o.urlFull||''}</div><div class="nx" id="vNext"></div></div></div>`;
  document.body.prepend(v);
  ST.root = v;
  fitTitle();
  const rf = $('#vRf'); if (rf) ST.fit(rf, {h:true, w:false, max:FMT === '45' ? 11.2 : 12.2, min:9.8});
  return v;
};
function fitTitle(){
  const h = $('#vName'); if (!h) return;
  let fs = FMT === '45' ? 31 : 38; h.style.fontSize = fs + 'px';
  while (h.scrollWidth > h.clientWidth + 1 && fs > 22){ fs -= 1; h.style.fontSize = fs + 'px'; }
}
ST.fitTitle = fitTitle;

/* ---------- plano temporal ---------- */
ST.plan = function(nSteps, o={}){
  const D = o.dur || 60000, I = o.intro != null ? o.intro : 4200, R = o.result != null ? o.result : 9800, O = o.outro != null ? o.outro : 4600;
  const S = D - I - R - O, per = S / Math.max(1, nSteps);
  const segs = [{k:'intro', t0:0, t1:I}];
  for (let i=0; i<nSteps; i++) segs.push({k:'step', i, t0:I + i*per, t1:I + (i+1)*per});
  if (R > 0) segs.push({k:'result', t0:D-O-R, t1:D-O});
  segs.push({k:'outro', t0:D-O, t1:D});
  ST.segs = segs; ST.D = D;
  const pg = $('#prog');
  if (pg) pg.innerHTML = segs.map((s,i) => `<i data-i="${i}" style="flex-grow:${(s.t1-s.t0)/1000}"><b></b></i>`).join('');
  return segs;
};
ST.segAt = t => { const s = ST.segs; for (let i=s.length-1;i>=0;i--) if (t >= s[i].t0) return i; return 0; };
let curSeg = -1;
ST.tick = function(t){
  const si = ST.segAt(t), seg = ST.segs[si];
  if (si !== curSeg){ curSeg = si; ST.segT0 = t; if (ST.onSeg) ST.onSeg(seg, si, t); }
  const bars = $$('#prog i b');
  ST.segs.forEach((s,i) => { const b = bars[i]; if (!b) return; const p = clamp((t - s.t0)/(s.t1 - s.t0)); b.style.width = (p*100).toFixed(2) + '%'; if (ST.segColor) b.parentNode.style.setProperty('--c', ST.segColor(s)); });
  if (ST.onFrame) ST.onFrame(t, seg, (t - seg.t0)/(seg.t1 - seg.t0));
  eqTick(t); flowTick(t);
  camFrame(t);
};
window.__onVT = t => ST.tick(t);

/* ---------- textos ---------- */
/* corta HTML num limite de caracteres, preferindo fim de frase; preserva tags */
ST.trim = function(html, max=230, min=70){
  const d = document.createElement('div'); d.innerHTML = html || '';
  const txt = d.textContent.replace(/\s+/g,' ').trim();
  if (txt.length <= max) return d.innerHTML;
  let cut = -1;
  const re = /[.!?;:](?=\s|$)/g; let m;
  while ((m = re.exec(txt))){ if (m.index + 1 <= max && m.index + 1 >= min) cut = m.index + 1; if (m.index > max) break; }
  let ell = false;
  if (cut < 0){ cut = txt.lastIndexOf(' ', max - 1); ell = true; if (cut < min) cut = max - 1; }
  // percorre nós de texto até o corte
  let n = 0; const walker = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); const kill = []; let node, reached = false;
  const norm = s => s.replace(/\s+/g,' ');
  while ((node = walker.nextNode())){
    if (reached){ kill.push(node); continue; }
    const s = norm(node.nodeValue);
    if (n + s.length >= cut){ node.nodeValue = s.slice(0, Math.max(0, cut - n)).replace(/[,;:\s]+$/,'') + (ell ? '…' : ''); reached = true; }
    else { node.nodeValue = s; n += s.length; }
  }
  kill.forEach(k => k.remove());
  // remove elementos vazios que sobraram
  $$('*', d).reverse().forEach(e => { if (!e.textContent.trim() && !e.querySelector('svg,img,.katex')) e.remove(); });
  return d.innerHTML;
};
ST.plain = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.replace(/\s+/g,' ').trim(); };
/* reduz a fonte até caber (largura e/ou altura) */
ST.fit = function(el, o={}){
  if (!el) return;
  let fs = o.max || parseFloat(getComputedStyle(el).fontSize);
  el.style.fontSize = fs + 'px';
  const over = () => (o.w !== false && el.scrollWidth > el.clientWidth + 1) || (o.h && el.scrollHeight > el.clientHeight + 1);
  while (over() && fs > (o.min || 10)){ fs -= .5; el.style.fontSize = fs + 'px'; }
  if (over() && o.scale){ const k = Math.min(el.clientWidth / el.scrollWidth, o.h ? el.clientHeight / el.scrollHeight : 1); el.style.transformOrigin = 'center'; el.style.transform = `scale(${k.toFixed(3)})`; }
  return fs;
};
ST.restart = el => { if (!el) return; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); };

/* ---------- bilíngue: inglês em destaque, português logo abaixo ---------- */
ST.EN = window.VEN || {};
ST.bi = (en, pt) => en ? `<div class="bi"><p class="en">${en}</p>${pt ? `<p class="pt">${pt}</p>` : ''}</div>` : `<div class="bi"><p class="en">${pt || ''}</p></div>`;
/* reduz inglês e português juntos (português ≈ 76% do inglês) até caber na altura */
ST.fitBi = function(el, max, min){
  if (!el) return;
  /* mede também a caixa da legenda: no 4:5 o texto passava da borda inferior do quadro */
  const en = $('.en', el), pt = $('.pt', el), box = el.closest('.cap') || el; let fs = max;
  const set = () => { en.style.fontSize = fs + 'px'; if (pt) pt.style.fontSize = Math.max(9.5, fs * .76).toFixed(2) + 'px'; };
  const over = () => el.scrollHeight > el.clientHeight + 1 || box.scrollHeight > box.clientHeight + 1;
  if (pt) pt.style.webkitLineClamp = '';
  set();
  while (over() && fs > min){ fs -= .5; set(); }
  if (pt && over()) pt.style.webkitLineClamp = '1';   /* último recurso: a linha em PT vira uma só, nunca meia linha cortada */
};

/* ---------- fórmula viva: escrita símbolo a símbolo + holofote que lê a equação ---------- */
let EQ = null;
ST.animEq = function(root, t, o={}){
  const delay = o.delay != null ? o.delay : 200, gap = o.gap || 60;
  const gl = [];
  $$('.katex-html > .base', root).forEach(b => [...b.children].forEach(c => { if (!c.classList.contains('strut') && c.textContent.trim() && c.offsetParent !== null) gl.push(c); }));
  $$('.gl', root).forEach(c => c.classList.remove('gl')); void root.offsetWidth;
  gl.forEach((c, i) => { c.classList.add('gl'); c.style.animationDelay = (delay + i * gap) + 'ms'; });
  EQ = gl.length ? {gl, t0: t + delay + gl.length * gap + 500} : null;
  return gl;
};
function eqTick(t){
  if (!EQ || !EQ.gl[0].isConnected) return;
  const n = EQ.gl.length, per = 150, L = n + 7, x = (t - EQ.t0) / per;
  const p = x < 0 ? -9 : (x % L) - 1.5;
  EQ.gl.forEach((g, i) => { const d = Math.abs(i - p); const v = d < 2.4 ? Math.pow(Math.cos(d / 2.4 * Math.PI / 2), 2) : 0; g.style.setProperty('--g', v.toFixed(3)); });
}

/* ---------- diagrama vivo: partículas de sinal correm pelas setas em destaque ---------- */
let FLOW = [];
ST.flow = function(svg, t){
  $$('.vflow', svg).forEach(e => e.remove()); FLOW = [];
  const hot = $$('.hot', svg).filter(e => !e.classList.contains('plate') && !e.closest('defs,marker'));
  const all = [];
  hot.forEach(e => (e.matches('path,line,polyline') ? [e] : $$('path,line,polyline', e)).forEach(q => { if (!all.includes(q) && !q.closest('defs,marker')) all.push(q); }));
  const cand = all.map(q => {
    const cs = getComputedStyle(q);
    if (cs.stroke === 'none' || parseFloat(cs.strokeWidth) === 0 || cs.display === 'none' || +cs.opacity === 0) return null;
    if (q.tagName !== 'line' && cs.fill !== 'none' && !/rgba\(.*,\s*0\)$/.test(cs.fill)) return null;
    let len = 0; try { len = q.getTotalLength(); } catch (e) {}
    if (len < 40) return null;
    return {q, len, arrow: cs.markerEnd !== 'none' || cs.markerStart !== 'none' || q.hasAttribute('marker-end'), col: cs.stroke};
  }).filter(Boolean);
  const arrows = cand.filter(c => c.arrow);
  const use = (arrows.length ? arrows : cand).slice(0, 18);
  const NS = 'http://www.w3.org/2000/svg';
  use.forEach((c, i) => {
    const mk = (r, o) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('r', r); e.setAttribute('class', 'vflow'); e.style.cssText = LIGHT ? `fill:${c.col};opacity:${o};pointer-events:none;stroke:#fff;stroke-width:1;filter:drop-shadow(0 0 3px ${c.col})` : `fill:#fff6dc;opacity:${o};pointer-events:none;filter:drop-shadow(0 0 3px ${c.col}) drop-shadow(0 0 7px ${c.col})`; if (c.q.getAttribute('transform')) e.setAttribute('transform', c.q.getAttribute('transform')); c.q.parentNode.insertBefore(e, c.q.nextSibling); return e; };
    FLOW.push(Object.assign(c, {h: mk(3.4, 1), tl: mk(2.1, .55), t0: t, ph: (i * .37) % 1, per: Math.max(650, Math.min(2200, c.len / .12))}));
  });
};
function flowTick(t){
  for (const f of FLOW){
    if (!f.q.isConnected) continue;
    const u = (((t - f.t0) / f.per + f.ph) % 1 + 1) % 1, ut = Math.max(0, u - .09);
    const a = f.q.getPointAtLength(u * f.len), b = f.q.getPointAtLength(ut * f.len), fade = Math.sin(Math.PI * u);
    f.h.setAttribute('cx', a.x.toFixed(2)); f.h.setAttribute('cy', a.y.toFixed(2)); f.h.style.opacity = (.25 + .75 * fade).toFixed(3);
    f.tl.setAttribute('cx', b.x.toFixed(2)); f.tl.setAttribute('cy', b.y.toFixed(2)); f.tl.style.opacity = (.45 * fade).toFixed(3);
  }
}

/* ---------- câmera do diagrama (viewBox animado) ---------- */
const CAM = ST.cam = {svg:null, full:null, from:null, to:null, t0:0, dur:1200, drift:0, seg0:0, segDur:1};
ST.camSetup = function(svg, vb){
  CAM.svg = svg; CAM.vb = vb;
  const r = svg.getBoundingClientRect(); CAM.aspect = r.width / r.height;
  CAM.full = fitAspect({x:vb[0]-8, y:vb[1]-8, w:vb[2]+16, h:vb[3]+16}, CAM.aspect);
  CAM.cur = CAM.from = CAM.to = CAM.full; setVB(CAM.full);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
};
function fitAspect(r, A){
  let {x,y,w,h} = r; const cx = x + w/2, cy = y + h/2;
  if (w/h < A) w = h*A; else h = w/A;
  return {x:cx-w/2, y:cy-h/2, w, h};
}
function setVB(r){ if (CAM.svg) CAM.svg.setAttribute('viewBox', `${r.x.toFixed(2)} ${r.y.toFixed(2)} ${r.w.toFixed(2)} ${r.h.toFixed(2)}`); }
/* retângulo que enquadra elementos (em unidades do viewBox) */
ST.bboxOf = function(els){
  const svg = CAM.svg; if (!svg || !els.length) return null;
  const inv = svg.getScreenCTM().inverse();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const vbA = CAM.vb[2]*CAM.vb[3];
  for (const el of els){
    let b; try { b = el.getBBox(); } catch(e){ continue; }
    if (!b || (b.width === 0 && b.height === 0)) continue;
    const m = inv.multiply(el.getScreenCTM());
    const pts = [[b.x,b.y],[b.x+b.width,b.y],[b.x,b.y+b.height],[b.x+b.width,b.y+b.height]].map(([x,y]) => [m.a*x+m.c*y+m.e, m.b*x+m.d*y+m.f]);
    const xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    if ((bx1-bx0)*(by1-by0) > vbA*.55) continue;
    x0 = Math.min(x0, bx0); y0 = Math.min(y0, by0); x1 = Math.max(x1, bx1); y1 = Math.max(y1, by1);
  }
  if (x1 < x0) return null;
  return {x:x0, y:y0, w:x1-x0, h:y1-y0};
};
/* alvo de câmera a partir de um bbox: margem, zoom máximo, dentro do quadro inteiro */
ST.camTarget = function(bb, o={}){
  const F = CAM.full; if (!bb) return F;
  const pad = o.pad != null ? o.pad : 30, minW = Math.max(F.w / (o.maxZoom || 2.3), o.minW || 0);
  let r = {x:bb.x-pad, y:bb.y-pad, w:bb.w+2*pad, h:bb.h+2*pad};
  if (r.w < minW){ r.x -= (minW-r.w)/2; r.w = minW; }
  r = fitAspect(r, CAM.aspect);
  if (r.w >= F.w*.92) return F;
  // mantém dentro do quadro inteiro
  if (r.x < F.x) r.x = F.x; if (r.y < F.y) r.y = F.y;
  if (r.x + r.w > F.x + F.w) r.x = F.x + F.w - r.w; if (r.y + r.h > F.y + F.h) r.y = F.y + F.h - r.h;
  if (r.h > F.h){ r.y = F.y + F.h/2 - r.h/2; }
  return r;
};
ST.camGo = function(target, t, o={}){
  CAM.from = CAM.cur || CAM.full; CAM.to = target; CAM.t0 = t; CAM.dur = o.dur || 1200; CAM.drift = o.drift != null ? o.drift : .035; CAM.seg0 = t; CAM.segDur = o.segDur || 6000;
  CAM.to2 = o.to2 || null; CAM.panDur = o.panDur || 3000; CAM.hold = o.hold || 0;
};
/* câmera de leitura: zoom mínimo para o texto do diagrama ficar legível no celular
   (unit = corpo típico do texto em unidades do viewBox, px = tamanho mínimo na tela em px CSS).
   Se as peças do passo não cabem nesse zoom, devolve dois enquadramentos e a câmera desliza de um ao outro. */
ST.READ = {px:12.5, unit:11, maxZoom:2.3};   /* zoom ≈ 2×: lê-se o texto e ainda se vê o que liga com o quê */
ST.camReadable = function(bb, o={}){
  const F = CAM.full, svg = CAM.svg; if (!bb || !svg) return {to:F};
  const sw = svg.getBoundingClientRect().width || 1, sFull = sw / F.w;
  const zMin = Math.max(1, (o.px || ST.READ.px) / ((o.unit || ST.READ.unit) * sFull));
  const W = F.w / zMin, H = W / CAM.aspect, pad = o.pad != null ? o.pad : 24;
  const bw = bb.w + 2*pad, bh = bb.h + 2*pad;
  if (bw <= W && bh <= H) return {to:ST.camTarget(bb, {pad, maxZoom:Math.max(zMin, o.maxZoom || ST.READ.maxZoom)})};
  const cx = bb.x + bb.w/2, cy = bb.y + bb.h/2;
  const clampR = r => { r.x = Math.max(F.x, Math.min(F.x + F.w - r.w, r.x)); r.y = Math.max(F.y, Math.min(F.y + F.h - r.h, r.y)); return r; };
  let a, b;
  if (bw / W >= bh / H){   // desliza na horizontal, seguindo o fluxo da esquerda para a direita
    const y = cy - H/2; a = clampR({x:bb.x - pad, y, w:W, h:H}); b = clampR({x:bb.x + bb.w + pad - W, y, w:W, h:H});
  } else {
    const x = cx - W/2; a = clampR({x, y:bb.y - pad, w:W, h:H}); b = clampR({x, y:bb.y + bb.h + pad - H, w:W, h:H});
  }
  return {to:a, to2:b};
};
function camFrame(t){
  if (!CAM.svg || !CAM.to) return;
  const p = easeIO((t - CAM.t0) / CAM.dur);
  const a = CAM.from, b = CAM.to;
  let r = {x:lerp(a.x,b.x,p), y:lerp(a.y,b.y,p), w:lerp(a.w,b.w,p), h:lerp(a.h,b.h,p)};
  if (CAM.to2 && t > CAM.t0 + CAM.dur + (CAM.hold || 0)){ const q = easeIO((t - CAM.t0 - CAM.dur - (CAM.hold || 0)) / CAM.panDur), c = CAM.to2; r = {x:lerp(b.x,c.x,q), y:lerp(b.y,c.y,q), w:lerp(b.w,c.w,q), h:lerp(b.h,c.h,q)}; }
  const d = CAM.drift * clamp((t - CAM.seg0) / CAM.segDur);   // leve aproximação contínua (Ken Burns)
  if (d){ const cx = r.x + r.w/2, cy = r.y + r.h/2; r.w *= 1-d; r.h *= 1-d; r.x = cx - r.w/2; r.y = cy - r.h/2; }
  CAM.cur = r; setVB(r);
  const z = CAM.full.w / r.w, zl = $('#vZoom'); if (zl) zl.textContent = z > 1.08 ? `zoom ${z.toFixed(1).replace('.',',')}×` : '';
}
ST.camFrame = camFrame;

/* ---------- pronto ---------- */
ST.ready = async function(){
  try { await document.fonts.ready; } catch(e){}
  const fams = ['700 20px Spectral','italic 700 20px Spectral','italic 500 20px Spectral','500 14px "Source Sans 3"','700 14px "Source Sans 3"','600 12px "Source Code Pro"','700 12px "Source Code Pro"','italic 20px KaTeX_Math','20px KaTeX_Main'];
  try { await Promise.all(fams.map(f => document.fonts.load(f))); } catch(e){}
  try { await document.fonts.ready; } catch(e){}
  window.__studioReady = true;
};
window.addEventListener('error', e => { if (!window.__studioReady) window.__studioError = String(e.message || e); });
})();
