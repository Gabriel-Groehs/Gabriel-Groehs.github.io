/* Plano GARP: navegação na estrutura oficial 2027 (Part → livro → capítulo/leitura → LOs), conforme frm27-sg.pdf e frm27-lobs.pdf */
(function(){
'use strict';
const DATA = FRM2.curriculum, PREF = ['FRM','QA','FMP','VRM','MR','CR','ORR','LTR','IM','CI'];
const BOOK_PT = {FRM:'Fundamentos de Gestão de Riscos', QA:'Análise Quantitativa', FMP:'Mercados e Produtos Financeiros', VRM:'Modelos de Avaliação e Risco', MR:'Mensuração e Gestão de Risco de Mercado', CR:'Mensuração e Gestão de Risco de Crédito', ORR:'Risco Operacional e Resiliência', LTR:'Risco de Liquidez e Tesouraria', IM:'Gestão de Riscos e Gestão de Investimentos', CI:'Temas Atuais dos Mercados Financeiros'};
const pre = rd => rd.c.split('-')[0];
const area = rd => DATA.areas[PREF.indexOf(pre(rd))];
const part = rd => PREF.indexOf(pre(rd)) < 4 ? 1 : 2;
const bookName = p => tr(BOOK_PT[p], DATA.areas[PREF.indexOf(p)].n);
const clean = rd => FRM2.title(rd);
const ORDER = PREF.flatMap(p=>DATA.readings.filter(r=>pre(r) === p));
const done = () => new Set(safeStore.get('frm-garp-done', []));
const mode = () => safeStore.get('frm-navmode', 'garp');
const readingOfLesson = id => DATA.readings.find(r=>r.l.includes(id));
FRM2.garp = {ORDER, readingOfLesson};

const _renderNav = window.renderNav;
window.renderNav = function(){
 navToggle();
 if (mode() !== 'garp') return _renderNav();
 const toc = $('toc'), scroll = toc.scrollTop, q = norm($('search').value.trim());
 const openG = new Set([...toc.querySelectorAll('details[open]')].map(x=>x.dataset.domain));
 const cur = state.view === 'garp' ? state.gcode : state.view === 'lesson' && state.id ? (readingOfLesson(state.id) || {}).c : null;
 const dn = done(); let html = '', hits = 0;
 for (const p of PREF){
  const rds = DATA.readings.filter(r=>pre(r) === p && (state.part === 'all' || String(part(r)) === state.part) && (!q || norm([r.c, r.t, r.tp, BOOK_PT[p], r.o.map(o=>o.t).join(' ')].join(' ')).includes(q)));
  if (!rds.length) continue;
  hits += rds.length;
  const a = DATA.areas[PREF.indexOf(p)], nd = rds.filter(r=>dn.has(r.c)).length;
  const open = q || rds.some(r=>r.c === cur) || openG.has(p) || (!openG.size && !cur && p === 'FRM');
  html += '<details class="nav-group g-book" data-domain="' + p + '" ' + (open ? 'open' : '') + '><summary><span class="g-part">P' + (PREF.indexOf(p) < 4 ? 1 : 2) + '</span><span>' + esc(bookName(p)) + '</span><small>' + nd + '/' + rds.length + ' · ' + a.w + '%</small></summary>';
  for (const r of rds) html += '<button class="nav-lesson ' + (r.c === cur ? 'current' : '') + '" data-go="g/' + r.c + '"' + (r.c === cur ? ' aria-current="page"' : '') + '><code>' + esc(r.c.split('-')[1].padStart(2, '0')) + '</code><span' + FRM2.origAttr(r) + '>' + esc(clean(r)) + '</span><span class="done">' + (dn.has(r.c) ? '✓' : '') + '</span></button>';
  html += '</details>';
 }
 toc.innerHTML = hits ? html : '<p class="nav-empty">' + esc(tr('Nenhuma leitura corresponde à busca.','No reading matches your search.')) + '</p>';
 toc.scrollTop = q ? 0 : scroll;
 document.querySelectorAll('.part-filter').forEach(btn=>btn.setAttribute('aria-pressed', String(btn.dataset.part === state.part)));
 const act = toc.querySelector('.current');
 if (act && cur){ const a = act.getBoundingClientRect(), s = toc.getBoundingClientRect(); if (a.bottom > s.bottom || a.top < s.top) toc.scrollTop += a.top - s.top - 50; }
};
function navToggle(){
 let el = $('navMode');
 if (!el){
  el = document.createElement('div'); el.id = 'navMode'; el.className = 'g-mode';
  $('toc').before(el);
  el.addEventListener('click', e=>{ const bt = e.target.closest('button'); if (!bt) return; safeStore.set('frm-navmode', bt.dataset.m); renderNav(); });
 }
 const m = mode();
 el.innerHTML = '<button data-m="garp" aria-pressed="' + (m === 'garp') + '" title="' + esc(tr('Estrutura oficial GARP 2027: livros, capítulos e LOs','Official GARP 2027 structure: books, chapters and LOs')) + '">' + esc(tr('Plano GARP 2027','GARP 2027 plan')) + '</button><button data-m="atlas" aria-pressed="' + (m !== 'garp') + '">' + esc(tr('Fórmulas do atlas','Atlas formulas')) + ' (' + lessons.length + ')</button>';
 $('search').placeholder = m === 'garp' ? tr('Buscar leitura, LO ou código (VRM-12)…','Search reading, LO or code (VRM-12)…') : tr('Buscar VaR, crédito, duration…','Search VaR, credit, duration…');
}

function renderChapter(rd){
 const i = ORDER.indexOf(rd), a = area(rd), p = pre(rd), dn = done();
 const inBook = DATA.readings.filter(r=>pre(r) === p), k = inBook.indexOf(rd) + 1;
 const m = safeStore.get('frm-mastery', {});
 $('crumb').textContent = ('FRM / PART ' + (part(rd) === 1 ? 'I' : 'II') + ' / ' + bookName(p) + ' / ' + rd.c).toUpperCase();
 const chaps = rd.l.map(id=>findLesson(id)).filter(Boolean);
 const labs = (FRM2.LABS[p] || []).map(id=>{ const c = labConfigs.find(x=>x.id === id); return c ? '<button class="outline cv-lab" data-lab="' + id + '">' + esc(b(c.name).split(':')[0]) + '</button>' : ''; }).join('');
 const noted = rd.o.filter((o, j)=>FRM2.noteOf(rd, j)).length;
 let h = '<div class="chapter-head"><div><div class="tag">Part ' + (part(rd) === 1 ? 'I' : 'II') + ' · ' + esc(bookName(p)) + ' · ' + esc(tr('peso no exame','exam weight')) + ' ' + a.w + '% · ' + esc(tr('leitura','reading')) + ' ' + k + '/' + inBook.length + '</div><h2>' + esc(clean(rd)) + '</h2>' + (state.lang === 'pt' ? '<p class="g-orig">' + esc('Título oficial: ') + '<span lang="en">' + esc(FRM2.officialTitle(rd)) + '</span></p>' : '') + '<p class="subtitle">' + esc(rd.b || '') + '</p></div><div class="x-headbtns"><button class="' + (dn.has(rd.c) ? 'primary' : 'outline') + '" id="gDone">' + esc(dn.has(rd.c) ? tr('✓ Leitura estudada','✓ Reading studied') : tr('Marcar leitura como estudada','Mark reading as studied')) + '</button></div></div>';
 h += '<section class="paper g-meta"><span><b>' + esc(rd.c) + '</b> ' + esc(tr('código GARP 2027','GARP 2027 code')) + '</span><span><b>' + rd.o.length + '</b> ' + esc(tr('objetivos (LOs)','objectives (LOs)')) + '</span><span><b>' + noted + '</b> ' + esc(tr('com nota de estudo','with study note')) + '</span><span><b>' + chaps.length + '</b> ' + esc(tr('capítulos de fórmula do atlas','atlas formula chapters')) + '</span><span class="g-src">' + esc(tr('Fonte: frm27-lobs.pdf, p. ','Source: frm27-lobs.pdf, p. ')) + rd.p + '</span></section>';
 h += '<section class="paper lo-sec"><div class="kicker">' + esc(tr('1 · Objetivos de aprendizagem','1 · Learning objectives')) + '</div><h3>' + esc(tr('O que a GARP pede nesta leitura','What GARP asks in this reading')) + '</h3><p class="lo-intro">' + esc(tr('Enunciado literal do documento oficial, em inglês, seguido de uma nota de estudo independente (não oficial) que responde ao objetivo.','Verbatim statement from the official document, followed by an independent (unofficial) study note answering the objective.')) + '</p>' +
  rd.o.map((o, j)=>{ const nt = FRM2.noteOf(rd, j); return '<div class="lo-item"><div class="lo-q">' + esc(o.t) + '<span class="lo-tag">' + (j + 1) + '/' + rd.o.length + ' · ' + esc(o.q ? tr('quantitativo','quantitative') : tr('conceitual','conceptual')) + '</span></div>' + (nt ? '<div class="lo-note">' + FRM2.noteHTML(nt) + '</div>' : '<div class="lo-note"><p class="tiny">' + esc(tr('Nota de estudo ainda não escrita.','Study note not written yet.')) + '</p></div>') + '</div>'; }).join('') + '</section>';
 h += '<section class="paper g-mat"><div class="kicker">' + esc(tr('2 · Fórmulas, cálculo e diagramas','2 · Formulas, calculation and diagrams')) + '</div><h3>' + esc(tr('Capítulos do atlas ligados a esta leitura','Atlas chapters linked to this reading')) + '</h3>' +
  (chaps.length ? '<div class="g-cards">' + chaps.map(l=>{ const lv = FRM2.lessonLevel(l.id, m); return '<button class="g-card" data-go="' + l.id + '"><span class="cv-lv l' + lv + '">' + esc(tr(['Não iniciado','Estudado','Praticado','Dominado'][lv], ['Not started','Studied','Practiced','Mastered'][lv])) + '</span><b>' + esc(b(l.title)) + '</b><code>' + esc(l.formula) + '</code><span class="g-open">' + esc(tr('Abrir: fórmula animada, cálculo linha a linha, diagrama, exercício →','Open: animated formula, line-by-line calculation, diagram, exercise →')) + '</span></button>'; }).join('') + '</div>' : '<p class="cv-none">' + esc(tr('Nenhum capítulo de fórmula ainda: leitura coberta apenas pelas notas de estudo acima.','No formula chapter yet: reading covered only by the study notes above.')) + '</p>') +
  (labs ? '<div class="cv-links"><span class="cv-k">' + esc(tr('Laboratórios','Labs')) + '</span>' + labs + '</div>' : '') + '</section>';
 h += '<section class="paper g-kp"><div class="kicker">' + esc(tr('Pontos de conhecimento da área (GARP)','Area knowledge points (GARP)')) + '</div><p>' + a.k.map(esc).join(' · ') + '</p></section>';
 const prev = ORDER[i - 1], next = ORDER[i + 1];
 h += '<div class="bottom-nav"><button class="outline" data-go="' + (prev ? 'g/' + prev.c : 'home') + '">← ' + esc(prev ? prev.c + ' · ' + clean(prev) : tr('Atlas','Atlas')) + '</button><button class="primary" data-go="' + (next ? 'g/' + next.c : 'home') + '">' + esc(next ? next.c + ' · ' + clean(next) : tr('Voltar ao atlas','Back to atlas')) + ' →</button></div>';
 $('content').innerHTML = h;
 $('gDone').onclick = () => { const s = done(); if (s.has(rd.c)) s.delete(rd.c); else s.add(rd.c); safeStore.set('frm-garp-done', [...s]); renderChapter(rd); renderNav(); };
 document.querySelectorAll('.cv-lab').forEach(bt=>bt.onclick = e => { e.stopPropagation(); state.labId = bt.dataset.lab; navigate('labs'); });
 if (FRM2.afterChapter) FRM2.afterChapter(rd);
}
FRM2.renderChapter = renderChapter;
/* Início: plano oficial GARP 2027 acima do conteúdo original */
const _home = window.home;
window.home = function(){
 _home();
 const dn = done();
 const parts = [1, 2].map(pt=>{
  const ps = PREF.filter((p, i)=>(i < 4 ? 1 : 2) === pt);
  return '<div class="g-hpart"><div class="g-hph"><h3>FRM Exam Part ' + (pt === 1 ? 'I' : 'II') + '</h3><span>' + esc(pt === 1 ? tr('100 questões de múltipla escolha · 4 horas','100 multiple-choice questions · 4 hours') : tr('80 questões de múltipla escolha · 4 horas','80 multiple-choice questions · 4 hours')) + '</span></div>' +
   ps.map(p=>{ const a = DATA.areas[PREF.indexOf(p)], rds = DATA.readings.filter(r=>pre(r) === p), los = rds.reduce((s, r)=>s + r.o.length, 0), nd = rds.filter(r=>dn.has(r.c)).length;
    return '<button class="g-hbook" data-go="g/' + rds[0].c + '"><span class="g-w"><b>' + a.w + '%</b><i style="width:' + (a.w * 3) + 'px"></i></span><span class="g-hn"><b>' + esc(bookName(p)) + '</b><small>' + esc(a.n) + '</small></span><span class="g-hc">' + rds.length + ' ' + esc(tr('leituras','readings')) + ' · ' + los + ' LOs</span><span class="g-hp"><i style="width:' + Math.round(100 * nd / rds.length) + '%"></i></span></button>'; }).join('') + '</div>';
 }).join('');
 const sec = '<section class="paper g-home"><div class="kicker">' + esc(tr('Plano oficial GARP · FRM 2027','Official GARP plan · FRM 2027')) + '</div><h3>' + esc(tr('Estude na ordem da GARP: livro → leitura → objetivos','Study in GARP order: book → reading → objectives')) + '</h3><p class="lo-intro">' + esc(tr('Estrutura, pesos e formato do exame conforme o 2027 FRM Study Guide, o 2027 FRM Learning Objectives e o 2027 FRM Candidate Guide. Cada leitura abre os objetivos oficiais, as notas de estudo e os capítulos de fórmula ligados a ela.','Structure, weights and exam format as in the 2027 FRM Study Guide, Learning Objectives and Candidate Guide. Each reading opens the official objectives, study notes and the formula chapters linked to it.')) + '</p><div class="g-hgrid">' + parts + '</div></section>';
 const om = document.querySelector('#content .overview-metrics');
 if (om) om.insertAdjacentHTML('afterend', sec); else $('content').insertAdjacentHTML('afterbegin', sec);
};


const _nav = window.navigate;
window.navigate = function(id, push = true){
 const rd = /^g\//.test(id || '') && DATA.readings.find(r=>r.c === id.slice(2));
 if (!rd){ state.gcode = null; return _nav(id, push); }
 stopPlay(); stopSweep(); stopPracticeTimer();
 state.view = 'garp'; state.id = null; state.gcode = rd.c;
 document.body.classList.add('reading');
 if (push && location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
 renderChapter(rd); renderNav(); closeMenu(); window.scrollTo({top:0, behavior:'instant'});
};
const _rv = window.renderView;
window.renderView = function(){ if (state.view === 'garp'){ const rd = DATA.readings.find(r=>r.c === state.gcode); if (rd) return renderChapter(rd); } return _rv(); };
document.addEventListener('DOMContentLoaded', ()=>{ if (/^#g\//.test(location.hash)) navigate(location.hash.slice(1), false); else { if (state.view === 'home') home(); renderNav(); } });
})();
