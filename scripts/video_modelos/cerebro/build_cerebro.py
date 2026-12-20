"""Estúdio do vídeo 9:16 do Cérebro da dissertação (só a animação do grafo).

Lê ../../../cerebro_dissertacao.html (a página publicada), injeta o quadro claro do padrão V05
(marca, referência completa, legenda EN/PT, rodapé e cartão final) e roteiriza a animação pela
API window.cerebro: gênese por etapas → sinapses → lobos → linha do tempo → genealogia da LSTM.

  python build_cerebro.py --out <dir>/studio_cerebro.html
  python ../vidcap.py --url file:///<dir>/studio_cerebro.html --out <mp4> --dur 60 --port-base 0
"""
import argparse, pathlib

HERE = pathlib.Path(__file__).resolve().parent
PAGE = HERE.parents[2] / 'cerebro_dissertacao.html'

LOGO = ('<svg class="lg" viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><g transform="translate(50 50) rotate(45) translate(-50 -50)">'
        '<rect x="12" y="21.5" width="76" height="8"/><rect x="12" y="70.5" width="76" height="8"/><rect x="21.5" y="12" width="8" height="76"/>'
        '<rect x="70.5" y="12" width="8" height="76"/></g><g transform="translate(50 50) rotate(-20) scale(1.04)">'
        '<path d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/>'
        '<path transform="rotate(120)" d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/>'
        '<path transform="rotate(240)" d="M0,-19 A19,19 0 0 1 16.45,9.5 A13.5,13.5 0 0 0 3.6,-6.3 A6.6,6.6 0 1 1 0,-19 Z"/></g></g></svg>')

REF_AU = 'Groehs, G. A.'
REF_YR = '2027'
REF_TX = ('Previsão de curto prazo do consumo de energia elétrica industrial: um estudo comparativo entre métodos '
          'clássicos e técnicas de inteligência artificial. Dissertação (Mestrado em Computação Aplicada), UNIVALI.')

# antes de qualquer script da página: aleatoriedade semeada (o layout sai igual a cada render)
HEAD_JS = r'''<script>
(function(){let a=20261218;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();
window.CEREBRO_PAD={l:30,r:30,t:50,b:56,tl:140,kmax:1.9};
window.CEREBRO_TL={w:1180,lh:205};
</script>'''

CSS = r'''<style>
:root{--vt1:#14243a;--vt2:#46566a;--vt3:#7b8798;--vgold:#9a7419;--vgold2:#7d5d0f;--vline:rgba(20,36,58,.13);
  --serif:"Spectral","Source Serif 4",Georgia,serif;--sans:"Source Sans 3","Segoe UI",system-ui,sans-serif;--mono:"Source Code Pro",ui-monospace,Consolas,monospace}
html,body{width:540px;height:960px;overflow:hidden;background:#f3f1ec}
#app{display:block!important;height:960px!important;width:540px}
#topo,#esq,#dir,#rodape,#barra,#legenda,#tabela,#dica{display:none!important}
#palco{position:absolute!important;left:0;top:184px;width:540px;height:600px;z-index:1;
  background:radial-gradient(ellipse at 50% 46%,#1f2128 0%,#17181c 58%,#101114 100%)!important}
.v{position:absolute;inset:0;width:540px;height:960px;font-family:var(--sans);color:var(--vt1);pointer-events:none;z-index:2}
.brand{position:absolute;left:14px;right:14px;top:9px;height:42px;display:flex;align-items:center;gap:10px}
.brand svg.lg{width:36px;height:36px;color:#9a7419;flex:none}
.brand .nm{display:flex;flex-direction:column;min-width:0}
.brand .nm b{font:italic 800 24px/1.05 var(--serif);letter-spacing:.01em;background:linear-gradient(92deg,#8a6208,#c8921c 45%,#9c720e 70%,#8a6208);
  -webkit-background-clip:text;background-clip:text;color:transparent;padding-bottom:1px;border-bottom:2px solid #d9a93a;align-self:flex-start}
.brand .nm span{margin-top:3px;font-weight:700;color:#14243a;font-size:11px;letter-spacing:.01em}
.brand .chip{margin-left:auto;font:600 8.5px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:#46566a;border:1px solid rgba(20,36,58,.22);
  background:#fff;padding:6px 8px;display:flex;align-items:center;gap:6px;white-space:nowrap}
.brand .chip i{width:7px;height:7px;border-radius:50%;background:#2a6f97;box-shadow:0 0 0 3px rgba(42,111,151,.18)}
#vprog{position:absolute;left:14px;right:14px;top:56px;height:3px;display:flex;gap:3px}
#vprog i{flex-basis:0;background:rgba(20,36,58,.12);position:relative;overflow:hidden}
#vprog i b{position:absolute;left:0;top:0;bottom:0;width:0;background:var(--c,#9a7419)}
.ttl{position:absolute;left:14px;right:14px;top:64px}
.ttl .eye{font:600 9px/1 var(--mono);letter-spacing:.18em;text-transform:uppercase;color:#9a7419;display:flex;gap:8px;align-items:center}
.ttl .eye em{font-style:normal;color:#1d6f6a}
.ttl .eye em::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:#1d6f6a;margin-right:5px;vertical-align:1px}
.ttl h1{margin:4px 0 0;font:700 33px/1.05 var(--serif);letter-spacing:-.01em;color:#0f1e33;display:flex;align-items:baseline;gap:10px;white-space:nowrap}
.ttl h1 small{font:italic 400 15px/1 var(--serif);color:#46566a}
.ttl .rf{margin-top:5px;font-size:11.2px;line-height:1.32;color:#2b3a50}
.ttl .rf b{color:#0f1e33}.ttl .rf .yr{color:#9a7419;font-weight:700}
.kick{position:absolute;left:0;right:0;top:162px;height:22px;display:flex;align-items:center;gap:8px;padding:0 14px;border-top:1px solid var(--vline)}
.kick .pill{font:700 8.5px/1 var(--mono);letter-spacing:.14em;color:#fff;background:var(--kc,#1c4a77);padding:4px 6px;text-transform:uppercase}
.kick .kt{font:600 8.5px/1 var(--mono);letter-spacing:.16em;color:#46566a;text-transform:uppercase}
/* sobreposições dentro do palco escuro */
.pov{position:absolute;left:0;top:184px;width:540px;height:600px;overflow:hidden}
.steps{position:absolute;left:12px;right:12px;top:10px;display:flex;align-items:center;justify-content:center;gap:5px;transition:opacity .4s}
.steps span{font:600 9px/1 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.34);padding:5px 7px;border:1px solid rgba(255,255,255,.08);background:rgba(16,17,20,.55)}
.steps span.on{color:#101114;background:#f2c94c;border-color:#f2c94c}
.steps span.ok{color:rgba(255,255,255,.78);border-color:rgba(255,255,255,.22)}
.steps i{color:rgba(255,255,255,.25);font-style:normal;font-size:9px}
.modo{position:absolute;left:0;right:0;top:12px;text-align:center;font:700 10px/1 var(--mono);letter-spacing:.2em;text-transform:uppercase;color:#f2c94c;opacity:0;transition:opacity .4s}
.cnt{position:absolute;left:12px;right:12px;bottom:12px;display:flex;justify-content:center;gap:6px}
.cnt div{background:rgba(16,17,20,.78);border:1px solid rgba(255,255,255,.12);padding:5px 9px 4px;display:flex;flex-direction:column;align-items:center;min-width:92px}
.cnt b{font:700 19px/1 var(--mono);color:#fff;font-variant-numeric:tabular-nums}
.cnt span{font:600 7.5px/1 var(--mono);letter-spacing:.16em;color:rgba(255,255,255,.55);text-transform:uppercase;margin-top:4px}
.lobo{position:absolute;transform:translate(-50%,-100%);font:700 10px/1.1 var(--sans);color:#fff;white-space:nowrap;padding:3px 6px;background:rgba(16,17,20,.82);
  border-left:3px solid var(--c);opacity:0;transition:opacity .5s}
.gen{position:absolute;left:12px;right:12px;bottom:66px;text-align:center;font:600 11px/1.3 var(--sans);color:#fff;opacity:0;transition:opacity .5s}
.gen b{color:#b4a0ff}
/* legenda bilíngue */
.cap{position:absolute;left:0;right:0;top:784px;height:140px;background:#f8f6f1;border-top:1px solid var(--vline);padding:10px 16px 8px 14px;display:flex;gap:11px}
.cap::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--kc,#1c4a77)}
.cap .n{flex:none;width:26px;height:26px;border-radius:50%;background:var(--kc,#1c4a77);color:#fff;font:700 13px/26px var(--mono);text-align:center;margin-top:1px}
.cap .tx{min-width:0;flex:1}
.cap .h{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
.cap .h b{font:700 17px/1.1 var(--serif);color:#0f1e33}
.cap .h i{font:italic 13px/1.1 var(--serif);color:#7b8798}
.cap .en{font-size:14.6px;line-height:1.36;color:#14243a}
.cap .en b{color:#0b1628}
.cap .pt{margin-top:4px;font-size:11.6px;line-height:1.34;color:#6b7787;font-style:italic}
.cap.swap{animation:capIn .55s ease-out both}
@keyframes capIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.foot{position:absolute;left:14px;right:14px;top:930px;height:30px;display:flex;align-items:center;border-top:1px solid var(--vline);font:600 10px/1 var(--mono);color:#46566a}
.foot .url b{color:#0f1e33}
.foot .sp{flex:1}
.foot .r{font-size:8.5px;letter-spacing:.14em;border:1px solid var(--vline);padding:4px 6px;text-transform:uppercase}
/* cartão final */
.end{position:absolute;left:0;right:0;top:560px;bottom:30px;opacity:0;
  background:linear-gradient(180deg,rgba(243,241,236,0) 0,#f3f1ec 70px);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 26px 18px;text-align:center}
.end svg.lg{width:42px;height:42px;color:#9a7419}
.end .nm{font:italic 800 30px/1.1 var(--serif);background:linear-gradient(92deg,#8a6208,#c8921c 45%,#9c720e 70%,#8a6208);-webkit-background-clip:text;background-clip:text;color:transparent;margin-top:4px}
.end .cred{font-weight:700;font-size:13px;color:#14243a;margin-top:4px}
.end .t{font:600 9px/1 var(--mono);letter-spacing:.3em;color:#9a7419;margin-top:12px;text-transform:uppercase}
.end .rl{font:700 8.5px/1 var(--mono);letter-spacing:.24em;color:#9a7419;margin-top:12px}
.end .ref{font-size:11.8px;line-height:1.38;color:#2b3a50;margin-top:5px}
.end .ref b{color:#0f1e33}
.end .cta{margin-top:12px;background:#14243a;color:#fff;font-weight:700;font-size:13px;padding:10px 18px}
.end .url{margin-top:9px;font:600 11.5px/1 var(--mono);color:#14243a}
</style>'''

BODY = '''<div class="v" id="V">
  <header class="brand">{LOGO}<div class="nm"><b>Gabriel Groehs</b><span>Mestrado em Computação Aplicada · UNIVALI</span></div>
    <span class="chip"><i></i>Dissertação</span></header>
  <div class="prog" id="vprog"></div>
  <section class="ttl">
    <div class="eye">Master's thesis · knowledge graph<em>423 works</em></div>
    <h1>Cérebro da dissertação <small>the thesis' brain</small></h1>
    <div class="rf"><b>{AU}</b> <span class="yr">({YR})</span>. {TX}</div>
  </section>
  <div class="kick" id="kick"><span class="pill" id="pill">overview</span><span class="kt" id="kt">animated graph · d3-force</span></div>
  <div class="pov">
    <div class="steps" id="steps"></div>
    <div class="modo" id="modo"></div>
    <div id="lobos"></div>
    <div class="cnt"><div><b id="cN">1</b><span>works</span></div><div><b id="cE">0</b><span>connections</span></div><div><b id="cY">2027</b><span>oldest year</span></div></div>
  </div>
  <section class="cap" id="cap"></section>
  <footer class="foot"><span class="url">gabriel-groehs.github.io/<b>cerebro_dissertacao</b></span><span class="sp"></span><span class="r">8 steps · 60 s</span></footer>
  <div class="end" id="end">{LOGO}<div class="nm">Gabriel Groehs</div><div class="cred">Mestrado em Computação Aplicada · UNIVALI</div>
    <div class="t">Cérebro da dissertação</div><div class="rl">REFERENCE</div>
    <div class="ref"><b>{AU}</b> ({YR}). {TX}</div>
    <div class="cta">Explore the interactive brain</div><div class="url">gabriel-groehs.github.io/cerebro_dissertacao.html</div></div>
</div>'''

STUDIO_JS = r'''<script>
(function(){
'use strict';
const C = window.cerebro, $ = (s) => document.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => { t = clamp(t, 0, 1); return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2; };
const fmt = (n) => Number(n).toLocaleString('en-US');
const D = JSON.parse($('#dados').textContent);
const ord = {}; D.nos.forEach((n) => { ord[n.id] = n.ordem; });
const byOrd = D.nos.slice().sort((a, b) => a.ordem - b.ordem);
const edgeAt = D.arestas.map((a) => Math.max(ord[a.origem], ord[a.destino])).filter((x) => x != null).sort((a, b) => a - b);
const minYear = []; let my = 9999; byOrd.forEach((n, i) => { const y = parseInt(n.ano, 10); if (y && y < my) my = y; minYear[i] = my; });
const nLinks = (rev) => { let lo = 0, hi = edgeAt.length; while (lo < hi) { const m = (lo + hi) >> 1; if (edgeAt[m] < rev) lo = m + 1; else hi = m; } return lo; };
const GN = { ml: 'Machine learning', carga: 'Load forecasting', estatistica: 'Statistics & econometrics', autor: 'Thesis & papers',
  fundacao: 'Attention & foundation models', dados: 'Clustering & data', deep: 'Deep learning', avaliacao: 'Evaluation & inference' };

/* roteiro: [início, fim, cor, rótulo, título EN, título PT, texto EN, texto PT, gênese de→até] */
const S = [
  {t0: 0, t1: 3600, c: '#9a7419', pill: 'overview', kt: 'animated graph · d3-force', n: '◆',
   h: 'One node to start', hp: 'Um nó para começar',
   en: 'Every idea a master’s thesis stands on, drawn as a <b>living brain</b> that grows from a single node.',
   pt: 'Cada ideia em que a dissertação se apoia, desenhada como um cérebro vivo que cresce de um único nó.'},
  {t0: 3600, t1: 8600, c: '#c8921c', pill: 'step 1/8', kt: 'genesis · chapters and papers', g: [1, 24],
   h: 'Chapters & papers', hp: 'Capítulos e artigos',
   en: 'The thesis sprouts its <b>11 chapters</b>, then the <b>12 papers</b> written along the way: SEPOC, IEEE, COTB, ANPEC.',
   pt: 'A dissertação brota seus 11 capítulos e, em seguida, os 12 artigos escritos no caminho.'},
  {t0: 8600, t1: 14000, c: '#2a8a7a', pill: 'step 2/8', kt: 'genesis · methods', g: [24, 53],
   h: '29 methods', hp: '29 métodos',
   en: 'The methods wire in: <b>SARIMAX, LSTM, XGBoost, TFT, TimesFM</b>, Diebold–Mariano, conformal intervals, k-means typologies…',
   pt: 'Os métodos se conectam: SARIMAX, LSTM, XGBoost, TFT, TimesFM, Diebold–Mariano, intervalos conformais, tipologias k-means…'},
  {t0: 14000, t1: 21000, c: '#d9822b', pill: 'step 3/8', kt: 'genesis · references', g: [53, 290],
   h: 'References', hp: 'Referências',
   en: 'The bibliography arrives, with the <b>60-paper SEPOC 2025 mapping corpus</b> and every work the author’s papers cite.',
   pt: 'Chega a bibliografia, com o corpus de 60 artigos do mapeamento SEPOC 2025 e as obras citadas nos artigos do autor.'},
  {t0: 21000, t1: 26600, c: '#7a5fd0', pill: 'step 4/8', kt: 'genesis · seminal works', g: [290, 423],
   h: 'Seminal roots', hp: 'Raízes seminais',
   en: 'Curated <b>seminal works</b> close the roots: Box & Jenkins, Hochreiter & Schmidhuber, Vaswani et al., Breiman…',
   pt: 'Obras seminais curadas fecham as raízes: Box & Jenkins, Hochreiter & Schmidhuber, Vaswani et al., Breiman…'},
  {t0: 26600, t1: 32600, c: '#2a6f97', pill: 'step 5/8', kt: 'synapses · OpenAlex citations', m: 'synapses',
   h: 'Synapses', hp: 'Sinapses',
   en: '<b>423 works, 1,930 connections.</b> Pulses run along the <b>1,027 real citation links</b> collected from OpenAlex.',
   pt: '423 obras e 1.930 conexões. Pulsos percorrem as 1.027 citações reais coletadas no OpenAlex.'},
  {t0: 32600, t1: 40200, c: '#b5476b', pill: 'step 6/8', kt: 'lobes · 8 subjects', m: 'lobes',
   h: 'Eight lobes', hp: 'Oito lobos',
   en: 'Split by subject, the brain shows its <b>8 lobes</b>: statistics, deep learning, attention & foundation models, load forecasting, evaluation…',
   pt: 'Separado por assunto, o cérebro mostra seus 8 lobos: estatística, redes neurais, modelos fundacionais, previsão de carga, avaliação…'},
  {t0: 40200, t1: 47200, c: '#1d6f6a', pill: 'step 7/8', kt: 'timeline · 1901 → 2027', m: 'timeline',
   h: 'Timeline', hp: 'Linha do tempo',
   en: 'On a timeline, <b>126 years of science</b>: from Pearson (1901) and PCA to the foundation models and the 2027 defence.',
   pt: 'Na linha do tempo, 126 anos de ciência: de Pearson (1901) e da PCA aos modelos fundacionais e à defesa em 2027.'},
  {t0: 47200, t1: 55000, c: '#6a4fc0', pill: 'step 8/8', kt: 'genealogy · LSTM', m: 'genealogy',
   h: 'Genealogy of the LSTM', hp: 'Genealogia da LSTM',
   en: 'Follow the citations down from the LSTM: <b>106 ancestors</b>, through Hochreiter & Schmidhuber (1997) to McCulloch & Pitts (1943).',
   pt: 'Descendo pelas citações a partir da LSTM: 106 ancestrais, de Hochreiter & Schmidhuber (1997) a McCulloch & Pitts (1943).'},
  {t0: 55000, t1: 60000, c: '#9a7419', pill: 'full brain', kt: 'interactive · open in the browser', m: 'outro',
   h: 'Explore it', hp: 'Explore',
   en: 'Search, filter, drag and click any work to see its citations.', pt: 'Busque, filtre, arraste e clique em qualquer obra para ver suas citações.'},
];
$('#vprog').innerHTML = S.map((s) => '<i style="flex-grow:' + ((s.t1 - s.t0) / 1000) + ';--c:' + s.c + '"><b></b></i>').join('');
const bars = Array.from(document.querySelectorAll('#vprog i b'));
const STG = ['thesis', 'chapters', 'methods', 'references', 'seminal'];
$('#steps').innerHTML = STG.map((s, i) => (i ? '<i>›</i>' : '') + '<span data-i="' + i + '">' + s + '</span>').join('');
const stEl = Array.from(document.querySelectorAll('#steps span'));
const GIDS = Object.keys(GN);
$('#lobos').innerHTML = GIDS.map((g) => { const c = (D.grupos.find((x) => x.id === g) || {}).cor; return '<div class="lobo" data-g="' + g + '" style="--c:' + c + '">' + GN[g] + '</div>'; }).join('');
const loboEl = {}; document.querySelectorAll('.lobo').forEach((e) => { loboEl[e.dataset.g] = e; });

C.ritmo(0);
let cur = -1, fired = {};
const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };
function setCap(s, i) {
  const cap = $('#cap');
  cap.style.setProperty('--kc', s.c); $('#kick').style.setProperty('--kc', s.c);
  cap.innerHTML = '<div class="n">' + (s.n || i) + '</div><div class="tx"><div class="h"><b>' + s.h + '</b><i>' + s.hp + '</i></div><div class="en">' + s.en + '</div><div class="pt">' + s.pt + '</div></div>';
  cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap');
  $('#pill').textContent = s.pill; $('#kt').textContent = s.kt;
}
function tick(t) {
  let si = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0) si = i;
  const s = S[si];
  if (si !== cur) { cur = si; setCap(s, si); }
  S.forEach((x, i) => { bars[i].style.width = (clamp((t - x.t0) / (x.t1 - x.t0), 0, 1) * 100).toFixed(2) + '%'; });
  /* gênese guiada: cada etapa termina antes de a legenda mudar */
  S.forEach((x) => { if (x.g && t >= x.t0) { const p = ease((t - x.t0 - 250) / (x.t1 - x.t0 - 1100)); C.revelar(x.g[0] + (x.g[1] - x.g[0]) * p); } });
  const e = C.estado(), rev = e.revN;
  const et = si <= 4 ? si : 7;   /* etapa do roteiro (a página põe as obras do autor junto das referências) */
  stEl.forEach((el, i) => { el.className = (i < et || et >= 7) ? 'ok' : (i === et ? 'on' : ''); });
  $('#steps').style.opacity = t < 26600 ? 1 : 0;
  $('#cN').textContent = fmt(rev); $('#cE').textContent = fmt(nLinks(rev)); $('#cY').textContent = minYear[Math.max(0, rev - 1)] || 2027;
  /* modos depois da gênese */
  const modo = $('#modo');
  if (t >= 26600 && t < 32600) { modo.textContent = 'citation synapses'; modo.style.opacity = 1; }
  else if (t >= 32600 && t < 40200) { modo.textContent = 'split by subject'; modo.style.opacity = 1; }
  else if (t >= 40200 && t < 46600) { modo.textContent = 'timeline · year of publication'; modo.style.opacity = 1; }
  else if (t >= 47200 && t < 55000) { modo.textContent = 'citation genealogy'; modo.style.opacity = 1; }
  else modo.style.opacity = 0;
  if (t >= 28600) once('foco', () => C.destacar('o_dissertacao'));
  if (t >= 31600) once('foco0', () => C.limpar());
  if (t >= 32800) once('lob1', () => C.lobos(true));
  if (t >= 39400) once('lob0', () => C.lobos(false));
  const lobOn = t >= 34200 && t < 39400;
  const cs = lobOn ? C.centros() : null;
  GIDS.forEach((g) => {
    const el = loboEl[g], c = cs && cs[g];
    if (!c) { el.style.opacity = 0; return; }
    el.style.left = clamp(c.x, 70, 470) + 'px'; el.style.top = clamp(c.y0 - 6, 70, 540) + 'px'; el.style.opacity = 1;
  });
  if (t >= 40300) once('tl1', () => { C.rotulos('nenhum'); C.linhaDoTempo(true); });
  if (t >= 46400) once('tl0', () => { C.linhaDoTempo(false); C.rotulos('auto'); });
  if (t >= 47900) once('gen', () => { C.genealogia('m_lstm'); });
  if (t >= 55000) once('fim', () => { C.limpar(); window.CEREBRO_PAD.b = 300; C.enquadrar(); });
  $('#end').style.opacity = clamp((t - 55300) / 700, 0, 1);
  if (t < 55000) { $('#cap').style.opacity = 1; } else $('#cap').style.opacity = clamp(1 - (t - 55000) / 500, 0, 1);
}
window.__onVT = tick;
tick(0);
window.__studioReady = true;
})();
</script>'''


def build(out):
    s = PAGE.read_bytes().decode('utf-8').replace('\r\n', '\n')
    assert s.count('<meta charset="utf-8">') == 1
    s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + HEAD_JS, 1)
    s = s.replace('</head>', CSS + '\n</head>', 1)
    body = BODY.replace('{LOGO}', LOGO).replace('{AU}', REF_AU).replace('{YR}', REF_YR).replace('{TX}', REF_TX)
    i = s.rindex('</body>')
    s = s[:i] + body + '\n' + STUDIO_JS + '\n' + s[i:]
    out = pathlib.Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8', newline='\n')
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    print(build(ap.parse_args().out))
