/* =====================================================================
   Cola do estúdio para o motor do Deep Learning Atlas (DL.model).
   Também serve aos atlas recriados no mesmo formato (VCONF define nome,
   URL e famílias). Roteiro de 60 s:
     intro (visão geral + frase-gancho + trilha) → passos (diagrama com
     câmera, legenda, fórmula, exemplo) → resultado (gráfico calculado) →
     encerramento (referência, link e próximo modelo).
   ===================================================================== */
(function(){
'use strict';
const ST = window.STUDIO, $ = ST.$, $$ = ST.$$, esc = ST.esc;
const QS = new URLSearchParams(location.search);
const C = Object.assign({atlas:'Deep Learning Models Atlas', page:'deep_learning.html', urlShort:'gabriel-groehs.github.io/<b>deep_learning</b>', partLabel:'Parte'}, window.VCONF || {});

function ordered(){
  const fi = k => DL.FAMS.findIndex(f => f.k === k);
  return DL.models.map((m,i) => ({m,i})).sort((a,b) => (fi(a.m.fam)-fi(b.m.fam)) || ((a.m.year||0)-(b.m.year||0)) || (a.i-b.i)).map(x => x.m);
}
const tex = (s, d) => DL.tex(s, d);
const inl = s => String(s||'').split(/(\$[^$]+\$)/).map(p => p.length>2 && p[0]==='$' && p[p.length-1]==='$' ? tex(p.slice(1,-1)) : p).join('');

function start(){
  const order = ordered();
  /* atlas em construção: VCONF.order = [[id, nome], ...] da série completa fixa número, total e próximo */
  const ALL = Array.isArray(C.order) ? C.order : null, posAll = k => ALL ? ALL.findIndex(x => x[0] === k) : -1;
  window.__vlist = order.map(x => ({id:x.id, name:x.name, full:x.full||'', ...(posAll(x.id) >= 0 ? {n:posAll(x.id) + 1} : {})}));
  const id = QS.get('m') || order[0].id;
  const m = DL.byId[id];
  if (!m){ window.__studioError = 'modelo não encontrado: ' + id; return; }
  const q2 = new URLSearchParams(location.search); q2.set('k', '0');
  history.replaceState(null, '', location.pathname + '?' + q2.toString() + '#' + id);
  let idx = order.indexOf(m), next = order[idx+1], total = order.length;
  if (posAll(id) >= 0){ idx = posAll(id); total = ALL.length; const nx = ALL[idx+1]; next = nx ? (DL.byId[nx[0]] || {id:nx[0], name:nx[1]}) : null; }
  const fam = DL.FAMS.find(f => f.k === m.fam) || {n:'', t:'', c:'#d9b25a'};
  const nS = m.steps.length;
  const p0 = (m.refs||[]).find(r => r.k === 'paper') || (m.refs||[])[0];
  /* bilíngue: inglês em destaque (VEN), português abaixo; sem VEN, só português */
  const EN = (ST.EN || {})[m.id] || null, ES = (EN && EN.steps) || [];
  const T = EN ? {model:'Model', part:'Part', ov:'overview', step:(a,b) => `step ${a}/${b}`, dia:'technical diagram', one:'In one sentence', trail:'Model walkthrough', steps:'steps', res:'result', resT:'model result', intu:'Intuition', done:'full model', ref:'Reference', next:'Next in the series', end:'End of the series — save and share', cta:'Full atlas with the interactive diagram', ex:'Example', P:{paper:'reported in the paper', sim:'didactic simulation', calc:'exact computation'}}
    : {model:'Modelo', part:'Parte', ov:'visão geral', step:(a,b) => `passo ${a}/${b}`, dia:'diagrama técnico', one:'Em uma frase', trail:'A trilha do modelo', steps:'passos', res:'resultado', resT:'resultado do modelo', intu:'Intuição', done:'modelo completo', ref:'Referência', next:'Próximo da série', end:'Fim da série — salve e compartilhe', cta:'Atlas completo com diagrama interativo', ex:'Exemplo', P:{paper:'reportado no artigo', sim:'simulação didática', calc:'cálculo exato'}};
  const famT = EN ? ((ST.EN._fam || {})[fam.t] || fam.t) : fam.t;
  const diaT = (EN && EN.diaTitle) || m.diaTitle || m.name;
  const capBi = (en, ptLong, ptShort, ty) => EN && en ? ST.bi(en, ptShort || ST.trim(ptLong || '', ty[2], 60)) : ST.bi('', ST.trim(ptLong || '', ty[2], 60));

  ST.frame({atlas:C.atlas, chip:(fam.n?`${EN ? T.part : C.partLabel} ${fam.n} · `:'') + famT, chipColor:fam.c, pill:T.ov, cta:T.cta,
    eye:`${EN ? (C.unitEN || T.model) : (C.unit||'Modelo')} ${String(idx+1).padStart(2,'0')}/${total}${m.year?' <em>'+m.year+'</em>':''}`,
    name:(EN && EN.name) || m.name, full:(EN && EN.full) || m.full ? esc((EN && EN.full) || m.full) : '', ref:p0 ? p0.t : '', by:`<b>${esc(m.authors||'')}</b>${m.year?' · '+m.year:''}${m.venue?' · <i>'+esc(m.venue)+'</i>':''}`,
    url:C.urlShort, urlFull:`gabriel-groehs.github.io/${C.page}${C.hash===false?'':'#'+id}`, kick:T.dia + ' · ' + diaT,
    footR:`<span class="pv">${nS} ${T.steps} · 60 s</span>`});
  $('#vStage').insertAdjacentHTML('beforeend', '<span class="zoom" id="vZoom"></span>');
  // alvos do motor original
  $('#vDia').innerHTML = '<svg id="dsvg" class="dsvg" role="img"></svg>';
  $('#vRes').innerHTML = '<div class="rh"><span id="prov" class="prov"></span><span class="nm" id="vChartName"></span></div><div class="body" id="resBody"><canvas id="resCanvas"></canvas><div id="ctip"></div></div><div class="lg" id="resLegend"></div>';
  const LIGHT = ST.LIGHT;
  if (!LIGHT) DARKMAP.canvas();
  DL.init();
  const svg = $('#dsvg');
  const dk = () => { if (!LIGHT) DARKMAP.tree(svg); };
  if (!LIGHT) DARKMAP.scopes.push(svg);
  dk();
  const vb = (m.vb || '0 0 960 440').split(/\s+/).map(Number);
  svg.style.removeProperty('--ar');
  ST.camSetup(svg, vb);
  if (LIGHT){   /* plano completo justo no conteúdo: o diagrama ocupa a faixa inteira */
    const cb = ST.bboxOf($$('.bx,.plate,text,.nu,.ten,.tok', svg).filter(e => !e.closest('defs')));
    if (cb && cb.w > 50) ST.cam.full = {x:cb.x - 8, y:cb.y - 6, w:cb.w + 16, h:cb.h + 12};
    /* painel do diagrama na altura natural do desenho inteiro (sem corte): o que sobra vai para o gráfico */
    const F = ST.cam.full, nat = Math.round(540 * F.h / F.w) + 17;
    const dH = ST.FMT === '45' ? Math.max(170, Math.min(262, nat)) : Math.max(200, Math.min(428, nat));
    ST.root.style.setProperty('--dH', dH + 'px');
  }

  const OUT = ST.LIGHT ? (window.VOUT || {})[m.id] || null : null;
  const segs = ST.plan(nS, {result:OUT ? 12000 : (m.charts||[]).length ? 9800 : 0});
  ST.segColor = s => s.k === 'step' ? DL.hue(s.i) : s.k === 'result' ? '#a6e3c4' : '#d9b25a';
  const V = ST.root;
  const cap = $('#vCap'), fm = $('#vFm');

  // fórmula: linhas por passo
  const fmFor = k => (m.fm||[]).filter(f => (f.hot || [f.n]).includes(k));
  let lastFm = null;
  function showFm(list, k){
    if (!list.length){ return; }
    const f = list[0]; lastFm = f;
    const extra = list.length > 1 ? list[1] : null;
    fm.innerHTML = `<div class="fl"><span class="nb" style="background:${DL.hue(f.n)}">${f.n+1}</span><span class="tx">${inl(f.lbl||'')}</span></div>
      <div class="eq w" id="vEq">${tex(f.tex, true)}</div>${stepEx(k)}`;
    const eq = $('#vEq'); ST.fit(eq, {max:ST.FMT === '45' ? 25 : 28, min:13, scale:true, h:true});
    ST.animEq(eq, ST.segT0 || 0);
    fm.classList.remove('pz'); void fm.offsetWidth; fm.classList.add('pz');
    if (extra && eq.scrollWidth <= eq.clientWidth){ /* uma linha basta */ }
  }
  function stepEx(k){
    const s = m.steps[k] || {};
    if (s.ex) return `<div class="ex" id="vEx"><b>${T.ex}</b>${tex(s.ex)}</div>`;
    if (s.sym && s.sym.length) return `<div class="ex syms" id="vEx">${s.sym.slice(0,2).map(y => `<span>${tex(y[0])} ${y[1]}</span>`).join('')}</div>`;
    return '';
  }
  function fitEx(){ const ex = $('#vEx'); if (ex) ST.fit(ex, {max:ST.FMT === '45' ? 12.5 : 14, min:10, scale:true}); }

  function stepCam(k){
    const els = $$('[data-h],[data-s]', svg).filter(e => {
      if (e.classList.contains('plate')) return false;
      const h = (e.getAttribute('data-h')||'').trim().split(/\s+/).filter(Boolean).map(Number);
      return h.includes(k) || (+e.getAttribute('data-s') === k && e.hasAttribute('data-s') && !e.classList.contains('lbl'));
    });
    /* arestas (.ed) têm caixa inflada até a origem: a câmera mira caixas e rótulos */
    const core = els.filter(e => !e.classList.contains('ed'));
    return ST.camReadable(ST.bboxOf(core.length ? core : els), {pad:60});
  }

  ST.onSeg = (seg, si, t) => {
    const dur = seg.t1 - seg.t0;
    if (seg.k === 'intro'){
      DL.apply(nS-1); dk();
      if (LIGHT) chartMount(t);
      V.style.setProperty('--acc', fam.c || '#2f6db5');
      $('#vPill').textContent = T.ov;
      if (LIGHT) ST.camGo(ST.cam.full, t, {dur:1, drift:0}); else CAMzoomOut(t, dur);
      ST.flow(svg, t);
      cap.className = 'cap hook';
      cap.innerHTML = `<div class="lbl">${T.one}</div>${capBi(EN && EN.summary, esc(m.summary||''), EN && EN.summary_pt, ST.TY.hook)}`;
      ST.fitBi($('.bi', cap), ST.TY.hook[0], ST.TY.hook[1]);
      cap.style.height = '';
      fm.innerHTML = `<div class="fl"><span class="tx" style="font-family:var(--vmono);font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--vgold)">${T.trail} · ${nS} ${T.steps}</span></div>
        <div class="trk">${m.steps.map((s,i) => `<span style="--bc:${DL.hue(i)};animation-delay:${300 + i*160}ms"><i>${i+1}</i>${esc((ES[i] && ES[i].t) || s.t)}</span>`).join('')}</div>`;
    } else if (seg.k === 'step'){
      const k = seg.i, s = m.steps[k] || {};
      DL.apply(k); dk();
      V.style.setProperty('--acc', DL.hue(k));
      $('#vPill').textContent = T.step(k+1, nS);
      if (LIGHT){   /* todo -> aproximação leve na etapa (só se ela cabe inteira) -> todo de novo */
        const Z = lightZoom(k);
        if (Z) ST.camGo(Z, t, {dur:1500, drift:0, to2:ST.cam.full, hold:Math.max(600, dur - 1500 - 1700 - 900), panDur:1700});
        else ST.camGo(ST.cam.full, t, {dur:600, drift:0});
      }
      else { const R = stepCam(k); ST.camGo(R.to, t, {dur:1100, drift:R.to2 ? 0 : .03, segDur:dur, to2:R.to2, panDur:Math.max(1500, dur - 1100 - 700)}); }
      ST.flow(svg, t);
      const e = ES[k] || {}, dd = (EN && e.d) || s.d;
      cap.className = 'cap';
      cap.innerHTML = `<div class="ct"><span class="nb">${k+1}</span><span>${esc(e.t || s.t || '')}</span>${e.t && e.t !== s.t ? `<span class="tp">${esc(s.t||'')}</span>` : ''}${dd?`<span class="d">${inl(dd)}</span>`:''}</div>${capBi(e.cap, s.cap, e.pt, ST.TY.cap)}`;
      ST.fitBi($('.bi', cap), ST.TY.cap[0], ST.TY.cap[1]);
      ST.restart(cap);
      const L = fmFor(k);
      if (L.length) showFm(L, k);
      else if (lastFm){ showFm([lastFm], k); }
      fitEx();
      ST.restart(fm);
    } else if (seg.k === 'result'){
      const ch = m.charts[0];
      if (!LIGHT) V.classList.add('showRes');
      V.style.setProperty('--acc', '#13917f');
      $('#vPill').textContent = T.res; $('#vKickT').textContent = T.resT;
      FLOWoff();
      { const cn = $('#vChartName'); if (cn) cn.textContent = ch.name || ''; }
      if (LIGHT && !OUT) chartMount(t); else if (!LIGHT) DL._mount(0);
      cap.className = 'cap';
      const P = T.P, EC = (EN && EN.chart) || {};
      cap.innerHTML = `<div class="ct"><span class="nb">✓</span><span>${esc(EC.name || ch.name || 'Resultado')}</span>${EC.name ? `<span class="tp">${esc(ch.name||'')}</span>` : ''}<span class="d">${P[ch.prov]||''}</span></div>${capBi(EC.note, ch.note, EC.pt, ST.TY.res)}`;
      if (OUT){
        const win = OUT.mae > OUT.maeN, pt = n => fx(n, 2).replace('.', ',');
        const sEN = OUT.step === 'd' ? 'days' : 'hours', sPT = OUT.step === 'd' ? 'dias' : 'horas';
        const fill = (x, dec) => String(x || '').replace(/\{mae\}/g, dec(OUT.mae)).replace(/\{maeN\}/g, dec(OUT.maeN)).replace(/\{H\}/g, OUT.H);
        const O = (EN && EN.out) || {};
        cap.innerHTML = `<div class="ct"><span class="nb">✓</span><span>Output · forecast</span><span class="tp">Saída · previsão</span><span class="d">real JS run</span></div>` + ST.bi(
          O.en ? fill(O.en, v => fx(v, 2)) : `Real JS run of the Time Series Atlas lab: ${esc(SHORT)} forecasts the next ${OUT.H} ${sEN} of ${OUT.qEN}. MAE <b>${fx(OUT.mae, 2)}</b> vs <b>${fx(OUT.maeN, 2)}</b> for the seasonal naive${win ? ', which wins here.' : '.'}`,
          O.pt ? fill(O.pt, pt) : `Execução real do lab do Time Series Atlas: ${esc(SHORT)} prevê as próximas ${OUT.H} ${sPT} de ${OUT.qPT}. MAE ${pt(OUT.mae)} contra ${pt(OUT.maeN)} do sazonal ingênuo${win ? ', que vence aqui.' : '.'}`);
        fm.innerHTML = `<div class="eq w" id="vEq">${tex(`\\hat y_{T+1}=${fx(OUT.fc[0])},\\;\\dots,\\;\\hat y_{T+${OUT.H}}=${fx(OUT.fc[OUT.H - 1])}\\qquad \\text{MAE}=${fx(OUT.mae, 2)}`, true)}</div>`;
        const eq = $('#vEq'); ST.fit(eq, {max:28, min:13, scale:true, h:true}); ST.animEq(eq, t);
        fm.classList.remove('pz'); void fm.offsetWidth; fm.classList.add('pz');
      }
      ST.fitBi($('.bi', cap), ST.TY.res[0], ST.TY.res[1]);
      ST.restart(cap);
      const C2 = m.cards || {};
      const take = C2.intuicao || C2.oque || '';
      if (take && !LIGHT){ fm.className = 'fm take'; const lb = `<span class="lb">${T.intu}</span>`; fm.innerHTML = EN && EN.intuicao ? ST.bi(lb + EN.intuicao, EN.intuicao_pt || ST.trim(take, ST.TY.take[2], 50)) : ST.bi('', lb + ST.trim(take, ST.TY.take[2], 50)); ST.fitBi($('.bi', fm), ST.TY.take[0], ST.TY.take[1]); ST.restart(fm); }
    } else if (seg.k === 'outro'){
      V.classList.remove('showRes');
      DL.apply(nS-1); dk();
      V.style.setProperty('--acc', '#d9b25a');
      $('#vPill').textContent = T.done; $('#vKickT').textContent = T.dia + ' · ' + diaT;
      ST.flow(svg, t);
      ST.camGo(ST.cam.full, t, {dur:1200, drift:0});
      V.classList.add('outro');
      $('#vRef').innerHTML = p0 ? `<b>${T.ref}</b>${ST.refHTML(p0.t)}` : '';
      $('#vNext').innerHTML = next ? `${T.next}: <b style="color:#e8edf4">${esc((EN && ((ST.EN[next.id] || {}).name)) || next.name)}</b> →` : T.end;
    }
  };
  /* tema claro: zoom leve (≈1,2×) que preenche a altura do painel e segue o centro da etapa */
  function lightCam(k){
    const F = ST.cam.full, r = svg.getBoundingClientRect(), A = r.width / Math.max(1, r.height);
    let w = Math.min(F.w, F.h * A * 1.02), h = w / A;
    if (w >= F.w - 1) return F;
    const els = $$('[data-h]', svg).filter(e => !e.classList.contains('plate') && !e.classList.contains('ed') && (e.getAttribute('data-h')||'').trim().split(/\s+/).map(Number).includes(k));
    const bb = els.length ? ST.bboxOf(els) : null;
    const cx = bb ? bb.x + bb.w / 2 : F.x + F.w / 2;
    const x = Math.max(F.x, Math.min(F.x + F.w - w, cx - w / 2)), y = F.y + (F.h - h) / 2;
    return {x, y, w, h};
  }
  function lightZoom(k){
    const F = ST.cam.full;
    const els = $$('[data-h]', svg).filter(e => !e.classList.contains('plate') && !e.classList.contains('ed') && (e.getAttribute('data-h')||'').trim().split(/\s+/).map(Number).includes(k));
    if (!els.length) return null;
    const bb = ST.bboxOf(els), pad = 40;
    const z = Math.min(1.25, F.w / (bb.w + 2 * pad), F.h / (bb.h + 2 * pad));
    if (!(z >= 1.08)) return null;
    const w = F.w / z, h = F.h / z, cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
    return {x:Math.max(F.x, Math.min(F.x + F.w - w, cx - w / 2)), y:Math.max(F.y, Math.min(F.y + F.h - h, cy - h / 2)), w, h};
  }
  function FLOWoff(){ ST.flow(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), 0); $$('.vflow', svg).forEach(e => e.remove()); }
  function CAMzoomOut(t, dur){
    const F = ST.cam.full, k = 1.12, r = {x:F.x + F.w*(1-1/k)/2, y:F.y + F.h*(1-1/k)/2, w:F.w/k, h:F.h/k};
    ST.cam.cur = r; ST.camGo(F, t, {dur:dur*.9, drift:0});
  }
  let CUR = null, tipOn = false;
  /* gráfico do atlas centrado no painel quando o desenho ocupa pouco da largura (ex.: mapa de calor quadrado) */
  let DX = 0, MT = 0, MEAS = true;
  function centerChart(){
    MEAS = true;
    const body = $('#resBody'), cv = $('#resCanvas'); if (!body || !cv || !cv.getContext) return;
    const W = cv.width, H = cv.height; let d; try { d = cv.getContext('2d').getImageData(0, 0, W, H).data; } catch(e){ return; }
    let x0 = W, x1 = -1;
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 2){ const i = (y*W + x)*4; if (d[i+3] > 20 && !(d[i] > 235 && d[i+1] > 235 && d[i+2] > 235)){ if (x < x0) x0 = x; if (x > x1) x1 = x; } }
    if (x1 < 0) return;
    const k = cv.getBoundingClientRect().width / W, cw = (x1 - x0) * k, bw = body.clientWidth;
    if (cw / bw < .85){ DX = Math.round((bw - cw) / 2 - x0 * k); cv.style.translate = DX + 'px 0'; }
  }
  function chartMount(t){
    DX = 0; MT = t || 0; MEAS = false; { const c0 = $('#resCanvas'); if (c0) c0.style.translate = ''; }
    const ch = (m.charts || [])[0]; if (!ch){ V.classList.add('noRes'); return; }
    DL._mount(0);
    const EC = (EN && EN.chart) || {};
    $('#vChartName').textContent = EC.name || ch.name || '';
    $('#prov').textContent = T.P[ch.prov || 'sim'] || '';
    const body = $('#resBody'); if (!body) return;
    $$('.cur', body).forEach(e => e.remove());
    CUR = document.createElement('i'); CUR.className = 'cur'; body.appendChild(CUR);
  }
  function chartAt(p, tip){
    const body = $('#resBody'), cv = $('#resCanvas'); if (!body || !cv) return;
    const pv = $('#prov'), ch = (m.charts || [])[0]; if (pv && ch && pv.textContent !== T.P[ch.prov || 'sim']) pv.textContent = T.P[ch.prov || 'sim'];
    const W = body.clientWidth, x = 46 + Math.max(0, Math.min(1, p)) * (W - 60);
    cv.style.clipPath = p >= 1 && !tip ? '' : `inset(-4px ${Math.max(0, W - (x - DX)).toFixed(1)}px -4px -4px)`;
    if (CUR){ CUR.style.left = x.toFixed(1) + 'px'; CUR.style.opacity = tip ? 1 : 0; }
    const r = body.getBoundingClientRect();
    if (tip){ body.dispatchEvent(new MouseEvent('mousemove', {clientX:r.left + x, clientY:r.top + r.height*.42, bubbles:true})); tipOn = true; }
    else if (tipOn){ body.dispatchEvent(new MouseEvent('mouseleave')); tipOn = false; }
  }
  const S0 = segs.find(x => x.k === 'step'), SL = [...segs].reverse().find(x => x.k === 'step'), SR = segs.find(x => x.k === 'result');
  const S1 = OUT && nS > 1 ? segs.filter(x => x.k === 'step')[nS - 2] : SL;
  const fx = (v, d=1) => Number(v).toFixed(d);
  const SHORT = String((EN && EN.name) || m.name).split(/\s+[+(\/]/)[0];
  let OC = null;
  function outInit(){
    if (OC || !OUT) return OC;
    V.classList.add('outMode');
    const res = $('#vRes'), host = document.createElement('div'); host.className = 'oc'; res.appendChild(host);
    const W = host.clientWidth, Hh = host.clientHeight, ml = 40, mr = 12, mt = 30, mb = 22;
    const n = OUT.back + OUT.H, X = i => ml + i / (n - 1) * (W - ml - mr);
    const all = OUT.hist.concat(OUT.fc, OUT.test, OUT.snaive);
    let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * .08; lo -= pad; hi += pad;
    const Y = v => mt + (1 - (v - lo) / (hi - lo)) * (Hh - mt - mb);
    const st = Math.pow(10, Math.floor(Math.log10((hi - lo) / 4))), step = [1, 2, 5, 10].map(k => k * st).find(s => (hi - lo) / s <= 5);
    let g = '';
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" class="gr"/><text x="${ml - 6}" y="${Y(v) + 3.5}" class="yt">${fx(v, 0)}</text>`;
    const PER = OUT.step === 'd' ? 7 : 24, SX = OUT.step === 'd' ? ' d' : ' h';
    for (let rel = -OUT.back; rel <= OUT.H; rel += PER){ const i = Math.min(n - 1, rel + OUT.back); g += `<text x="${X(i)}" y="${Hh - 6}" class="xt">${rel === 0 ? 'T' : (rel > 0 ? '+' : '−') + Math.abs(rel) + SX}</text>`; }
    const xo = X(OUT.back - .5);
    const hP = OUT.hist.map((v, i) => [X(i), Y(v)]), fP = [hP[hP.length - 1]].concat(OUT.fc.map((v, j) => [X(OUT.back + j), Y(v)]));
    const nP = OUT.snaive.map((v, j) => [X(OUT.back + j), Y(v)]), tP = OUT.test.map((v, j) => [X(OUT.back + j), Y(v)]);
    const area = fP.slice(1).map(p => p.join(',')).concat(tP.slice().reverse().map(p => p.join(','))).join(' ');
    host.innerHTML = `<svg width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}">
      <rect x="${xo}" y="${mt}" width="${W - mr - xo}" height="${Hh - mt - mb}" class="fz"/>${g}
      <line x1="${xo}" x2="${xo}" y1="${mt - 4}" y2="${Hh - mb}" class="org"/><text x="${xo + 4}" y="${mt + 9}" class="ot">forecast origin T</text>
      <polygon points="${area}" class="err" id="ocErr"/>
      <path class="hi" id="ocHi"/><path class="sn" id="ocSn"/><path class="fc" id="ocFc"/>
      <g id="ocTe">${tP.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.7" class="te"/>`).join('')}</g>
      <circle r="4.2" class="hd" id="ocHd"/></svg>
      <div class="ol"><span><i class="l1"></i>observed</span><span><i class="l2"></i>actual (test)</span><span><i class="l3"></i>${esc(SHORT)} forecast</span><span><i class="l4"></i>seasonal naive</span><span class="mc" id="ocM1">MAE ${esc(SHORT)} <b>0.00</b></span><span class="mc mn" id="ocM2">seasonal <b>0.00</b></span></div>`;
    const rh = $('.rh', res);
    rh.innerHTML = `<span class="prov pv-calc">real JS run</span><span class="nm">Output · ${OUT.H}${OUT.step === 'd' ? '-day' : ' h'} forecast (${OUT.unit})</span><span class="tp">previsão de ${OUT.qPT || ''}</span>`;
    OC = {hP, fP, nP, tP};
    return OC;
  }
  const sub = (P, p) => { if (p <= 0) return ''; const m2 = (P.length - 1) * Math.min(1, p), k = Math.floor(m2), f = m2 - k; const pts = P.slice(0, k + 1); if (k < P.length - 1) pts.push([P[k][0] + (P[k+1][0] - P[k][0]) * f, P[k][1] + (P[k+1][1] - P[k][1]) * f]); return 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'); };
  const ph = (q, a, b) => Math.max(0, Math.min(1, (q - a) / (b - a)));
  function outAt(q){
    if (!outInit()) return;
    const ease = x => x < .5 ? 2*x*x : 1 - Math.pow(-2*x + 2, 2) / 2;
    $('#ocHi').setAttribute('d', sub(OC.hP, ease(ph(q, 0, .3))));
    const pf = ease(ph(q, .3, .62)), dF = sub(OC.fP, pf); $('#ocFc').setAttribute('d', dF);
    const hd = $('#ocHd'); if (pf > 0 && pf < 1){ const e = dF.split('L').pop().replace('M','').split(' ').map(Number); hd.setAttribute('cx', e[0]); hd.setAttribute('cy', e[1]); hd.style.opacity = 1; } else hd.style.opacity = 0;
    const pt = ph(q, .55, .8); $$('#ocTe circle').forEach((c, i, L) => { c.style.opacity = ph(pt * L.length, i, i + 1); });
    $('#ocErr').style.opacity = (.9 * ph(q, .62, .85)).toFixed(3);
    $('#ocSn').setAttribute('d', sub(OC.nP, ease(ph(q, .72, .9))));
    const pm = ease(ph(q, .8, .95));
    $('#ocM1 b').textContent = fx(OUT.mae * pm, 2); $('#ocM2 b').textContent = fx(OUT.maeN * pm, 2);
  }
  ST.onFrame = (t, seg, p) => {
    if (LIGHT){
      if (!MEAS && t - MT > 1800) centerChart();
      const oq = OUT ? (t - SL.t0) / (SR.t0 + (SR.t1 - SR.t0) * .8 - SL.t0) : -1;
      if (OUT && oq >= 0) outAt(oq);
      else if (seg.k === 'intro') chartAt(0, false);
      else if (seg.k === 'step') chartAt((t - S0.t0) / (S1.t1 - S0.t0), true);
      else if (seg.k === 'result') chartAt(Math.min(1, p / .7), p < .7);
      else chartAt(1, false);
    }
    if (seg.k === 'step'){ const ex = $('#vEx'); if (ex && t - seg.t0 > 2300 && !ex.classList.contains('on')) ex.classList.add('on'); }
  };
  ST.ready();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
