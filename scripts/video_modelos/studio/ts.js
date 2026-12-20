/* =====================================================================
   Cola do estúdio para o laboratório "Modelos em execução" do Time Series
   Atlas (assets/ts-atlas-lab/lab.js). O motor original monta o lab num
   hospedeiro oculto; o diagrama, o gráfico, a fórmula e a linha ao vivo são
   levados para o quadro vertical e L.root passa a ser o quadro, então o
   próprio LAB.apply acende peças, termos e camadas a cada passo.
   Roteiro de 60 s: intro → passos → resultado (gráfico refeito camada a
   camada + leituras) → encerramento.
   ===================================================================== */
(function(){
'use strict';
const ST = window.STUDIO, $ = ST.$, $$ = ST.$$, esc = ST.esc;
const QS = new URLSearchParams(location.search);
const C = Object.assign({atlas:'Time Series Atlas', page:'time_series_atlas.html', urlShort:'gabriel-groehs.github.io/<b>time_series_atlas</b>'}, window.VCONF || {});
const EXEC = {real:'execução real em JS', hibrida:'execução híbrida', ilustrativa:'execução ilustrativa'};
const PV = {real:'calc', hibrida:'sim', ilustrativa:'sim'};
const rich = s => window.DD.rich(s);

function start(){
  const order = LAB.sorted();
  window.__vlist = order.map(x => ({id:x.id, name:x.name}));
  const id = QS.get('m') || order[0].id;
  const d = LAB.byId[id];
  if (!d){ window.__studioError = 'lab não encontrado: ' + id; return; }
  const idx = order.indexOf(d), next = order[idx+1];
  const fam = LAB.FAMS.find(f => f.id === d.fam) || {name:''}, tipo = LAB.TIPOS.find(t => t.id === d.tipo) || {name:'', i:0};
  const nS = d.steps.length;
  const parts = String(d.name).split(/\s+—\s+/);
  const famColor = LAB.col(tipo.i);
  const ref = (window.TSREF || {})[d.id] || '';
  const LIGHT = ST.LIGHT, EN = (ST.EN || {})[d.id] || null, ES = (EN && EN.steps) || [];
  const T = EN ? {model:'Model', ov:'overview', step:(a,b) => `step ${a}/${b}`, dia:'technical diagram', one:'In one sentence', trail:'Model walkthrough', steps:'steps', res:'result', resT:'execution result', resN:'Execution result', done:'full model', ref:'Reference', next:'Next in the series', end:'End of the series — save and share', cta:'Full lab with the model running', fx:'Formula', live:'live', runOk:'Run complete', E:{real:'real JS run', hibrida:'hybrid run', ilustrativa:'illustrative run'}}
    : {model:'Modelo', ov:'visão geral', step:(a,b) => `passo ${a}/${b}`, dia:'diagrama técnico', one:'Em uma frase', trail:'A trilha do modelo', steps:'passos', res:'resultado', resT:'resultado da execução', resN:'Resultado da execução', done:'modelo completo', ref:'Referência', next:'Próximo da série', end:'Fim da série — salve e compartilhe', cta:'Laboratório completo com o modelo em execução', fx:'Fórmula', live:'ao vivo', runOk:'Execução completa', E:EXEC};
  const famT = EN ? ((ST.EN._fam || {})[fam.name] || fam.name) : fam.name, tipoT = EN ? ((ST.EN._tipo || {})[tipo.name] || tipo.name) : tipo.name;
  const nm = (EN && EN.name) || parts[0], full = (EN && EN.full) || (parts.length > 1 ? parts.slice(1).join(' — ') : '');
  const kick = T.dia + ' · ' + (EN ? nm : String(d.title || parts[0]).split(/:\s/)[0]);
  const capBi = (en, ptLong, ptShort, ty) => EN && en ? ST.bi(rich(en), rich(ptShort) || ST.trim(rich(ptLong || ''), ty[2], 60)) : ST.bi('', ST.trim(rich(ptLong || ''), ty[2], 60));
  const dk = x => { if (!LIGHT) DARKMAP.tree(x); };

  ST.frame({atlas:C.atlas, chip:famT, chipColor:famColor, pill:T.ov,
    eye:`${T.model} ${String(idx+1).padStart(2,'0')}/${order.length}`,
    name:nm, full:full ? esc(full) : '', ref, by:`<b>${esc(tipoT)}</b> · <i>${esc(T.E[d.exec] || '')}</i>`,
    url:C.urlShort, urlFull:`gabriel-groehs.github.io/${C.page}#lab/${d.id}`, kick,
    cta:T.cta,
    footR:`<span class="pv">${nS} ${T.steps} · 60 s</span>`});
  const V = ST.root;
  V.classList.add('ts');
  $('#vStage').insertAdjacentHTML('beforeend', '<span class="zoom" id="vZoom"></span>');

  // monta o lab original num hospedeiro oculto e leva as peças para o quadro
  const host = document.createElement('div'); host.className = 'ts-host'; document.body.appendChild(host);
  const L = LAB.mount(d, host, {num:idx+1});
  const lab = L.root;
  const svg = lab.querySelector('svg.lab-svg'), chart = lab.querySelector('svg.lab-chart');
  const fx = lab.querySelector('.lab-fx'), live = lab.querySelector('.lab-live'), capH = lab.querySelector('.lab-cap'), ros = lab.querySelector('.lab-ros');
  $('#vDia').appendChild(svg);
  $('#vRes').innerHTML = `<div class="rh"><span class="prov pv-${PV[d.exec]||'calc'}">${esc(T.E[d.exec]||'')}</span><span class="nm">${T.resN}</span></div><div class="body tsb" id="resBody"></div><div class="ros" id="vRos"></div>`;
  $('#resBody').appendChild(chart);
  $('#vRos').appendChild(ros);
  const fm = $('#vFm'), cap = $('#vCap');
  fm.innerHTML = `<div class="tsf"><div class="fl"><span class="tx k">${T.fx}</span></div><div class="fxw" id="vFx"></div></div><div class="tsl"><span class="k">${T.live}</span><div class="lvw" id="vLv"></div></div>`;
  $('#vFx').appendChild(fx);
  $('#vLv').appendChild(live);
  const hidden = document.createElement('div'); hidden.style.display = 'none'; hidden.appendChild(capH); V.appendChild(hidden);
  L.root = V;                         // o motor passa a operar sobre o quadro
  LAB.live.add(L);                    // cursor de varredura do gráfico
  host.remove();

  if (!LIGHT) DARKMAP.scopes.push(svg, chart);
  dk(svg); dk(chart);
  svg.removeAttribute('style');
  ST.camSetup(svg, [0, 0, d.W, d.H]);
  if (LIGHT){
    /* plano completo justo no conteúdo (como no DL): sem a margem interna do viewBox do lab,
       o diagrama inteiro ocupa a faixa de ponta a ponta, sem corte */
    LAB.settle(L);                    /* mede o desenho inteiro (todos os passos revelados) */
    const cb = ST.bboxOf($$('rect,circle,ellipse,path,line,polyline,polygon,text,image,foreignObject', svg).filter(e => !e.closest('defs,marker,clipPath,mask,pattern')));
    if (cb && cb.w > 50) ST.cam.full = {x:cb.x - 6, y:cb.y - 6, w:cb.w + 12, h:cb.h + 12};
    const nat = Math.round(540 * ST.cam.full.h / ST.cam.full.w) + 17;
    window.__TSQA = {L, svg, full:ST.cam.full};   /* só para a checagem de enquadramento */
    V.style.setProperty('--dH', (ST.FMT === '45' ? Math.max(170, Math.min(225, nat))   /* 4:5: o gráfico do lab tem dois painéis e precisa de altura */ : Math.max(200, Math.min(428, nat))) + 'px');
  }
  function lightZoom(k){
    const F = ST.cam.full;
    const els = $$('[data-h]', svg).filter(e => !e.classList.contains('pl') && !e.classList.contains('plate') && !e.classList.contains('ed') && (e.getAttribute('data-h')||'').trim().split(/\s+/).map(Number).includes(k));
    if (!els.length) return null;
    const bb = ST.bboxOf(els), pad = 40;
    const z = Math.min(1.25, F.w / (bb.w + 2 * pad), F.h / (bb.h + 2 * pad));
    if (!(z >= 1.08)) return null;
    const w = F.w / z, h = F.h / z, cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
    return {x:Math.max(F.x, Math.min(F.x + F.w - w, cx - w / 2)), y:Math.max(F.y, Math.min(F.y + F.h - h, cy - h / 2)), w, h};
  }

  const segs = ST.plan(nS, {result:9800});
  ST.segColor = s => s.k === 'step' ? LAB.col(s.i) : s.k === 'result' ? '#a6e3c4' : '#d9b25a';

  function stepCam(k){
    const els = $$('[data-h],[data-s]', svg).filter(e => {
      if (e.classList.contains('pl') || e.classList.contains('plate')) return false;
      const h = (e.getAttribute('data-h')||'').trim().split(/\s+/).filter(Boolean).map(Number);
      return h.includes(k) || (e.hasAttribute('data-s') && +e.getAttribute('data-s') === k && !e.classList.contains('lbl'));
    });
    return ST.camReadable(ST.bboxOf(els), {pad:24});
  }
  function fitFm(kOnly){
    const w = $('#vFx'); if (!w) return;
    /* fórmula protagonista: só os termos acesos no passo, grandes (todos, se nenhum acende).
       kOnly (resultado): os termos do passo kOnly — a fórmula de previsão do último passo */
    const isOn = kOnly == null ? (e => e.classList.contains('hot'))
      : (e => (e.getAttribute('data-h')||'').trim().split(/\s+/).map(Number).includes(kOnly));
    const rows = [...fx.querySelectorAll('.lab-fr')], anyHot = [...fx.querySelectorAll('.ft')].some(isOn);
    rows.forEach(r => { r.style.display = (!anyHot || [...r.querySelectorAll('.ft')].some(isOn)) ? '' : 'none'; });
    fx.querySelectorAll('.ft, .fx').forEach(e => { e.style.display = (!anyHot || (e.classList.contains('ft') && isOn(e))) ? '' : 'none'; });
    fx.style.transform = ''; const k = Math.min(1, w.clientWidth / fx.scrollWidth, w.clientHeight / fx.scrollHeight);
    fx.style.transform = `scale(${k.toFixed(3)})`;
  }
  function fitLive(){
    const w = $('#vLv'); live.style.transform = ''; live.style.scale = '';   /* scale: uma animação de transform do lab anulava o transform inline */
    if (!w || w.clientWidth < 20) return;               /* barra oculta: não medir */
    const k = Math.min(1, (w.clientWidth - 2) / Math.max(1, live.scrollWidth));
    live.style.scale = k.toFixed(3);
  }
  function settleFrame(){
    LAB.settle(L);
    V.classList.add('settled');
  }
  ST.onSeg = (seg, si, t) => {
    const dur = seg.t1 - seg.t0;
    if (seg.k === 'intro'){
      settleFrame(); dk(svg);
      V.style.setProperty('--acc', famColor);
      $('#vPill').textContent = T.ov;
      const F = ST.cam.full, z = 1.12;
      if (LIGHT) ST.camGo(F, t, {dur:1, drift:0});
      else { ST.cam.cur = {x:F.x + F.w*(1-1/z)/2, y:F.y + F.h*(1-1/z)/2, w:F.w/z, h:F.h/z}; ST.camGo(F, t, {dur:dur*.9, drift:0}); }
      cap.className = 'cap hook';
      cap.innerHTML = `<div class="lbl">${T.one}</div>${capBi(EN && EN.summary, d.summary || d.oque || '', EN && EN.summary_pt, ST.TY.hook)}`;
      ST.fitBi($('.bi', cap), ST.TY.hook[0], ST.TY.hook[1]);
      fm.classList.add('intro'); fitLive();
      fm.insertAdjacentHTML('beforeend', `<div class="trkw"><div class="fl"><span class="tx" style="font-family:var(--vmono);font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--vgold)">${T.trail} · ${nS} ${T.steps}</span></div><div class="trk">${d.steps.map((s,i) => `<span style="--bc:${LAB.col(i)};animation-delay:${300 + i*140}ms"><i>${i+1}</i>${ST.plain(rich((ES[i] && ES[i].t) || s.t))}</span>`).join('')}</div></div>`);
    } else if (seg.k === 'step'){
      const k = seg.i, s = d.steps[k] || {};
      if (si === 1 || V.classList.contains('settled')){ V.classList.remove('settled'); fm.classList.remove('intro'); const tw = $('.trkw', fm); if (tw) tw.remove(); }
      LAB.apply(L, k); dk(svg);
      V.style.setProperty('--acc', LAB.col(k));
      $('#vPill').textContent = T.step(k+1, nS);
      if (LIGHT){
        const Z = lightZoom(k);
        if (Z) ST.camGo(Z, t, {dur:1500, drift:0, to2:ST.cam.full, hold:Math.max(600, dur - 1500 - 1700 - 900), panDur:1700});
        else ST.camGo(ST.cam.full, t, {dur:600, drift:0});
        ST.flow(svg, t);
      } else { const R = stepCam(k); ST.camGo(R.to, t, {dur:1100, drift:R.to2 ? 0 : .03, segDur:dur, to2:R.to2, panDur:Math.max(1500, dur - 1100 - 700)}); }
      const e = ES[k] || {}, dd = (EN && e.d) || s.d;
      cap.className = 'cap';
      cap.innerHTML = `<div class="ct"><span class="nb">${k+1}</span><span>${rich(e.t || s.t || '')}</span>${e.t && e.t !== s.t ? `<span class="tp">${rich(s.t||'')}</span>` : ''}${dd?`<span class="d">${rich(dd)}</span>`:''}</div>${capBi(e.cap, s.cap, e.pt, ST.TY.cap)}`;
      ST.fitBi($('.bi', cap), ST.TY.cap[0], ST.TY.cap[1]);
      ST.restart(cap);
      fitFm(); fitLive();
      if (LIGHT){ ST.animEq(fx, t, {gap:45}); fm.classList.remove('pz'); void fm.offsetWidth; fm.classList.add('pz'); }
    } else if (seg.k === 'result'){
      settleFrame(); dk(chart);
      // refaz o gráfico camada a camada
      const lys = $$('[data-s]', chart).concat($$('.lab-ro', V));
      lys.forEach(e => e.classList.remove('in'));
      void chart.getBoundingClientRect();
      if (!LIGHT) V.classList.add('showRes');
      else { ST.camGo(ST.cam.full, t, {dur:900, drift:0}); ST.flow(svg, t); }
      V.style.setProperty('--acc', '#13917f');
      $('#vPill').textContent = T.res; $('#vKickT').textContent = T.resT;
      ST._resT0 = t; ST._resLys = lys;
      cap.className = 'cap';
      const EX = (EN && EN.exec) || {};
      cap.innerHTML = `<div class="ct"><span class="nb">✓</span><span>${T.runOk}</span><span class="d">${esc(T.E[d.exec]||'')}</span></div>${capBi(EX.note, d.execNote || d.summary || '', EX.pt, ST.TY.res)}`;
      ST.fitBi($('.bi', cap), ST.TY.res[0], ST.TY.res[1]);
      ST.restart(cap);
      const take = d.quando ? ['Quando usar', d.quando] : d.limite ? ['Limite', d.limite] : null;
      if (LIGHT){ fitFm(nS - 1); fitLive(); ST.animEq(fx, t, {gap:35}); fm.classList.remove('pz'); void fm.offsetWidth; fm.classList.add('pz'); }
      else if (take){ fm.className = 'fm take'; fm.innerHTML = `<div class="fl"><span class="tx" style="font-family:var(--vmono);font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:var(--vgold)">${take[0]}</span></div><p class="take">${ST.trim(rich(take[1]), ST.TY.take[2], 50)}</p>`; ST.fit($('.take', fm), {h:true, w:false, max:ST.TY.take[0], min:ST.TY.take[1]}); ST.restart(fm); }
    } else if (seg.k === 'outro'){
      V.classList.remove('showRes');
      V.style.setProperty('--acc', '#d9b25a');
      $('#vPill').textContent = T.done; $('#vKickT').textContent = kick;
      ST.camGo(ST.cam.full, t, {dur:1200, drift:0});
      V.classList.add('outro');
      $('#vRef').innerHTML = ref ? `<b>${T.ref}</b>${ST.refHTML(ref)}` : '';
      $('#vNext').innerHTML = next ? `${T.next}: <b style="color:#e8edf4">${esc((EN && ((ST.EN[next.id] || {}).name)) || next.name.split(/\s+—\s+/)[0])}</b> →` : T.end;
    }
  };
  ST.onFrame = (t, seg) => {
    if (LIGHT && (seg.k === 'intro' || seg.k === 'result')) fitLive();   /* o texto "ao vivo" muda depois do settle */
    if (seg.k === 'result' && ST._resLys){
      const u = t - ST._resT0 - 500;
      ST._resLys.forEach(e => {
        const s = +e.dataset.s;
        if (!e.classList.contains('in') && u >= s * Math.min(650, 4200 / nS)){ e.classList.add('in'); e._t0 = t; }
        if (e._t0 != null && e.classList.contains('lab-ro')){
          const v = +e.dataset.v, dec = +e.dataset.dec, i = e.querySelector('i'), q = Math.min(1, (t - e._t0) / 950), z = 1 - Math.pow(1 - q, 3);
          if (i && isFinite(v)) i.textContent = LAB.nf(v * z, dec) + (e.dataset.suf || '');
        }
      });
    }
  };
  ST.ready();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
