/* =====================================================================
   Time Series Atlas · Duas vistas no mesmo capítulo
   1. Modelo animado: o laboratório (diagrama, fórmula, gráfico) abre a página;
   2. Fluxograma: rolando para baixo, o diagrama clicável com o aprofundamento.
   Os dois conversam: o modelo em cena marca os blocos no fluxograma, e o selo ▶ de
   um bloco executa o modelo correspondente no topo.
   ===================================================================== */
(function(){
'use strict';
const LAB = window.LAB; if (!LAB) return;
const esc = LAB.esc;
/* ordem de estudo dos modelos em cada capítulo; o primeiro abre a página */
const MODELOS = LAB.MODELOS = {
  ts_anatomy:['stl', 'naive'],
  arima:['ar', 'ma', 'arima', 'sarima', 'arimax', 'sarimax', 'arfima', 'intervention'],
  ets:['ses', 'holt', 'holt_winters', 'ets', 'theta', 'croston', 'tbats'],
  garch:['arch', 'garch', 'egarch', 'har', 'sv'],
  var_vecm:['var', 'vecm', 'svar', 'bvar', 'dfm'],
  state_space:['kalman', 'ucm', 'dlm', 'bsts', 'particle', 'markov', 'setar'],
  dyn_regression:['dynreg', 'fourier', 'prophet', 'gam', 'tbats', 'hier'],
  ml_reduction:['ridge', 'multistep'],
  ml_models:['ridge', 'svr', 'knn', 'cart', 'rf', 'gbm', 'quantile', 'combination'],
  rnn:['rnn', 'lstm', 'gru', 'seq2seq', 'deepar', 'esrnn'],
  cnn_tcn:['tcn', 'wavenet', 'timesnet', 'cnn_lstm'],
  mlp_ts:['nbeats', 'nhits', 'dlinear', 'tide', 'tsmixer'],
  transformers_ts:['transformer', 'informer', 'patchtst', 'itransformer', 'tft'],
  foundation_ts:['chronos', 'timesfm', 'moirai', 'lagllama'],
  activations:['ativacao'],
  training:['treino'],
  metrics:['metricas', 'naive'],
  backtesting:['backtest'],
  window_selection:['janela'],
  model_selection:['combination', 'conformal', 'bootstrap']
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const nomeCurto = d => d.name.split(' — ')[0];
const st = () => document.querySelector('.stage');
const T = LAB.topo = {arch:null, id:null, L:null, vista:'modelo', escolha:{}};
const lista = a => (MODELOS[a] || []).filter(id => LAB.byId[id]);
/* blocos do capítulo atual cobertos por um modelo */
const blocos = (a, id) => a.nodes.filter(n => (LAB.byId[id].topics || []).includes(DD.nodeTopic[n.id])).map(n => n.id);
const modeloDoBloco = (a, nid) => lista(a.id).find(id => blocos(a, id).includes(nid));

function rolar(el, off = 0, seco){
  const s = st(), top = el.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop - off;
  s.scrollTo({top:Math.max(0, top), behavior:seco || LAB.NOFX ? 'auto' : 'smooth'});
}
const altBarra = () => (document.getElementById('mvBar')?.offsetHeight || 44) + 8;
T.irPara = (v, seco) => { if (v === 'fluxo') rolar(document.querySelector('.paper'), altBarra(), seco); else st().scrollTo({top:0, behavior:seco || LAB.NOFX ? 'auto' : 'smooth'}); };

function montar(){
  const s = st(), paper = s.querySelector('.paper'); if (document.getElementById('mv')) return;
  const bar = document.createElement('nav'); bar.id = 'mvBar'; bar.className = 'mvBar'; bar.setAttribute('aria-label', 'Vistas do capítulo');
  bar.innerHTML = `<div class="mvTit"><span id="mvPart"></span><h2 id="mvTitle"></h2></div>
    <div class="mvSeg"><button type="button" data-v="modelo" class="on"><i>1</i>Modelo animado</button><button type="button" data-v="fluxo"><i>2</i>Fluxograma</button></div>`;
  const mv = document.createElement('section'); mv.id = 'mv'; mv.className = 'mv'; mv.setAttribute('aria-label', 'Modelo animado');
  mv.innerHTML = `<div class="mvChips" id="mvChips" role="group" aria-label="Modelos do capítulo"></div><div id="mvLab"></div>
    <div class="mvFoot"><button type="button" class="mvDown" id="mvDown"><b>Role para o fluxograma</b><span id="mvDownTxt"></span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v12M5 10.5l5 5 5-5"/></svg></button><button type="button" class="mvNext" id="mvNext"></button></div>`;
  s.insertBefore(bar, paper); s.insertBefore(mv, paper);
  const pn = document.createElement('nav'); pn.id = 'mvCaps'; pn.className = 'mvCaps'; pn.setAttribute('aria-label', 'Capítulo anterior e próximo');
  paper.insertAdjacentElement('afterend', pn);
  bar.querySelectorAll('button').forEach(b => b.onclick = () => T.irPara(b.dataset.v));
  document.getElementById('mvDown').onclick = () => T.irPara('fluxo');
  let raf = 0;
  s.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; espiar(); }); }, {passive:true});
  window.addEventListener('resize', espiar);
}
/* qual vista está em cena: decide o destaque da barra e quem recebe as teclas */
function espiar(){
  if (LAB.pageOpen) return;
  const s = st(), p = s.querySelector('.paper'), y = p.getBoundingClientRect().top - s.getBoundingClientRect().top;
  const fim = s.scrollTop > 40 && s.scrollTop + s.clientHeight >= s.scrollHeight - 4;
  T.vista = y < s.clientHeight * .5 || fim ? 'fluxo' : 'modelo';
  document.querySelectorAll('.mvSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === T.vista));
}
function desmontarLab(){ if (T.L){ if (T.L.io) T.L.io.disconnect(); LAB.destroy(T.L); T.L = null; } }

/* selo ▶ e realce no fluxograma */
function marcar(){
  const a = active; if (!T.id) return;
  const on = new Set(blocos(a, T.id));
  nodeEls.forEach((g, id) => {
    g.classList.toggle('emCena', on.has(id));
    if (g.querySelector('.runBadge')) return;
    const m = modeloDoBloco(a, id); if (!m) return;
    const n = a.nodes.find(x => x.id === id), b = el('g', {class:'runBadge', role:'button', 'aria-label':'Executar ' + nomeCurto(LAB.byId[m])});
    const cx = n.x + n.w - 5, cy = n.y + 5;
    b.appendChild(el('circle', {cx, cy, r:11})); b.appendChild(el('path', {d:`M${cx - 3.2} ${cy - 4.8} L${cx + 5} ${cy} L${cx - 3.2} ${cy + 4.8} Z`}));
    const t = el('title'); t.textContent = 'Executar no topo: ' + nomeCurto(LAB.byId[m]); b.appendChild(t);
    b.addEventListener('click', ev => { ev.stopPropagation(); T.escolher(m); T.irPara('modelo'); });
    g.appendChild(b);
  });
}
T.escolher = function(id){
  const a = active, ids = lista(a.id); if (!ids.includes(id)) id = ids[0];
  desmontarLab(); T.arch = a.id; T.id = id; if (id) T.escolha[a.id] = id;
  const host = document.getElementById('mvLab'), mv = document.getElementById('mv');
  mv.hidden = !id; if (!id){ host.innerHTML = ''; return; }
  document.querySelectorAll('#mvChips button').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const def = LAB.byId[id], num = LAB.sorted().indexOf(def) + 1;
  T.L = LAB.mount(def, host, {num, top:true, arch:a.id}); LAB.watch(T.L, st(), .08); LAB.focus = T.L;
  const i = ids.indexOf(id), nx = document.getElementById('mvNext'), prox = ids[i + 1];
  nx.hidden = !prox; if (prox){ nx.innerHTML = `Próximo modelo: <b>${esc(nomeCurto(LAB.byId[prox]))}</b> →`; nx.onclick = () => { T.escolher(prox); T.irPara('modelo'); }; }
  marcar();
};
function render(alvo){
  montar();
  const a = active, ord = orderedArchs(), caps = [...new Set(ord.map(x => x.chapter))], ids = lista(a.id), i = ord.indexOf(a);
  document.getElementById('mvPart').textContent = 'Parte ' + ROMAN[caps.indexOf(a.chapter)];
  document.getElementById('mvTitle').textContent = a.name;
  document.getElementById('mvDownTxt').textContent = `${a.nodes.length} blocos clicáveis: como as peças se encadeiam`;
  const ch = document.getElementById('mvChips');
  ch.innerHTML = `<span class="lab-k">${ids.length > 1 ? 'Modelos do capítulo' : 'Em execução'}</span>` + ids.map((id, k) => `<button type="button" data-id="${id}"><i>${k + 1}</i>${esc(nomeCurto(LAB.byId[id]))}</button>`).join('');
  ch.querySelectorAll('button').forEach(b => b.onclick = () => T.escolher(b.dataset.id));
  const viz = [[ord[i - 1], 'ant', '← Capítulo anterior'], [ord[i + 1], 'prox', 'Próximo capítulo →']];
  const pn = document.getElementById('mvCaps');
  pn.innerHTML = viz.map(([x, c, r]) => x ? `<button type="button" class="${c}" data-a="${x.id}"><small>${r}</small><b>${esc(x.name)}</b></button>` : '<span></span>').join('');
  pn.querySelectorAll('button').forEach(b => b.onclick = () => { setMenuActive(b.dataset.a); loadArch(b.dataset.a); });
  T.escolher(alvo || T.escolha[a.id] || ids[0]);
  st().scrollTo({top:0}); espiar();
}

/* links "Teoria completa" do modelo em cena: abrem o bloco sem recarregar o capítulo */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#mvLab .lab-tl'); if (!b || b.dataset.a !== active.id) return;
  e.stopPropagation(); DD.openNode(b.dataset.n);
}, true);
/* teclado: no modelo, ← → percorrem os passos e espaço executa; no fluxograma valem os atalhos dele */
document.addEventListener('keydown', e => {
  if (LAB.pageOpen || T.vista !== 'modelo' || !T.L) return;
  if (document.getElementById('drawer')?.classList.contains('open') || document.getElementById('shelf')?.classList.contains('open')) return;
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== ' ') return;
  e.stopImmediatePropagation();
  const r = T.L.root;
  if (e.key === ' '){ if (/^(BUTTON|A|INPUT)$/.test(e.target.tagName)) return; e.preventDefault(); r.querySelector('.lab-play').click(); }
  else r.querySelector(e.key === 'ArrowRight' ? '.lab-next' : '.lab-prev').click();
}, true);

function boot(){
  if (typeof window.loadArch !== 'function' || typeof active === 'undefined') return;
  const orig = window.loadArch;
  window.loadArch = function(id){ const r = orig.apply(this, arguments); render(); return r; }; window.loadArch._lab = true;
  /* #garch/modelo/egarch abre um modelo; #garch/fluxo vai direto ao fluxograma */
  const p = decodeURIComponent((window.__initHash ?? '').slice(1)).split('/');
  const cap = p[0] === active.id;
  render(cap && p[1] === 'modelo' ? p[2] : null);
  if (cap && p[1] === 'fluxo') setTimeout(() => T.irPara('fluxo', true), 80);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);
})();
