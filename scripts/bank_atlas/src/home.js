/* Página de abertura: a cadeia do risco bancário (diagrama clicável), o mapa dos modelos por parte e o comparador. */
(function(){
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = DL.esc;
let feito = false, app = null, cmp = false; const sel = new Set();

/* mini-gráficos dos nós: caixa 54×26, desenhados com contas de verdade */
const poly = f => { let d = ''; for (let i = 0; i <= 27; i++){ const x = i / 27; d += (i ? 'L' : 'M') + (x * 54).toFixed(1) + ' ' + (26 - 26 * Math.max(0, Math.min(1, f(x)))).toFixed(1); } return d; };
const G = {
  sig:poly(x => 1 / (1 + Math.exp(-10 * (x - .55)))), surv:'M0 2H8V6H17V11H27V15H36V19H45V22H54', beta:poly(x => 3.6 * (Math.pow(x + .01, -.45) * Math.pow(1.01 - x, 2) * .22 + Math.exp(-90 * (x - .85) ** 2) * .2)),
  ccf:poly(x => .25 + .65 * x * x), vol:poly(x => .45 + .32 * Math.sin(x * 40) * Math.exp(-14 * (x - .55) ** 2) + .07 * Math.sin(x * 57)), tail:poly(x => 1.05 * Math.exp(-22 * (x - .35) ** 2) + .05),
  loss:poly(x => 9 * x * Math.exp(-8 * x) * .85), dep:poly(x => .25 + .7 * Math.exp(-2.4 * x)), curve:poly(x => .25 + .6 * (1 - Math.exp(-4 * x))), bars:'M4 26V10M14 26V16M24 26V6M34 26V13M44 26V18M52 26V9'
};
const W = 196, H = 50;
const N = [ /* id, coluna, y, título, subtítulo, glifo, destino, cor da parte */
  ['cli', 0, 92, 'Cliente e contrato', 'cadastro, bureau, atraso', null, 'pd'], ['mer', 0, 222, 'Mercado e macro', 'preços, juros, atividade', null, 'mkt'], ['bal', 0, 352, 'Balanço', 'prazos, taxas, depósitos', null, 'liq'],
  ['pd', 1, 24, 'PD em 12 meses', 'score e classificação', 'sig', 'regressao_logistica', 'pd'], ['pdlt', 1, 84, 'PD lifetime', 'sobrevivência e migração', 'surv', 'cox_proportional_hazards', 'surv'],
  ['lgd', 1, 144, 'LGD', 'severidade em [0, 1]', 'beta', 'regressao_beta_lgd', 'lgd'], ['ead', 1, 204, 'EAD e CCF', 'uso do limite até o default', 'ccf', 'x_cred', 'lgd'],
  ['vol', 1, 264, 'Volatilidade', 'EWMA, GARCH, caudas', 'vol', 'garch', 'mkt'], ['dep', 1, 324, 'Depósitos e saídas', 'runoff, beta, estabilidade', 'dep', 'weibull_decay_de_depositos', 'liq'], ['cur', 1, 384, 'Curva e duração', 'DV01, convexidade, gaps', 'curve', 'duration_de_macaulay', 'alm'],
  ['el', 2, 54, 'Perda esperada', 'PD × LGD × EAD', 'bars', 'x_cred', 'gov'], ['ul', 2, 134, 'Perda inesperada', 'Vasicek, cópulas, 99,9%', 'loss', 'vasicek_one_factor_credit', 'cart'], ['var', 2, 224, 'VaR e ES', 'cauda da carteira', 'tail', 'expected_shortfall', 'mkt'],
  ['lcr', 2, 314, 'LCR e sobrevivência', 'caixa sob estresse', 'bars', 'x_lcr', 'liq'], ['eve', 2, 384, 'ΔNII e ΔEVE', 'margem e valor econômico', 'curve', 'x_irrbb', 'alm'],
  ['ifrs', 3, 54, 'Provisão IFRS 9', 'estágios e ECL', 'surv', 'x_sicr', 'gov'], ['cap', 3, 154, 'Capital e CET1', 'ICAAP, colchões, estresse', 'bars', 'x_capital', 'gov'], ['rar', 3, 254, 'Preço e RAROC', 'taxa mínima, EVA, FTP', 'curve', 'raroc', 'alm'], ['gov', 3, 354, 'Limites e validação', 'política, backtest, PSI', 'vol', 'x_val', 'gov']
];
const E = 'cli-pd cli-pdlt cli-lgd cli-ead mer-pdlt mer-vol mer-cur bal-ead bal-dep bal-cur pd-el lgd-el ead-el pdlt-el pd-ul lgd-ul vol-var var-cap dep-lcr cur-eve el-ifrs el-rar ul-cap ul-rar lcr-gov eve-gov eve-cap cap-rar'.split(' ').map(s => s.split('-'));
const CX = [4, 326, 652, 980];
const X_ID = i => i.startsWith('x_') ? i.slice(2) : i;

function cadeia(){
  const P = {}, fam = k => DL.FAMS.find(f => f.k === k); N.forEach(n => { P[n[0]] = [CX[n[1]], n[2]]; });
  const ed = E.map(([a, b], i) => { const [x1, y1] = P[a], [x2, y2] = P[b], p = x1 + W, m = (p + x2) / 2, same = x1 === x2;
    const d = same ? `M${x1 + W / 2} ${y1 + H}L${x2 + W / 2} ${y2}` : `M${p} ${y1 + H / 2}C${m} ${y1 + H / 2} ${m} ${y2 + H / 2} ${x2} ${y2 + H / 2}`;
    return `<g class="ce" data-a="${a}" data-b="${b}"><path d="${d}"/><path class="fl" d="${d}" style="animation-delay:${-(i * .37) % 3}s"/></g>`; }).join('');
  const nd = N.map(([id, c, y, t, s, g, go, fk]) => { const x = CX[c], f = fam(fk || go), part = !g;
    return `<g class="cn${part ? ' src' : ''}" data-n="${id}" ${part ? `data-part="${go}"` : `data-go="${X_ID(go)}"`} tabindex="0" role="link" aria-label="${esc(t)}: ${esc(s)}" style="--fc:${f.c}"><rect x="${x}" y="${y}" width="${W}" height="${H}" rx="3"/><rect class="tab" x="${x}" y="${y}" width="4" height="${H}"/>
      <text class="a" x="${x + 13}" y="${y + 21}">${esc(t)}</text><text class="b" x="${x + 13}" y="${y + 37}">${esc(s)}</text>${g ? `<g transform="translate(${x + W - 46} ${y + 6}) scale(.68 .5)"><path class="gl" d="${G[g]}"/></g>` : ''}</g>`; }).join('');
  const hd = ['Dado', 'Parâmetro estimado', 'Medida de risco', 'Decisão governada'].map((t, i) => `<text class="hd" x="${CX[i]}" y="12">${t}</text>`).join('');
  return `<svg class="cadeia" viewBox="0 0 1180 446" role="img" aria-label="Cadeia do risco bancário, do dado à decisão">${hd}${ed}${nd}</svg>`;
}
const chip = m => `<button type="button" class="mc${m.ficha ? ' fx' : ''}" data-m="${m.id}" title="${m.ficha ? 'Ficha: fórmula, uso e fonte' : 'Laboratório animado'}">${esc(m.name)}</button>`;

DL.renderHome = function(){
  if (feito) return; feito = true;
  const O = DL.order, nl = O.filter(m => !m.ficha).length;
  $('#home').innerHTML = `
  <header class="hHero"><div><span class="hk">Edição 2026 · bancos e finanças</span><h2>Atlas Quantitativo Bancário</h2><p class="hName">Gabriel Groehs</p>
    <p class="hLead">Da regressão logística aos modelos fundacionais: o que cada modelo calcula, por dentro, e que decisão do banco ele sustenta. O diagrama se monta passo a passo, e a mesma cor acende o termo da fórmula e o ponto do gráfico.</p>
    <div class="hBtns"><button type="button" class="control primary" data-go="${O[0].id}">Começar pela PD</button><button type="button" class="control" id="hTl">Linha do tempo</button><button type="button" class="control" id="hCmp" aria-pressed="false">Comparar modelos</button></div></div>
    <dl class="hNum"><div><dt>modelos${O.length > nl ? '' : ', todos com laboratório'}</dt><dd>${O.length}</dd></div>${O.length > nl ? `<div><dt>com laboratório animado</dt><dd>${nl}</dd></div><div><dt>fichas técnicas</dt><dd>${O.length - nl}</dd></div>` : ''}<div><dt>partes</dt><dd>${DL.FAMS.length}</dd></div></dl></header>
  <section class="hSec"><div class="hHead"><h3>A cadeia do risco</h3><p>Clique em um bloco para abrir o laboratório. Passe o mouse para ver de onde vem e para onde vai cada número.</p></div><div class="cadWrap">${cadeia()}</div></section>
  <section class="hSec"><div class="hHead"><h3>Mapa dos modelos</h3><p>${O.length > nl ? '<i class="lg"></i> laboratório animado <i class="lg fx"></i> ficha técnica' : 'Todo modelo abre um laboratório animado. Clique no nome.'}</p></div>
    <div class="hApps" role="group" aria-label="Filtrar por aplicação">${DL.APPS.map(a => `<button type="button" data-app="${a.k}">${esc(a.t)}</button>`).join('')}</div>
    <div class="hGrid">${DL.FAMS.map(f => { const L = O.filter(m => m.fam === f.k), l = L.filter(m => !m.ficha).length; return `<article class="hPart" id="p-${f.k}" style="--fc:${f.c}"><header><span>${f.n}</span><div><h4>${esc(f.t)}</h4><p>${esc(f.d)}</p></div><small>${l < L.length ? `${l} de ${L.length}<br>com laboratório` : `${L.length} modelos`}</small></header><div class="mcs">${L.map(chip).join('')}</div></article>`; }).join('')}</div></section>
  <section class="hSec"><div class="hHead"><h3>Atlas irmãos</h3><p>Mesmo formato, outros recortes.</p></div><nav class="hSib">${[['deep_learning', 'Deep Learning'], ['time_series_atlas', 'Séries temporais'], ['atlas_llm_engineer', 'LLM Engineer'], ['atlas_fpa', 'FP&A'], ['atlas_ma_valuation', 'M&A e Valuation'], ['atlas_contabilmetria', 'Contabilmetria'], ['atlas_alm', 'ALM, Liquidez e Capital']].map(a => `<a href="${a[0]}.html">${esc(a[1])}</a>`).join('')}</nav>
    <p class="hNote">Material educacional. Exemplos com números ilustrativos, salvo indicação de fonte no próprio laboratório; a escolha de um modelo depende do target, do horizonte, da validação e da governança.</p></section>
  <div class="cmpBar" id="cmpBar" hidden><span></span><button type="button" class="control" id="cmpX">Cancelar</button><button type="button" class="control primary" id="cmpGo">Comparar</button></div>`;
  const home = $('#home');
  home.addEventListener('click', e => {
    const c = e.target.closest('.mc'); if (c) return cmp ? pick(c) : DL.go(c.dataset.m);
    const g = e.target.closest('[data-go]'); if (g) return DL.go(g.dataset.go);
    const p = e.target.closest('[data-part]'); if (p) return $('#p-' + p.dataset.part).scrollIntoView({behavior:DL.STILL ? 'auto' : 'smooth', block:'start'});
    const a = e.target.closest('[data-app]'); if (a){ app = app === a.dataset.app ? null : a.dataset.app; $$('.hApps button').forEach(b => b.classList.toggle('on', b.dataset.app === app)); $$('.mc').forEach(b => b.classList.toggle('off', !!app && !DL.byId[b.dataset.m].apps.includes(app))); }
  });
  $$('.cn').forEach(g => {
    const on = v => { $$('.ce').forEach(x => x.classList.toggle('on', v && (x.dataset.a === g.dataset.n || x.dataset.b === g.dataset.n))); $('.cadeia').classList.toggle('foco', v); g.classList.toggle('on', v); };
    g.onmouseenter = g.onfocus = () => on(true); g.onmouseleave = g.onblur = () => on(false);
    g.onkeydown = e => { if (e.key === 'Enter') g.dispatchEvent(new MouseEvent('click', {bubbles:true})); };
  });
  $('#hTl').onclick = () => $('#tlBtn').click();
  $('#hCmp').onclick = () => mode(!cmp); $('#cmpX').onclick = () => mode(false); $('#cmpGo').onclick = table;
};
function mode(v){ cmp = v; sel.clear(); $$('.mc.sel').forEach(b => b.classList.remove('sel')); $('#home').classList.toggle('cmp', v); $('#hCmp').setAttribute('aria-pressed', v); bar(); if (v) $('.hApps').scrollIntoView({block:'start'}); }
function bar(){ $('#cmpBar').hidden = !cmp; $('#cmpBar span').textContent = sel.size ? [...sel].map(i => DL.byId[i].name).join(' · ') : 'Escolha de 2 a 4 modelos no mapa'; $('#cmpGo').disabled = sel.size < 2; }
function pick(b){ const id = b.dataset.m; if (sel.has(id)) sel.delete(id); else if (sel.size < 4) sel.add(id); b.classList.toggle('sel', sel.has(id)); bar(); }
function table(){
  const M = [...sel].map(i => DL.byId[i]), fam = m => DL.FAMS.find(f => f.k === m.fam), c = m => m.cards || {};
  const rows = [['Parte', m => esc(fam(m).t)], ['Método', m => esc(DL.TIPOS.find(t => t.k === m.tipo).t)], ['O que é', m => c(m).oque || esc(m.summary)], ['No banco', m => esc(c(m).banco)],
    ['Fórmula', m => (m.ficha ? [DL.cat[m.id].tex] : m.fm.slice(0, 2).map(f => f.tex)).map(t => `<div class="cf">${DL.tex(t)}</div>`).join('')], ['Quando usar', m => c(m).quando || '—'], ['Limitações', m => c(m).limite || '—'],
    ['Referência', m => { const r = (m.refs || [])[0]; return r ? (r.u ? `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>` : esc(r.t)) : '—'; }]];
  $('#cmpBody').innerHTML = `<div class="cmpW"><table class="cmpT"><thead><tr><th></th>${M.map(m => `<th style="--fc:${fam(m).c}"><button type="button" data-go="${m.id}">${esc(m.name)}</button></th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th>${r[0]}</th>${M.map(m => `<td>${r[1](m)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  $$('#cmpBody [data-go]').forEach(b => b.onclick = () => { DL.closeOv(); DL.go(b.dataset.go); });
  DL.openOv('#cmpOv');
}
})();
