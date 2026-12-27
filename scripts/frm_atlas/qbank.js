/* Banco de questões por LO: questões originais de treinamento (não oficiais GARP), domínio por LO com revisão espaçada, treino e simulados */
(function(){
'use strict';
const DATA = FRM2.curriculum, PREF = ['FRM','QA','FMP','VRM','MR','CR','ORR','LTR','IM','CI'];
const J = (id, fb) => { try { return JSON.parse(document.getElementById(id).textContent); } catch (e) { return fb; } };
const QB = J('frm27-qbank', {}), QB2 = J('frm27-qbank2', []), EV = FRM2.ev;
const pre = c => c.split('-')[0];
const loId = (c, i) => 'FRM27-' + c + '-LO' + (i + 1);
/* Identificadores: a primeira questão de cada LO usa o próprio id do LO (estável desde a primeira versão); as demais, <LO>-Q2, <LO>-Q3…
 * Exposição: toda questão exibida (treino, leitura ou simulado) é registrada em frm-q-exposed; ver sem responder não dá crédito, mas tira o valor de inédita.
 * Conjuntos: train = treino · blind-* = só aparece no treino depois de usada num simulado cego · holdout = nunca aparece no treino */
const POOL = [], BANK = [], LOS = {};
DATA.readings.forEach(rd=>rd.o.forEach((o, i)=>{ LOS[loId(rd.c, i)] = {c:rd.c, i, rd, o}; const it = (QB[rd.c] || [])[i]; if (it){ const p = {id:loId(rd.c, i), lo:loId(rd.c, i), c:rd.c, i, rd, it, set:'train'}; POOL.push(p); BANK.push(p); } }));
QB2.forEach(it=>{ const lo = EV.loOf(it.id), L = LOS[lo]; if (L) BANK.push({id:it.id, lo, c:L.c, i:L.i, rd:L.rd, it, set:it.set || 'train'}); });
const byId = Object.fromEntries(BANK.map(p=>[p.id, p])), byLo = {};
BANK.forEach(p=>(byLo[p.lo] = byLo[p.lo] || []).push(p));
const qlang = () => safeStore.get('frm-q-lang', 'en');
const L2 = (o, k) => (qlang() === 'pt' ? o[k + '_pt'] || o.pt : o[k + '_en'] || o.en) || '';
const needsCalc = lo => !!LOS[lo] && /(^|[^o] |[^t]o )\b(calculate|compute)\b/i.test(LOS[lo].o.t);
let sRaw = null, sSet = new Set();
const studied = lo => { const a = safeStore.get('frm-garp-done', []), r = a.join(); if (r !== sRaw){ sRaw = r; sSet = new Set(a); } return !!LOS[lo] && sSet.has(LOS[lo].c); };
const ev = EV.make({get:(k, f)=>safeStore.get(k, f), set:(k, v)=>safeStore.set(k, v)}, {kindOf:q=>byId[q] ? byId[q].it.kind : '', needsCalc, studied}, ()=>Date.now());
window.addEventListener('storage', ()=>ev.refresh());
const level = lo => ev.level(lo);
/* disponível no treino: conjunto de treino, ou questão cega já exibida e fora de simulado em andamento */
const running = () => { const s = new Set(); [1, 2].forEach(p=>{ const x = safeStore.get('frm-mock-' + p, null); if (x && !x.done) x.ids.forEach(id=>s.add(id)); }); return s; };
function trainable(lo, run){ return (byLo[lo] || []).filter(p=>p.set === 'train' || (/^blind/.test(p.set) && ev.exposed(p.id) && !(run || running()).has(p.id))); }
const pickFor = lo => { const l = trainable(lo); return l.length ? byId[ev.pick(lo, l.map(p=>p.id))] : null; };
const LVN = [['Não iniciado','Not started'],['Estudado','Studied'],['Praticado','Practiced'],['Dominado','Mastered']];
const MISS = {ok:['3 acertos com crédito','3 credited correct answers'], distinct:['acertos em 2 questões diferentes','correct answers on 2 different questions'], reviews:['2 revisões certas em dias diferentes','2 correct reviews on different days'], fresh:['1 revisão certa numa questão nunca vista','1 correct review on a question never seen before'], acc:['75% de acerto','75% accuracy'], last:['última resposta correta','last answer correct'], calc:['1 acerto de cálculo','1 correct calculation']};
function lvTitle(lo, lv){
 if (lv === 3) return tr('Dominado: acertos em questões diferentes e em dias diferentes.','Mastered: correct on different questions and on different days.');
 const m = ev.missing(lo), one = m.some(x=>x === 'distinct' || x === 'fresh') && (byLo[lo] || []).filter(p=>p.set !== 'holdout').length < 2;
 return tr('Para “dominado” falta: ','Missing for “mastered”: ') + m.map(x=>tr(MISS[x][0], MISS[x][1])).join('; ') + '.' + (one ? ' ' + tr('Este objetivo ainda só tem uma questão no banco; a segunda está prevista.','This objective still has only one question in the bank; the second one is planned.') : '');
}
const lvPill = (lv, lo) => '<span class="cv-lv l' + lv + '" title="' + esc(lvTitle(lo, lv)) + '">' + esc(tr(LVN[lv][0], LVN[lv][1])) + '</span>';
const dt = t => new Date(t).toLocaleDateString(state.lang === 'pt' ? 'pt-BR' : 'en-GB', {day:'2-digit', month:'short'});
FRM2.qbank = {POOL, BANK, byId, byLo, LOS, ev, level, needsCalc, count:POOL.length, missing:lo=>ev.missing(lo), state:lo=>ev.state(lo), lvPill, trainable};

/* ---------- item ---------- */
const KIND = {calc:['cálculo','calculation'], concept:['conceito','concept'], judgment:['julgamento','judgment']};
function itemHTML(p, opts = {}){
 const it = p.it, L = 'ABCD';
 return '<div class="qz" data-qid="' + p.id + '"><div class="qz-head"><span class="qz-badge">' + esc(tr('Questão original de treinamento · não é da GARP','Original training question · not from GARP')) + '</span><span class="qz-meta">' + esc(tr(KIND[it.kind] ? KIND[it.kind][0] : '', KIND[it.kind] ? KIND[it.kind][1] : '')) + ' · ' + esc(tr('dificuldade','difficulty')) + ' ' + (it.difficulty || 2) + ' · ~' + Math.round((it.time_s || 144) / 60 * 10) / 10 + ' min</span><button class="outline qz-lang" title="' + esc(tr('Alternar idioma da questão (a prova é em inglês)','Switch question language (the exam is in English)')) + '">' + (qlang() === 'pt' ? 'EN' : 'PT') + '</button></div>' +
  (opts.showLO ? '<div class="qz-lo"><button class="outline lo-go" data-go="g/' + p.c + '">' + esc(p.id) + ' ↗</button> ' + esc(p.rd.o[p.i].t) + '</div>' : '') +
  '<p class="qz-stem">' + esc(L2(it, 'stem')) + '</p><div class="qz-opts">' + it.options.map((o, k)=>'<button class="qz-opt" data-k="' + k + '"><b>' + L[k] + '</b><span>' + esc(L2(o)) + '</span></button>').join('') + '</div><div class="qz-fb"></div></div>';
}
function reveal(box, p, k){
 const it = p.it, ok = k === it.correct;
 box.querySelectorAll('.qz-opt').forEach((b, j)=>{ b.disabled = true; b.classList.toggle('right', j === it.correct); b.classList.toggle('wrong', j === k && !ok); b.insertAdjacentHTML('beforeend', '<em>' + esc(L2(it.why[j])) + '</em>'); });
 box.querySelector('.qz-fb').innerHTML = '<p class="qz-res ' + (ok ? 'ok' : 'bad') + '">' + esc(ok ? tr('Correto.','Correct.') : tr('Incorreto. A correta é ','Incorrect. The answer is ') + 'ABCD'[it.correct] + '.') + '</p><details class="qz-steps" open><summary>' + esc(tr('Resolução','Solution')) + '</summary><p>' + esc(L2(it, 'steps')) + '</p></details>';
 return ok;
}
/* ctx = {a: id da tentativa, k: resposta dada}. Trocar o idioma ou reabrir o item mantém a mesma tentativa: não abre nova chance. */
const newCtx = (src, qid) => { const x = qid && ev.exposed(qid) ? 1 : 0; if (qid) ev.expose([qid]); return {a:EV.newId(src), k:null, src, x}; };
function creditNote(r){
 const nx = r.state && r.state.nextAt ? dt(r.state.nextAt) : '';
 if (r.effect === 'credit') return tr('Contou para o domínio. Próxima revisão: ','Counted towards mastery. Next review: ') + nx + '.';
 if (r.effect === 'early') return tr('Não contou: é a mesma questão antes da data de revisão','Not counted: same question before its review date') + (r.state.stage ? ' (' + nx + ')' : '') + '.';
 if (r.effect === 'error') return tr('Foi para a revisão: volta em 10 minutos.','Sent to review: it comes back in 10 minutes.');
 return '';
}
function bindItem(box, p, onDone, ctx){
 ctx = ctx || newCtx('train', p.id);
 const show = () => { reveal(box, p, ctx.k); if (ctx.note) box.querySelector('.qz-fb').insertAdjacentHTML('beforeend', '<p class="tiny qz-credit">' + esc(ctx.note) + '</p>'); };
 box.querySelector('.qz-lang').onclick = () => { safeStore.set('frm-q-lang', qlang() === 'pt' ? 'en' : 'pt'); const n = document.createElement('div'); n.innerHTML = itemHTML(p, {showLO:!!box.querySelector('.qz-lo')}); const nb = n.firstChild; box.replaceWith(nb); bindItem(nb, p, onDone, ctx); };
 if (ctx.k !== null){ show(); return; }
 box.querySelectorAll('.qz-opt').forEach(b=>b.onclick = () => { if (ctx.k !== null) return; ctx.k = Number(b.dataset.k); const ok = ctx.k === p.it.correct; ctx.ok = ok; const r = ev.record({a:ctx.a, q:p.id, ok, k:ctx.k, src:ctx.src, x:ctx.x}); ctx.note = creditNote(r); show(); if (onDone) onDone(ok); });
}

/* ---------- página da leitura GARP ---------- */
const openCtx = {};
FRM2.afterChapter = function(rd){
 document.querySelectorAll('#content .lo-item').forEach((el, i)=>{
  const lo = loId(rd.c, i);
  el.querySelector('.lo-q').insertAdjacentHTML('beforeend', ' ' + lvPill(level(lo), lo));
  if (!byLo[lo]) return;
  el.insertAdjacentHTML('beforeend', '<div class="lo-qz"><button class="outline lo-try">' + esc(tr('Testar este objetivo','Test this objective')) + '</button><div class="lo-qzb"></div></div>');
  el.querySelector('.lo-try').onclick = () => {
   const host = el.querySelector('.lo-qzb'); if (host.innerHTML){ host.innerHTML = ''; return; }
   /* reabrir mostra a tentativa anterior, a menos que a revisão já tenha vencido ou exista outra questão ainda não vista */
   let o = openCtx[lo]; const nx = pickFor(lo); if (!nx) return;
   if (!o || (o.ctx.k !== null && (ev.due(lo) || !ev.exposed(nx.id)))) o = openCtx[lo] = {p:nx, ctx:newCtx('lo', nx.id)};
   host.innerHTML = itemHTML(o.p); bindItem(host.firstChild, o.p, ()=>{ const pill = el.querySelector('.lo-q .cv-lv'); if (pill) pill.outerHTML = lvPill(level(lo), lo); }, o.ctx);
  };
 });
};

/* ---------- treino ---------- */
const T = {scope:'all', mode:'new', list:[], k:0, ok:0, n:0};
function scopeOK(p){ const s = T.scope; if (s === 'all') return true; if (s === 'p1') return PREF.indexOf(pre(p.c)) < 4; if (s === 'p2') return PREF.indexOf(pre(p.c)) >= 4; if (s.startsWith('a:')) return pre(p.c) === s.slice(2); if (s.startsWith('r:')) return p.c === s.slice(2); return true; }
function buildList(){
 const now = Date.now(); let l = POOL.filter(scopeOK).map(p=>p.lo);
 const nx = lo => ev.state(lo).nextAt;
 if (T.mode === 'new') l = l.filter(lo=>!(ev.state(lo) && ev.state(lo).n));
 else if (T.mode === 'due') l = l.filter(lo=>ev.due(lo, now)).sort((a, b)=>nx(a) - nx(b));
 else if (T.mode === 'errors') l = EV.shuffle(l.filter(ev.wrong));
 else l = EV.shuffle(l);
 T.list = l; T.k = 0; T.ok = 0; T.n = 0; T.cur = null; T.active = true;
}
function trainCards(){
 const now = Date.now(), lv = [0,0,0,0], run = running();
 POOL.forEach(p=>lv[level(p.lo)]++);
 const due = POOL.filter(p=>ev.due(p.lo, now)).length, errs = POOL.filter(p=>ev.wrong(p.lo)).length, nq = Object.keys(byLo).reduce((s, lo)=>s + trainable(lo, run).length, 0);
 return '<div class="cv-cards">' + [[tr('questões no treino','training questions'), nq], [tr('dominados','mastered'), lv[3]], [tr('praticados','practiced'), lv[2]], [tr('estudados','studied'), lv[1]], [tr('revisões vencidas','reviews due'), due], [tr('a corrigir (erros)','to fix (errors)'), errs]].map(([k, v])=>'<div class="cv-card"><b>' + v + '</b><span>' + esc(k) + '</span></div>').join('') + '</div>';
}
function trainHead(){
 const areaOpts = PREF.map(p=>'<option value="a:' + p + '">' + esc(p + ' · ' + DATA.areas[PREF.indexOf(p)].n) + '</option>').join('');
 const rdOpts = FRM2.garp.ORDER.map(r=>'<option value="r:' + r.c + '">' + esc(r.c + ' · ' + FRM2.title(r).slice(0, 70)) + '</option>').join('');
 return '<div class="chapter-head"><div><div class="tag">FRM 2027 · ' + esc(tr('treino por objetivo','training by objective')) + '</div><h2>' + esc(tr('Treino por LO','LO training')) + '</h2><p class="subtitle">' + esc(tr('Questões originais por objetivo oficial. Um objetivo só fica dominado com acertos em questões diferentes e em dias diferentes; repetir a mesma questão antes da data de revisão não conta. Passe o mouse no nível para ver o que falta.','Original questions per official objective. An objective is mastered only with correct answers on different questions and on different days; repeating the same question before its review date does not count. Hover over the level to see what is missing.')) + '</p></div><div class="x-headbtns"><button class="primary" data-go="simulado-1">' + esc(tr('Simulado Part I','Part I mock exam')) + '</button><button class="outline" data-go="simulado-2">' + esc(tr('Simulado Part II','Part II mock exam')) + '</button></div></div>' +
  trainCards() +
  '<div class="cv-filters paper"><select id="trScope"><option value="all">' + esc(tr('Todo o currículo','Whole curriculum')) + '</option><option value="p1">Part I</option><option value="p2">Part II</option><optgroup label="' + esc(tr('Livro','Book')) + '">' + areaOpts + '</optgroup><optgroup label="' + esc(tr('Leitura','Reading')) + '">' + rdOpts + '</optgroup></select><select id="trMode"><option value="new">' + esc(tr('Objetivos ainda não tentados (ordem GARP)','Untried objectives (GARP order)')) + '</option><option value="due">' + esc(tr('Revisões vencidas (inclui erros)','Due reviews (errors included)')) + '</option><option value="errors">' + esc(tr('Caderno de erros','Error log')) + '</option><option value="random">' + esc(tr('Aleatório','Random')) + '</option></select><button class="primary" id="trGo">' + esc(tr('Começar','Start')) + '</button><span class="tiny" id="trInfo"></span></div><div id="trBody"></div>';
}
function trainStep(){
 const body = $('trBody'); if (!body) return;
 if (T.k >= T.list.length && T.back){ body.innerHTML = '<section class="paper"><h3>' + esc(tr('Bloco concluído','Block complete')) + '</h3><p>' + esc(T.ok + '/' + T.n + tr(' corretas. O que você errou volta para a revisão em 10 minutos.',' correct. What you missed comes back to review in 10 minutes.')) + '</p><button class="primary" data-go="' + T.back + '">' + esc(tr('Voltar para Hoje','Back to Today')) + '</button></section>'; return; }
 if (T.k >= T.list.length){ body.innerHTML = '<section class="paper"><p>' + esc(T.n ? tr('Sessão concluída: ','Session complete: ') + T.ok + '/' + T.n + tr(' corretas.',' correct.') : tr('Nenhuma questão neste filtro.','No question in this filter.')) + '</p></section>'; return; }
 if (!T.cur || T.cur.i !== T.k) T.cur = {i:T.k, p:pickFor(T.list[T.k]), ctx:null}, T.cur.ctx = newCtx('train', T.cur.p.id);
 const p = T.cur.p;
 body.innerHTML = '<section class="paper tr-card"><div class="tr-prog">' + (T.k + 1) + ' / ' + T.list.length + ' · ' + esc(p.rd.c + ' · ' + FRM2.title(p.rd)) + '</div>' + itemHTML(p, {showLO:true}) + '<div class="tr-nav"><button class="outline" id="trSkip">' + esc(tr('Pular','Skip')) + '</button><button class="primary" id="trNext" disabled>' + esc(tr('Próxima →','Next →')) + '</button></div></section>';
 bindItem(body.querySelector('.qz'), p, ok=>{ T.n++; if (ok) T.ok++; $('trNext').disabled = false; const c = document.querySelector('#content .cv-cards'); if (c) c.outerHTML = trainCards(); }, T.cur.ctx);
 $('trNext').disabled = T.cur.ctx.k === null;
 $('trNext').onclick = $('trSkip').onclick = () => { T.k++; trainStep(); window.scrollTo({top:0}); };
}
/* sessão montada por outra tela (Hoje): lista de LOs na ordem dada; um LO repetido recebe outra questão */
FRM2.qbank.start = (list, back) => { if (!list.length) return; navigate('treino'); T.list = list.slice(); T.k = 0; T.ok = 0; T.n = 0; T.cur = null; T.active = true; T.back = back || null; renderTrain(); };
FRM2.qbank.leave = () => { stopTimer(); T.active = false; T.back = null; live = null; };
function renderTrain(){
 if (T.back && T.active){ $('crumb').textContent = tr('FRM / SESSÃO DE HOJE','FRM / TODAY’S SESSION'); $('content').innerHTML = '<button class="outline tr-back" data-go="' + T.back + '">← ' + esc(tr('Voltar para Hoje','Back to Today')) + '</button><div id="trBody"></div>'; trainStep(); return; }
 $('crumb').textContent = tr('FRM / TREINO POR LO','FRM / LO TRAINING');
 $('content').innerHTML = trainHead();
 $('trScope').value = T.scope; $('trMode').value = T.mode;
 $('trGo').onclick = () => { T.scope = $('trScope').value; T.mode = $('trMode').value; buildList(); $('trInfo').textContent = tr('questões: ','questions: ') + T.list.length; trainStep(); };
 if (T.active){ $('trInfo').textContent = tr('questões: ','questions: ') + T.list.length; trainStep(); }
}

/* ---------- simulados ---------- */
const MOCK = {1:{n:100, w:{FRM:20, QA:20, FMP:30, VRM:30}}, 2:{n:80, w:{MR:20, CR:20, ORR:20, LTR:15, IM:15, CI:10}}};
const DUR = 4 * 3600e3;
const asItem = p => ({id:p.id, lo:p.lo, c:p.c, book:pre(p.c), d:p.it.difficulty || 2, fam:EV.family(p.it.stem_en)});
const ofPart = (p, part) => pre(p.c) in MOCK[part].w;
/* cego: só questões de conjuntos blind-* nunca exibidas; prática: o que já está no treino */
function blindDraw(part){ const l = BANK.filter(p=>/^blind/.test(p.set) && ofPart(p, part) && !ev.exposed(p.id)).map(asItem); const r = EV.assemble(l, MOCK[part], {}); return Object.keys(r.short).length ? null : r; }
function newMock(part, kind){
 const run = running(), r = kind === 'blind' ? blindDraw(part) : EV.assemble(BANK.filter(p=>ofPart(p, part) && (p.set === 'train' || (/^blind/.test(p.set) && ev.exposed(p.id) && !run.has(p.id)))).map(asItem), MOCK[part], {exposed:ev.exposed});
 if (!r) return null;
 const cur = safeStore.get('frm-mock-' + part, null); if (cur && !cur.done) return cur; /* outra aba já começou uma prova */
 const ex = {v:2, id:EV.newId('mock'), kind, part, ids:r.ids, seen0:r.seen, x:r.ids.filter(ev.exposed), ans:{}, mark:{}, start:Date.now(), k:0, done:false};
 safeStore.set('frm-mock-' + part, ex); return ex;
}
let timer = null, live = null, pos = null, note = '';
/* A prova salva é a única verdade: cada ação relê, aplica e grava. Devolve null se ela foi entregue, abandonada ou trocada em outra aba. */
const saved = part => safeStore.get('frm-mock-' + part, null);
function act(ex, fn){ const c = saved(ex.part); if (!c || c.id !== ex.id || c.done) return null; fn(c); safeStore.set('frm-mock-' + ex.part, c); return c; }
const OTHER = () => tr('Esta prova mudou em outra aba. Aqui está a situação atual dela.','This exam changed in another tab. This is its current state.');
window.addEventListener('storage', e=>{ const m = /^frm-mock-([12])$/.exec(e.key || ''); if (!m || state.view !== 'mock' || state.mockPart !== Number(m[1]) || !live) return; const c = saved(state.mockPart); if (!c || c.id !== live || c.done) note = OTHER(); if (c && c.id === live && c.done){ stopTimer(); live = null; renderResult(c); } else renderMock(state.mockPart); });
const noteHTML = () => { const n = note; note = ''; return n ? '<p class="mk-note" role="status">' + esc(n) + '</p>' : ''; };
function stopTimer(){ if (timer){ clearInterval(timer); timer = null; } }
const fmtT = ms => { ms = Math.max(0, ms); const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3); return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); };
function renderMock(part){
 stopTimer();
 $('crumb').textContent = 'FRM / ' + tr('SIMULADO','MOCK EXAM') + ' PART ' + (part === 1 ? 'I' : 'II');
 let ex = saved(part);
 const cfg = MOCK[part];
 const intro = '<div class="chapter-head"><div><div class="tag">FRM 2027 · Part ' + (part === 1 ? 'I' : 'II') + '</div><h2>' + esc(tr('Simulado','Mock exam')) + ' Part ' + (part === 1 ? 'I' : 'II') + '</h2><p class="subtitle">' + esc(tr(cfg.n + ' questões de múltipla escolha, 4 horas, como no 2027 FRM Candidate Guide. Distribuição pelos pesos do 2027 Study Guide: ', cfg.n + ' multiple-choice questions, 4 hours, as in the 2027 FRM Candidate Guide. Distribution by the 2027 Study Guide weights: ') + Object.entries(cfg.w).map(([k, v])=>k + ' ' + v + '%').join(' · ') + '. ' + tr('Questões originais de treinamento, não oficiais. Nenhuma estimativa de nota de corte é feita.','Original training questions, not official. No pass-mark estimate is made.')) + '</p></div></div>' + noteHTML();
 if (!ex || ex.done){
  live = null;
  const hist = safeStore.get('frm-mock-history', []).filter(h=>h.part === part).slice(-8).reverse(), bd = blindDraw(part);
  $('content').innerHTML = intro + '<section class="paper"><h3>' + esc(tr('Simulado cego','Blind mock exam')) + '</h3><p>' + esc(bd ? tr('Só questões que nunca apareceram para você. É a sua medida mais honesta: faça de uma vez, em 4 horas, sem consulta. Cada conjunto vale uma única vez; depois as questões entram no treino.','Only questions you have never been shown. This is your most honest measure: take it in one sitting, in 4 hours, without notes. Each set works only once; afterwards the questions join your training.') : tr('Não há questões inéditas suficientes para montar uma prova completa com os pesos oficiais. Novos conjuntos serão acrescentados.','There are not enough unseen questions for a full exam with the official weights. New sets will be added.')) + '</p>' + (bd ? '<button class="primary" id="mkBlind">' + esc(tr('Iniciar simulado cego','Start blind mock exam')) + '</button>' : '') + '</section>' +
   '<section class="paper" style="margin-top:16px"><h3>' + esc(tr('Simulado de prática','Practice mock exam')) + '</h3><p>' + esc(tr('Usa o banco de treino, com preferência pelo que você ainda não respondeu. Serve para treinar ritmo; a nota não mede prontidão, porque parte das questões pode já ser conhecida.','Uses the training bank, favouring what you have not answered yet. Good for pacing; the score does not measure readiness, because you may already know some questions.')) + '</p><button class="outline" id="mkNew">' + esc(tr('Iniciar simulado de prática','Start practice mock exam')) + '</button>' + (ex && ex.done ? ' <button class="outline" id="mkRes">' + esc(tr('Ver último resultado','See last result')) + '</button>' : '') + '</section>' +
   (hist.length ? '<section class="paper" style="margin-top:16px"><h3>' + esc(tr('Histórico','History')) + '</h3><table class="t-tab"><tr><th>' + esc(tr('Data','Date')) + '</th><th>' + esc(tr('Tipo','Type')) + '</th><th>' + esc(tr('Acertos','Score')) + '</th><th>' + esc(tr('Já vistas','Seen before')) + '</th><th>' + esc(tr('Tempo','Time')) + '</th></tr>' + hist.map(h=>'<tr><td>' + new Date(h.t).toLocaleString() + '</td><td>' + esc(h.kind === 'blind' ? tr('cego','blind') : tr('prática','practice')) + '</td><td>' + h.ok + '/' + h.n + ' (' + Math.round(100 * h.ok / h.n) + '%)</td><td>' + (h.seen === undefined ? '–' : h.seen) + '</td><td>' + fmtT(h.ms) + '</td></tr>').join('') + '</table></section>' : '');
  const go = k => { if (newMock(part, k)){ live = safeStore.get('frm-mock-' + part, {}).id; renderMock(part); } };
  $('mkNew').onclick = () => go('practice'); if ($('mkBlind')) $('mkBlind').onclick = () => go('blind');
  if ($('mkRes')) $('mkRes').onclick = () => renderResult(ex);
  return;
 }
 if (!ex.id){ ex.id = 'mock-v1-' + part + '-' + ex.start; ex.kind = 'practice'; safeStore.set('frm-mock-' + part, ex); }
 const left0 = DUR - (Date.now() - ex.start);
 if (left0 <= 0){ finish(ex); return; }
 if (live !== ex.id){
  $('content').innerHTML = intro + '<section class="paper"><h3>' + esc(tr('Simulado em andamento','Mock exam in progress')) + '</h3><p>' + esc(Object.keys(ex.ans).length + '/' + ex.ids.length + ' ' + tr('respondidas','answered') + ' · ' + tr('restam ','time left ') + fmtT(left0) + '. ' + tr('O relógio continua correndo com a página fechada, como na prova.','The clock keeps running while the page is closed, as in the exam.')) + '</p><button class="primary" id="mkGo">' + esc(tr('Retomar','Resume')) + '</button> <button class="outline" id="mkDrop">' + esc(tr('Abandonar','Abandon')) + '</button></section>';
  $('mkGo').onclick = () => { live = ex.id; renderMock(part); };
  $('mkDrop').onclick = () => { if (!confirm(tr('Abandonar este simulado? As respostas dele não serão corrigidas, e as questões já exibidas deixam de valer para um simulado cego.','Abandon this mock exam? Its answers will not be graded, and the questions already shown can no longer be used in a blind mock.'))) return; const c = saved(part); if (c && c.id === ex.id && !c.done) safeStore.set('frm-mock-' + part, null); else note = OTHER(); ev.refresh(); renderMock(part); };
  return;
 }
 if (pos && pos.id === ex.id) ex.k = pos.k; /* a posição é de cada aba */
 const draw = () => {
  pos = {id:ex.id, k:ex.k};
  const p = byId[ex.ids[ex.k]];
  if (!p){ ex.k = 0; }
  ev.expose([ex.ids[ex.k]]);
  $('content').innerHTML = '<div class="mk-bar paper"><b>Part ' + (part === 1 ? 'I' : 'II') + '</b><span id="mkClock" class="mk-clock"></span><span class="tiny">' + Object.keys(ex.ans).length + '/' + ex.ids.length + ' ' + esc(tr('respondidas','answered')) + ' · ' + Object.keys(ex.mark).length + ' ' + esc(tr('marcadas','flagged')) + '</span><button class="primary" id="mkEnd">' + esc(tr('Entregar','Submit')) + '</button></div>' +
   '<div class="mk-grid">' + ex.ids.map((id, i)=>'<button data-i="' + i + '" class="' + (i === ex.k ? 'cur ' : '') + (ex.ans[id] !== undefined ? 'ans ' : '') + (ex.mark[id] ? 'mark' : '') + '">' + (i + 1) + '</button>').join('') + '</div>' +
   '<section class="paper mk-q"><div class="tr-prog">' + esc(tr('Questão','Question')) + ' ' + (ex.k + 1) + ' / ' + ex.ids.length + '</div>' + mockItem(byId[ex.ids[ex.k]], ex) + '<div class="tr-nav"><button class="outline" id="mkPrev">←</button><button class="outline" id="mkMark">' + esc(ex.mark[ex.ids[ex.k]] ? tr('Desmarcar','Unflag') : tr('Marcar para revisão','Flag for review')) + '</button><button class="primary" id="mkNext">→</button></div></section>';
  const save = fn => { const k = ex.k, c = act(ex, c=>{ if (fn) fn(c); c.k = k; }); if (!c){ note = OTHER(); const z = saved(part); live = null; stopTimer(); if (z && z.id === ex.id && z.done) renderResult(z); else renderMock(part); return false; } ex = c; return true; };
  document.querySelectorAll('.mk-grid button').forEach(b=>b.onclick = () => { ex.k = Number(b.dataset.i); if (save()) draw(); });
  document.querySelectorAll('.mk-q .qz-opt').forEach(b=>b.onclick = () => { const id = ex.ids[ex.k]; if (save(c=>{ c.ans[id] = Number(b.dataset.k); })) draw(); });
  const lb = document.querySelector('.mk-q .qz-lang'); if (lb) lb.onclick = () => { safeStore.set('frm-q-lang', qlang() === 'pt' ? 'en' : 'pt'); draw(); };
  $('mkPrev').onclick = () => { ex.k = Math.max(0, ex.k - 1); if (save()) draw(); };
  $('mkNext').onclick = () => { ex.k = Math.min(ex.ids.length - 1, ex.k + 1); if (save()) draw(); };
  $('mkMark').onclick = () => { const id = ex.ids[ex.k]; if (save(c=>{ if (c.mark[id]) delete c.mark[id]; else c.mark[id] = 1; })) draw(); };
  $('mkEnd').onclick = () => { if (!save()) return; const miss = ex.ids.length - Object.keys(ex.ans).length; if (miss && !confirm(tr('Há ' + miss + ' questões sem resposta. Entregar mesmo assim?', miss + ' questions unanswered. Submit anyway?'))) return; finish(ex); };
  tick();
 };
 const tick = () => { const left = DUR - (Date.now() - ex.start), c = $('mkClock'); if (c) c.textContent = fmtT(left); if (left <= 0){ stopTimer(); finish(ex); } };
 draw(); timer = setInterval(tick, 1000);
}
function mockItem(p, ex){
 const it = p.it, sel = ex.ans[p.id];
 return '<div class="qz"><div class="qz-head"><span class="qz-meta">' + esc(tr('Questão original de treinamento','Original training question')) + '</span><button class="outline qz-lang">' + (qlang() === 'pt' ? 'EN' : 'PT') + '</button></div><p class="qz-stem">' + esc(L2(it, 'stem')) + '</p><div class="qz-opts">' + it.options.map((o, k)=>'<button class="qz-opt' + (sel === k ? ' sel' : '') + '" data-k="' + k + '"><b>' + 'ABCD'[k] + '</b><span>' + esc(L2(o)) + '</span></button>').join('') + '</div></div>';
}
function finish(ex){
 stopTimer(); live = null;
 const cur = saved(ex.part);
 if (!cur || cur.id !== ex.id){ note = OTHER(); renderMock(ex.part); return; }
 if (cur.done){ note = OTHER(); renderResult(cur); return; }
 ex = cur; /* respostas dadas em qualquer aba */
 const end = Math.min(Date.now(), ex.start + DUR); let ok = 0;
 /* ids de tentativa fixos por prova e questão: entregar duas vezes, ou em duas abas, não credita de novo */
 const evs = ex.ids.filter(id=>byId[id]).map(id=>{ const a = ex.ans[id], no = a === undefined, r = !no && a === byId[id].it.correct; if (r) ok++; return {a:ex.id + ':' + id, q:id, t:end, ok:r, k:no ? null : a, blank:no, x:(ex.x || []).includes(id), src:'mock'}; });
 ev.recordMany(evs); ev.expose(ex.ids, end);
 ex.done = true; ex.end = end; ex.ok = ok; safeStore.set('frm-mock-' + ex.part, ex);
 const h = safeStore.get('frm-mock-history', []); if (!h.some(x=>x.id === ex.id)){ h.push({id:ex.id, kind:ex.kind, seen:ex.seen0, part:ex.part, t:end, ok, blank:evs.filter(x=>x.blank).length, n:ex.ids.length, ms:end - ex.start}); safeStore.set('frm-mock-history', h.slice(-50)); }
 renderResult(ex);
}
function renderResult(ex){
 const by = {};
 const dif = {1:{n:0, ok:0}, 2:{n:0, ok:0}, 3:{n:0, ok:0}};
 ex.ids.forEach(id=>{ const p = byId[id]; if (!p) return; const k = pre(p.c), d = dif[p.it.difficulty || 2]; d.n++; if (ex.ans[id] === p.it.correct) d.ok++; by[k] = by[k] || {n:0, ok:0}; by[k].n++; if (ex.ans[id] === p.it.correct) by[k].ok++; });
 const wrong = ex.ids.map(id=>byId[id]).filter(p=>p && ex.ans[p.id] !== p.it.correct);
 $('content').innerHTML = '<div class="chapter-head"><div><div class="tag">' + esc(tr('Resultado do simulado','Mock exam result')) + '</div><h2>' + ex.ok + ' / ' + ex.ids.length + ' (' + Math.round(100 * ex.ok / ex.ids.length) + '%)</h2><p class="subtitle">' + esc((ex.kind === 'blind' ? tr('Simulado cego: nenhuma destas questões tinha aparecido antes. ','Blind mock: none of these questions had been shown before. ') : tr('Simulado de prática','Practice mock') + (ex.seen0 === undefined ? '. ' : tr(': ',': ') + ex.seen0 + '/' + ex.ids.length + tr(' questões já tinham sido vistas; não use a nota como medida de prontidão. ',' questions had been seen before; do not read the score as readiness. '))) + tr('Questões originais de treinamento; o resultado não prevê a nota oficial. O que você errou ou deixou em branco já está em “Revisões vencidas”.','Original training questions; the result does not predict the official score. Whatever you missed or left blank is already in “Due reviews”.')) + '</p>' + noteHTML() + '</div><div class="x-headbtns"><button class="primary" data-go="simulado-' + ex.part + '">' + esc(tr('Novo simulado','New mock exam')) + '</button></div></div>' +
  '<section class="paper"><table class="t-tab"><tr><th>' + esc(tr('Livro','Book')) + '</th><th>' + esc(tr('Acertos','Correct')) + '</th><th></th></tr>' + Object.entries(by).map(([k, v])=>'<tr><td>' + esc(k + ' · ' + DATA.areas[PREF.indexOf(k)].n) + '</td><td>' + v.ok + '/' + v.n + '</td><td><span class="mk-barv"><i style="width:' + Math.round(100 * v.ok / v.n) + '%"></i></span></td></tr>').join('') + '</table><p class="tiny">' + esc([1, 2, 3].map(d=>tr('dificuldade ','difficulty ') + d + ': ' + dif[d].ok + '/' + dif[d].n).join(' · ')) + '</p></section>' +
  '<section class="paper" style="margin-top:16px"><h3>' + esc(tr('Revisão das questões erradas ou em branco','Review of wrong or blank questions')) + ' (' + wrong.length + ')</h3><div id="mkRev"></div></section>';
 const host = $('mkRev');
 wrong.forEach(p=>{ const d = document.createElement('div'); d.innerHTML = itemHTML(p, {showLO:true}); const box = d.firstChild; host.appendChild(box); const a = ex.ans[p.id]; reveal(box, p, a === undefined ? -1 : a); box.querySelector('.qz-lang').remove(); });
}

/* ---------- rotas ---------- */
const _nav = window.navigate;
window.navigate = function(id, push = true){
 stopTimer();
 const m = /^(treino|simulado-([12]))$/.exec(id || '');
 T.active = false; T.back = null; if (!(m && m[2])) live = null;
 if (!m) return _nav(id, push);
 stopPlay(); stopSweep(); stopPracticeTimer();
 state.view = m[2] ? 'mock' : 'train'; state.mockPart = m[2] ? Number(m[2]) : 0; state.id = null; state.gcode = null;
 document.body.classList.add('reading');
 if (push && location.hash.slice(1) !== id) history.pushState(null, '', '#' + id);
 if (m[2]) renderMock(Number(m[2])); else renderTrain();
 renderNav(); closeMenu(); window.scrollTo({top:0, behavior:'instant'});
};
const _rv = window.renderView;
window.renderView = function(){ if (state.view === 'train') return renderTrain(); if (state.view === 'mock') return renderMock(state.mockPart); return _rv(); };
document.addEventListener('DOMContentLoaded', ()=>{ const h = location.hash.slice(1); if (/^(treino|simulado-[12])$/.test(h)) navigate(h, false); });
})();
