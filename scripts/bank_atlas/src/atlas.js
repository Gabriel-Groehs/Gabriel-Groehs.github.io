/* Atlas Quantitativo Bancário: liga o catálogo (DL.CAT, gerado de catalogo.py) aos laboratórios das várias fontes.
   DL._ns diz de que fonte vem o arquivo em carga; cada laboratório atende a um ou mais modelos do catálogo. */
(function(){
'use strict';
const add = DL.model, CAT = DL.CAT, bySrc = {}, $ = s => document.querySelector(s), esc = DL.esc;
DL.cat = {};
CAT.forEach(e => { DL.cat[e.id] = e; if (e.lab) (bySrc[e.lab] = bySrc[e.lab] || []).push(e); });
const doi = u => String(u || '').toLowerCase().replace(/^https?:\/\/(dx\.)?(doi\.org|www\.|arxiv\.org\/(abs|pdf))\/?/, '').replace(/%3c/g, '<').replace(/%3e/g, '>').replace(/\.pdf$|v\d+$/g, '');

/* a referência do catálogo abre a lista; se o laboratório já a cita por extenso, vale a citação completa */
function refs(e, own){
  if (!e.ref) return own;
  const i = own.findIndex(r => r.u && e.url && doi(r.u) === doi(e.url));
  if (i >= 0) return [Object.assign({}, own[i], {k:'paper'}), ...own.filter((_, j) => j !== i)];
  return [{k:/doi\.org|arxiv\.org/.test(e.url) ? 'paper' : 'read', t:e.ref, u:e.url || undefined}, ...own];
}
function over(e, def, ns){
  const o = {id:e.id, name:e.name, fam:e.fam, tipo:e.tipo, apps:e.apps, ord:e.ord, cards:Object.assign({}, def.cards, {banco:e.banco}),
    parent:def.parent && bySrc[ns + ':' + def.parent] ? bySrc[ns + ':' + def.parent][0].id : null,
    mates:bySrc[e.lab].filter(x => x !== e).map(x => x.id)};
  if (o.parent === e.id) o.parent = null;
  if (ns !== 'bank' && e.ref){ o.refs = refs(e, def.refs || []); o.authors = e.authors; o.year = e.year || def.year; o.venue = def.year === e.year && !o.mates.length ? def.venue : ''; }
  return o;
}
DL.model = def => { const ns = DL._ns; (bySrc[ns + ':' + def.id] || []).forEach(e => {
  if (!def.lento) return add(Object.assign({}, def, over(e, def, ns)));
  /* laboratório do kit: dados fixos agora, contas na primeira leitura */
  const m = Object.assign({vb:'0 0 960 636', legend:[], books:[]}, over(e, {cards:{}, refs:[]}, ns)); let v; const g = () => v || (v = def.lento());
  ['full', 'summary', 'diaTitle', 'diagram', 'steps', 'fm', 'charts'].forEach(k => Object.defineProperty(m, k, {get:() => g()[k], enumerable:true}));
  Object.defineProperty(m, 'cards', {get:() => Object.assign({}, g().cards, {banco:e.banco}), enumerable:true});
  Object.defineProperty(m, 'refs', {get:() => refs(e, g().refs || []), enumerable:true});
  add(m); }); };

DL.fechaCatalogo = function(){
  Object.keys(bySrc).filter(k => k.startsWith('ts:')).forEach(k => bySrc[k].forEach(e => {
    const id = k.slice(3), d = LAB.byId[id]; if (!d) return console.error('sem laboratório de séries:', id);
    const o = over(e, {cards:{oque:LAB.rich(d.oque), quando:LAB.rich(d.quando), limite:LAB.rich(d.limite)}, refs:[]}, 'ts'); o.venue = '';
    add(DL.fromLab(id, o));
  }));
  /* sem laboratório (ou laboratório que falhou na carga): ficha com fórmula, uso e fonte */
  CAT.filter(e => !DL.byId[e.id]).forEach(e => { if (e.lab) console.error('laboratório não carregou:', e.id, e.lab);
    add({id:e.id, name:e.name, full:e.metodo || '', year:e.year || '', authors:e.authors || '', venue:'', fam:e.fam, tipo:e.tipo, apps:e.apps, ord:e.ord, ficha:true,
      summary:e.concept || e.banco, steps:[], fm:[], charts:[], legend:[], diagram:() => '', cards:{banco:e.banco}, refs:refs(e, []), books:[]}); });
  const used = new Set(DL.models.flatMap(m => (m.books || []).map(b => b[0])));
  Object.keys(DL.books).forEach(k => { if (!used.has(k)) delete DL.books[k]; });
};

/* busca do sumário: também acha por componente (PD, LGD, IRRBB…), método e uso no banco; ignora acentos */
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
DL.busca = (x, q) => { const e = DL.cat[x.id] || {}; x._hay = x._hay || ' ' + norm([x.name, x.authors, x.year, ...(Object.getOwnPropertyDescriptor(x, 'full').get ? [] : [x.full, x.summary]), e.metodo, e.banco, e.concept, (e.tags || []).join(' ')].join(' ')).replace(/[^a-z0-9]+/g, ' '); return norm(q).split(/[^a-z0-9]+/).filter(Boolean).every(w => x._hay.includes(' ' + w)); };   /* casa o começo da palavra: ALM não acha "normalmente" */

/* sumário: método curto; o título longo do laboratório fica no cabeçalho */
DL.sub = x => { const e = DL.cat[x.id] || {}, t = DL.TIPOS.find(k => k.k === x.tipo); return [e.metodo || (t && t.t), (e.tags || [])[0]].filter(Boolean).join(' · '); };

DL.route = id => {
  const on = !DL.byId[id];
  const troca = DL._rota !== undefined && DL._rota !== id; DL._rota = id;
  if (troca && $('#stage').getBoundingClientRect().left < 40) setTimeout(() => $('#stage').scrollIntoView({block:'start'}), 0);   /* tela estreita: o sumário fica em cima; leva ao conteúdo */
  document.body.classList.toggle('home', on); $('#home').hidden = !on; $('#paper').hidden = on;
  if (!on) return DL.load(id);
  DL.stop(); DL.renderHome(); document.title = 'Atlas Quantitativo Bancário — Gabriel Groehs'; $('#stage').scrollTop = 0;
  document.querySelectorAll('.mBtn.active').forEach(b => b.classList.remove('active')); DL.recolhe();
};
DL.onModel = m => {
  document.body.classList.toggle('ficha', !!m.ficha);
  const row = $('#metaRow'), e = DL.cat[m.id] || {};
  (e.tags || []).slice(0, 4).forEach(t => row.insertAdjacentHTML('beforeend', `<span class="meta">${esc(t)}</span>`));
  if (m.mates && m.mates.length) row.insertAdjacentHTML('beforeend', `<span class="meta mates">Laboratório de família, também em: ${m.mates.map(i => `<a href="#${i}">${esc(DL.byId[i].name)}</a>`).join(' · ')}</span>`);
  if (m.rico) $('#summary').innerHTML = m.rico;
  if (!m.year) row.querySelectorAll('.meta.yr').forEach(x => x.remove());
  if (!m.year) $('#byline').innerHTML = $('#byline').innerHTML.replace(/ · undefined| · (?=$| · )/, '');
  const f = $('#fichaSec'); f.hidden = !m.ficha; if (!m.ficha) return;
  if (!m.year) $('#byline').innerHTML = `<b>${esc(m.authors)}</b>`;
  $('#figCaption').innerHTML = `<b>Ficha ${DL.order.indexOf(m) + 1}.</b> <i>${esc(m.name)}</i>`;
  const near = DL.order.filter(x => x.fam === m.fam && !x.ficha).sort((a, b) => (b.tipo === m.tipo) - (a.tipo === m.tipo) || Math.abs(a.ord - m.ord) - Math.abs(b.ord - m.ord)).slice(0, 6);
  f.innerHTML = `<div class="fxHero"><span class="k">Formulação essencial</span><div class="fx">${DL.tex(e.tex, true)}</div></div>
    <div class="near"><span class="k">Laboratórios da mesma parte</span><div>${near.map(x => `<button type="button" data-go="${x.id}"><b>${esc(x.name)}</b><small>${esc((x.steps || []).map(s => s.t).slice(0, 3).join(' → '))}</small></button>`).join('')}</div></div>`;
  f.querySelectorAll('[data-go]').forEach(b => b.onclick = () => DL.go(b.dataset.go));
};
document.addEventListener('DOMContentLoaded', () => { $('#mapaBtn').onclick = () => { location.hash = 'mapa'; }; });
})();
