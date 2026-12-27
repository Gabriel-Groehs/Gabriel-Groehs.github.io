/* ===== FRM2 · Matriz de cobertura curricular FRM 2027 =====
 * Fonte primária: GARP, "2027 FRM Learning Objectives" (frm27-lobs.pdf). Os enunciados dos LOs são reproduzidos literalmente, em inglês.
 * Dados em <script type="application/json" id="frm27-data">: areas[{n,w,p,k}] e readings[{c,t,b,p,l,o:[{t,s,q,h}]}]
 *  c = código oficial da leitura; p = página no PDF; l = capítulos do atlas mapeados manualmente à leitura;
 *  o.s = aderência textual automática do LO aos capítulos mapeados: ok (alta), part (parcial), gap (lacuna provável).
 * Três medidas separadas, que nunca se misturam:
 *  aderência = heurística textual antiga entre o LO e os capítulos de fórmula (não olha as lições longas nem o estudante);
 *  domínio do capítulo = exercícios gerados do capítulo (frm-mastery, frm-completed);
 *  domínio do LO = questões respondidas daquele objetivo (FRM2.qbank, frm-evidence).
 * Níveis: 0 não iniciado · 1 estudado · 2 praticado · 3 dominado.
 */
(function(){
"use strict";
const DATA = JSON.parse(document.getElementById('frm27-data').textContent);
const NOTES = (()=>{ try { return JSON.parse(document.getElementById('frm27-notes').textContent); } catch (e) { return {}; } })();
const noteOf = (rd, i) => (NOTES[rd.c] || [])[i] || null;
function noteHTML(n){ return '<p>' + esc(tr(n.pt, n.en)) + '</p>' + (n.f ? '<code class="lo-f">' + esc(tr(n.f, n.fe || n.f)) + '</code>' : ''); }
const PART = c => ['FRM','QA','FMP','VRM'].includes(c.split('-')[0]) ? 1 : 2;
const LABS = {FRM:['portfolio'], QA:['montecarlo','bootstrap','clustering'], FMP:['options','curve'], VRM:['options','curve','montecarlo','backtest'], MR:['backtest','montecarlo','bootstrap'], CR:['creditbook','bank'], ORR:['bank'], LTR:['bank','curve'], IM:['portfolio'], CI:['bank']};
const ST = {ok:['Alta aderência','High adherence','#116d53'], part:['Parcial','Partial','#a86f12'], gap:['Lacuna provável','Probable gap','#a24c42']};
const LV = [['Não iniciado','Not started'],['Estudado','Studied'],['Praticado','Practiced'],['Dominado','Mastered']];
const F = {part:0, area:-1, st:'', q:'', text:'', lv:-1};

/* registro de tentativas: alimenta o nível de domínio */
const mastery = () => safeStore.get('frm-mastery', {});
const _bindQuiz = window.bindQuiz;
window.bindQuiz = function(l, question, onCorrect, onAttempt){
 return _bindQuiz(l, question, onCorrect, (a, ok)=>{
  const m = mastery(), r = m[l.id] || {ok:0, err:0, t:0};
  if (ok) r.ok++; else r.err++; r.t = Date.now(); m[l.id] = r; safeStore.set('frm-mastery', m);
  if (onAttempt) onAttempt(a, ok);
 });
};
function lessonLevel(id, m){
 const r = m[id];
 if (r && r.ok >= 3 && r.ok / (r.ok + r.err) >= .75) return 3;
 if (r && r.ok >= 1) return 2;
 return state.completed.has(id) ? 1 : 0;
}
/* nível dos capítulos de fórmula da leitura; null quando a leitura não tem capítulo */
function chapterLevel(rd, m){ return rd.l.length ? Math.min(...rd.l.map(id=>lessonLevel(id, m))) : null; }
const idOf = (rd, i) => 'FRM27-' + rd.c + '-LO' + (i + 1);
const loLevel = (rd, i) => FRM2.qbank ? FRM2.qbank.level(idOf(rd, i)) : 0;
const deepOf = (rd, i) => { const d = (FRM2.deep || {})[rd.c]; return d ? d.sections.map((x, k)=>(x.los || []).includes(i + 1) ? k + 1 : 0).filter(Boolean) : []; };
FRM2.chapterLevel = chapterLevel;
FRM2.curriculum = DATA;
/* título da leitura: em PT, tradução do atlas (tp); o título oficial é sempre o t, em inglês */
const official = rd => rd.t.replace(/^Chapter\s+\d+\.\s*/i, ''), title = rd => tr(rd.tp || official(rd), official(rd));
const origAttr = rd => state.lang === 'pt' && rd.tp ? ' title="' + esc('Título oficial: ' + official(rd)) + '"' : '';
FRM2.title = title; FRM2.officialTitle = official; FRM2.origAttr = origAttr;
FRM2.traceCSV = () => rowsCSV();
FRM2.coverageStats = function(){
 const m = mastery(), s = {readings:DATA.readings.length, los:0, ok:0, part:0, gap:0, quant:0, noChapter:0, noted:0, deep:0, lv:[0,0,0,0], chLv:[0,0,0,0]};
 for (const rd of DATA.readings){ const cl = chapterLevel(rd, m); if (cl === null) s.noChapter++; else s.chLv[cl]++; rd.o.forEach((o, i)=>{ s.los++; s[o.s]++; if (o.q) s.quant++; if (noteOf(rd, i)) s.noted++; if (deepOf(rd, i).length) s.deep++; s.lv[loLevel(rd, i)]++; }); }
 return s;
};

function pill(st){ const x = ST[st]; return '<span class="cv-pill" style="--pc:' + x[2] + '">' + esc(tr(x[0], x[1])) + '</span>'; }
function lvPill(lv){ return '<span class="cv-lv l' + lv + '">' + esc(tr(LV[lv][0], LV[lv][1])) + '</span>'; }
function loCols(rd, i){
 const Q = FRM2.qbank, id = idOf(rd, i); if (!Q) return ['', '', '', '', '', '', '', '', ''];
 const s = Q.state(id), lv = Q.level(id);
 return [LV[lv][1], lv === 3 ? '' : Q.missing(id).join(' '), s ? s.n : 0, s ? s.ok : 0, s ? s.err : 0, s ? s.qs.size : 0, s ? s.reviews : 0, s && s.nextAt ? new Date(s.nextAt).toISOString() : '', (Q.byLo[id] || []).length];
}
function rowsCSV(){
 const m = mastery(), q = s => '"' + String(s).replace(/"/g, '""') + '"';
 const REF = new Set((()=>{ try { return JSON.parse(document.getElementById('frm2-refdata').textContent).map(r=>r[0]); } catch (e) { return []; } })());
 const out = [['lo_id','part','area','reading_code','reading','source','source_page','lo_number','lo','lo_verb','lo_type','adherence_textual','study_note_en','study_note_pt','note_formula','atlas_chapters','formulas','independent_formula_reference','labs','lo_specific_assessment','chapter_exercises','chapters_studied','chapter_level','long_lesson_sections','lo_level','lo_missing_for_mastery','lo_answers','lo_correct_credited','lo_wrong','lo_distinct_questions','lo_spaced_reviews','lo_next_review','questions_in_bank'].join(',')];
 DATA.readings.forEach(rd=>{
  const area = DATA.areas.find((a,i)=>areaOf(rd) === i);
  rd.o.forEach((o, i)=>{ const n = noteOf(rd, i) || {};
   out.push(['FRM27-' + rd.c + '-LO' + (i + 1), PART(rd.c), q(area ? area.n : ''), rd.c, q(rd.t), q('GARP 2027 FRM Learning Objectives (frm27-lobs.pdf)'), rd.p, i + 1, q(o.t), o.t.split(/\s+/)[0].replace(/[^A-Za-z]/g, ''), o.q ? 'quantitative' : 'conceptual', o.s, q(n.en || ''), q(n.pt || ''), q(n.f || ''), q(rd.l.join(' ')), q(rd.l.map(id=>(findLesson(id) || {}).formula || '').join(' | ')), q(rd.l.filter(id=>REF.has(id)).join(' ')), q((LABS[rd.c.split('-')[0]] || []).join(' ')), q((()=>{ const p = FRM2.qbank && FRM2.qbank.byId['FRM27-' + rd.c + '-LO' + (i + 1)]; return p ? 'original MCQ (' + p.it.kind + (p.it.kind === 'calc' ? ', key recomputed' : '') + ', difficulty ' + (p.it.difficulty || 2) + ')' : 'none'; })()), q(rd.l.length + ' (1 per chapter, not LO-specific)'), q(rd.l.filter(id=>state.completed.has(id)).length + ' of ' + rd.l.length), chapterLevel(rd, m) === null ? 'No chapter' : LV[chapterLevel(rd, m)][1], q(deepOf(rd, i).join(' ')), ...loCols(rd, i)].join(','));
  });
 });
 return out.join('\n');
}
const PREF = ['FRM','QA','FMP','VRM','MR','CR','ORR','LTR','IM','CI'];
function areaOf(rd){ return PREF.indexOf(rd.c.split('-')[0]); }

function lessonLOs(l){
 const rds = DATA.readings.filter(rd=>rd.l.includes(l.id));
 if (!rds.length) return '';
 return '<section class="paper lo-sec" id="loSec"><div class="kicker">' + esc(tr('Objetivos oficiais FRM 2027','Official FRM 2027 objectives')) + '</div><h3>' + esc(tr('O que a GARP pede nesta leitura','What GARP asks in this reading')) + '</h3><p class="lo-intro">' + esc(tr('Enunciado literal do frm27-lobs.pdf, em inglês, seguido de uma nota de estudo independente (não oficial) que responde ao objetivo.','Verbatim statement from frm27-lobs.pdf, followed by an independent (unofficial) study note answering the objective.')) + '</p>' +
  rds.map(rd=>'<div class="lo-read"><header><button class="outline lo-go" data-go="g/' + rd.c + '">' + esc(rd.c) + ' ↗</button><b' + origAttr(rd) + '>' + esc(title(rd)) + '</b><span class="cv-page">p. ' + rd.p + '</span></header>' + rd.o.map((o, i)=>{ const nt = noteOf(rd, i); return '<div class="lo-item"><div class="lo-q">' + esc(o.t) + '<span class="lo-tag">' + (i + 1) + '/' + rd.o.length + '</span></div>' + (nt ? '<div class="lo-note">' + noteHTML(nt) + '</div>' : '<div class="lo-note"><p class="tiny">' + esc(tr('Nota de estudo ainda não escrita.','Study note not written yet.')) + '</p></div>') + '</div>'; }).join('') + '</div>').join('') + '</section>';
}
FRM2.lessonLOs = lessonLOs; FRM2.noteOf = noteOf; FRM2.noteHTML = noteHTML; FRM2.LABS = LABS; FRM2.lessonLevel = lessonLevel;
const _renderLesson = window.renderLesson;
window.renderLesson = function(l){
 const r = _renderLesson.apply(this, arguments);
 const html = lessonLOs(l), nav = document.querySelector('#content .bottom-nav');
 if (html){ if (nav) nav.insertAdjacentHTML('beforebegin', html); else $('content').insertAdjacentHTML('beforeend', html); }
 return r;
};

window.renderCoverage = function(){
 $('crumb').textContent = tr('FRM / MATRIZ CURRICULAR 2027','FRM / 2027 CURRICULUM MATRIX');
 const s = FRM2.coverageStats(), m = mastery();
 const card = (k, v, sub) => '<div class="cv-card"><b>' + v + '</b><span>' + esc(k) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
 let h = '<div class="chapter-head"><div><div class="tag">FRM · 2027 · GARP</div><h2>' + esc(tr('Matriz de cobertura curricular','Curriculum coverage matrix')) + '</h2><p class="subtitle">' + esc(tr('Cada objetivo de aprendizagem oficial (LO) da GARP para 2027, com a leitura, a página no documento oficial, os capítulos do atlas, as fórmulas, os exercícios, os laboratórios e o seu nível de domínio.','Every official GARP 2027 learning objective (LO), with its reading, page in the official document, atlas chapters, formulas, exercises, labs and your mastery level.')) + '</p></div><div class="x-headbtns"><button class="outline" id="cvCsv">' + esc(tr('Exportar CSV','Export CSV')) + '</button></div></div>';
 h += '<section class="paper cv-src"><p>' + esc(tr('Fonte primária: GARP, 2027 FRM Learning Objectives (frm27-lobs.pdf) e 2027 FRM Study Guide (frm27-sg.pdf). Os enunciados dos LOs aparecem literalmente, em inglês. O vínculo leitura → capítulo foi feito manualmente. A aderência de cada LO é uma classificação textual automática entre o enunciado e o texto dos capítulos mapeados; ela orienta a revisão de lacunas, mas não substitui a conferência humana. São três medidas independentes. Aderência: a classificação textual acima, que é antiga e não considera as lições longas. Domínio do capítulo: exercícios gerados das fórmulas. Domínio do objetivo: questões daquele LO, em questões e dias diferentes.','Primary source: GARP, 2027 FRM Learning Objectives (frm27-lobs.pdf) and 2027 FRM Study Guide (frm27-sg.pdf). LO statements are quoted verbatim. The reading → chapter link was made manually. Each LO\'s adherence is an automatic textual classification between the statement and the mapped chapters\' text; it guides gap review but does not replace human checking. These are three independent measures. Adherence: the textual classification above, which is old and ignores the long lessons. Chapter mastery: generated formula exercises. Objective mastery: questions on that LO, on different questions and days.')) + '</p></section>';
 h += '<div class="cv-cards">' + card(tr('leituras oficiais','official readings'), s.readings) + card(tr('objetivos (LOs)','objectives (LOs)'), s.los, s.quant + ' ' + tr('quantitativos','quantitative')) + card(tr('alta aderência','high adherence'), s.ok, Math.round(100 * s.ok / s.los) + '%') + card(tr('parciais','partial'), s.part, Math.round(100 * s.part / s.los) + '%') + card(tr('lacunas prováveis','probable gaps'), s.gap, Math.round(100 * s.gap / s.los) + '%') + card(tr('com nota de estudo','with study note'), s.noted, Math.round(100 * s.noted / s.los) + '%') + card(tr('LOs dominados (questões do LO)','LOs mastered (LO questions)'), s.lv[3], s.lv[2] + ' ' + tr('praticados','practiced') + ' · ' + s.lv[1] + ' ' + tr('estudados','studied')) + '</div>';
 h += '<div class="cv-filters paper"><span class="x-seg" id="cvPart"><button data-p="0">' + esc(tr('Todas','All')) + '</button><button data-p="1">Part I</button><button data-p="2">Part II</button></span>' +
  '<select id="cvSt"><option value="">' + esc(tr('Toda aderência','Any adherence')) + '</option><option value="ok">' + esc(tr('Alta','High')) + '</option><option value="part">' + esc(tr('Parcial','Partial')) + '</option><option value="gap">' + esc(tr('Lacuna provável','Probable gap')) + '</option><option value="nonote">' + esc(tr('Sem nota de estudo','No study note')) + '</option></select>' +
  '<select id="cvQ"><option value="">' + esc(tr('Conceituais e quantitativos','Conceptual and quantitative')) + '</option><option value="q">' + esc(tr('Só quantitativos','Quantitative only')) + '</option><option value="c">' + esc(tr('Só conceituais','Conceptual only')) + '</option></select>' +
  '<select id="cvLv"><option value="-1">' + esc(tr('Qualquer domínio do LO','Any LO mastery')) + '</option>' + LV.map((x,i)=>'<option value="' + i + '">' + esc(tr(x[0], x[1])) + '</option>').join('') + '</select>' +
  '<input id="cvText" type="search" placeholder="' + esc(tr('Buscar LO, leitura ou código (ex.: VRM-12, CVA)…','Search LO, reading or code (e.g. VRM-12, CVA)…')) + '"><span class="tiny" id="cvCount"></span></div><div id="cvBody"></div>';
 $('content').innerHTML = h;
 const pp = () => document.querySelectorAll('#cvPart button').forEach(b=>b.setAttribute('aria-pressed', String(Number(b.dataset.p) === F.part)));
 document.querySelectorAll('#cvPart button').forEach(b=>b.onclick = () => { F.part = Number(b.dataset.p); pp(); body(); }); pp();
 $('cvSt').value = F.st; $('cvQ').value = F.q; $('cvLv').value = F.lv; $('cvText').value = F.text;
 $('cvSt').onchange = e => { F.st = e.target.value; body(); };
 $('cvQ').onchange = e => { F.q = e.target.value; body(); };
 $('cvLv').onchange = e => { F.lv = Number(e.target.value); body(); };
 $('cvText').oninput = e => { F.text = e.target.value; body(); };
 $('cvCsv').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + rowsCSV()], {type:'text/csv'})); a.download = 'frm2027_matriz_cobertura.csv'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000); };
 body();
};
function body(){
 const m = mastery(), txt = F.text.trim().toLowerCase();
 let n = 0, h = '';
 DATA.areas.forEach((a, ai)=>{
  const rds = DATA.readings.filter(rd=>areaOf(rd) === ai && (!F.part || PART(rd.c) === F.part));
  if (!rds.length) return;
  let inner = '', cnt = 0, ok = 0, tot = 0;
  for (const rd of rds){
   const cl = chapterLevel(rd, m);
   const hitR = !txt || (rd.c + ' ' + rd.t + ' ' + (rd.tp || '') + ' ' + rd.b).toLowerCase().includes(txt);
   const los = rd.o.filter((o, i)=>(F.lv < 0 || loLevel(rd, i) === F.lv) && (!F.st || o.s === F.st || (F.st === 'nonote' && !noteOf(rd, i))) && (!F.q || (F.q === 'q') === o.q) && (hitR || o.t.toLowerCase().includes(txt)));
   tot += rd.o.length; ok += rd.o.filter(o=>o.s === 'ok').length;
   if (!los.length) continue;
   cnt += los.length;
   const chaps = rd.l.map(id=>findLesson(id)).filter(Boolean);
   const labs = (LABS[rd.c.split('-')[0]] || []).map(id=>{ const c = labConfigs.find(x=>x.id === id); return c ? '<button class="outline cv-lab" data-lab="' + id + '">' + esc(b(c.name).split(':')[0]) + '</button>' : ''; }).join('');
   inner += '<article class="cv-read"><header><code>' + esc(rd.c) + '</code><div><h3>' + esc(state.lang === 'pt' ? title(rd) : rd.t) + '</h3>' + (state.lang === 'pt' ? '<p class="cv-book">' + esc(tr('Título oficial: ','Official title: ')) + '<span lang="en">' + esc(rd.t) + '</span></p>' : '') + (rd.b ? '<p class="cv-book">' + esc(rd.b) + '</p>' : '') + '</div><span class="cv-page" title="' + esc(tr('Página no frm27-lobs.pdf','Page in frm27-lobs.pdf')) + '">p. ' + rd.p + '</span>' + (cl === null ? '' : '<span class="cv-chl">' + esc(tr('Capítulos','Chapters')) + ' ' + lvPill(cl) + '</span>') + '</header>' +
    '<div class="cv-links"><span class="cv-k">' + esc(tr('Capítulos','Chapters')) + '</span>' + (chaps.length ? chaps.map(l=>'<button class="outline" data-go="' + l.id + '">' + (state.completed.has(l.id) ? '✓ ' : '') + esc(b(l.title)) + ' · <span class="cv-f">' + esc(l.formula.length > 38 ? l.formula.slice(0, 37) + '…' : l.formula) + '</span></button>').join('') : '<span class="cv-none">' + esc(tr('nenhum capítulo ainda: lacuna de cobertura','no chapter yet: coverage gap')) + '</span>') + '</div>' +
    '<div class="cv-links"><span class="cv-k">' + esc(tr('Exercícios','Exercises')) + '</span><span class="cv-ex">' + chaps.length + ' ' + esc(tr('exercícios gerados (1 por capítulo, valores sorteados)','generated exercises (1 per chapter, random values)')) + '</span><span class="cv-k">' + esc(tr('Laboratórios','Labs')) + '</span>' + labs + '</div>' +
    '<ol class="cv-los">' + los.map(o=>{ const nt = noteOf(rd, rd.o.indexOf(o)), id = idOf(rd, rd.o.indexOf(o)), ds = deepOf(rd, rd.o.indexOf(o)); return '<li value="' + (rd.o.indexOf(o) + 1) + '"><span class="cv-lo">' + esc(o.t) + '</span><span class="cv-tags">' + (FRM2.qbank ? FRM2.qbank.lvPill(FRM2.qbank.level(id), id) : '') + (ds.length ? '<span class="cv-type">' + esc(tr('lição longa','long lesson')) + ' §' + ds.join(', ') + '</span>' : '') + pill(o.s) + '<span class="cv-type">' + esc(o.q ? tr('quantitativo','quantitative') : tr('conceitual','conceptual')) + '</span></span>' + (nt ? '<details class="cv-note"><summary>' + esc(tr('Nota de estudo','Study note')) + '</summary>' + noteHTML(nt) + '</details>' : '') + '</li>'; }).join('') + '</ol></article>';
  }
  n += cnt;
  if (!inner) return;
  h += '<details class="coverage-section cv-area" ' + (txt || F.st || F.lv >= 0 ? 'open' : (ai === 0 ? 'open' : '')) + '><summary>Part ' + (ai < 4 ? 'I' : 'II') + ' · ' + esc(a.n) + '<small>' + esc(tr('peso','weight')) + ' ' + a.w + '% · ' + cnt + ' LOs · ' + Math.round(100 * ok / Math.max(1, tot)) + '% ' + esc(tr('alta aderência','high adherence')) + '</small></summary><div class="cv-kp"><b>' + esc(tr('Pontos de conhecimento (GARP)','Knowledge points (GARP)')) + '</b> ' + a.k.map(esc).join(' · ') + ' <span class="cv-page">p. ' + a.p + '</span></div>' + inner + '</details>';
 });
 $('cvBody').innerHTML = h || '<p class="paper">' + esc(tr('Nenhum LO com esses filtros.','No LO matches these filters.')) + '</p>';
 $('cvCount').textContent = n + ' LOs';
 document.querySelectorAll('.cv-lab').forEach(bt=>bt.onclick = e => { e.stopPropagation(); state.labId = bt.dataset.lab; navigate('labs'); });
}
document.addEventListener('DOMContentLoaded', ()=>{ if (state.view === 'coverage') renderCoverage(); });
})();
