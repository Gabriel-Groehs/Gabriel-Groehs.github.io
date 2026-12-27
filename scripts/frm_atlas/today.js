/* ===== FRM2 · Hoje: o plano de estudo do dia =====
 * A lógica (FRM2.planner) é pura: recebe datas, LOs e tentativas; não lê relógio nem DOM. Por isso pode ser testada.
 * Regras: seg–sex 75 min (35 teoria, 25 questões, 15 revisão) · sáb 120 min (30 revisão, 60 misto, 30 erros) · domingo livre.
 * Folgas, horas por dia e data da prova são ajustáveis. Quatro sábados da revisão final viram simulado de 4 h; as 2 h a mais saem da semana.
 * Atraso: o dia recebe até 1,5 vez o ritmo do plano. replan() roda essa mesma regra para a frente e dá a data nova de cada LO.
 * Matéria nova só entra de segunda a sexta. Um LO só conta como praticado quando existe resposta registrada: nada é marcado sozinho.
 */
(function(){
'use strict';
const DAY = 864e5, CFG = {start:'2027-01-04', exam:'2027-08-13', phases:[['FRM','2027-01-04','2027-01-24'],['QA','2027-01-25','2027-03-07'],['FMP','2027-03-08','2027-05-09'],['VRM','2027-05-10','2027-06-27']]};
/* datas como dias civis locais, à prova de horário de verão */
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const add = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return key(d); };
const diff = (a, b2) => Math.round((at(b2) - at(a)) / DAY);
const wd = s => at(s).getDay();
const minutes = s => wd(s) === 0 ? 0 : wd(s) === 6 ? 120 : 75;
/* ajustes do aluno: exam, off (dias sem estudo), wk e sa (minutos em dia útil e no sábado), heavy (muita revisão vencida) */
function norm(o){
 if (o && o._n) return o; o = typeof o === 'string' ? {exam:o} : o || {};
 const n = {_n:1, exam:o.exam || CFG.exam, off:new Set(o.off || []), wk:+o.wk || 75, sa:+o.sa || 120, heavy:!!o.heavy}; n.mocks = new Set();
 for (let s = '2027-07-10'; s <= '2027-08-07' && n.mocks.size < 4; s = add(s, 7)) if (s < n.exam && !n.off.has(s)) n.mocks.add(s);
 return n;
}
/* minutos previstos: zero no domingo, na folga, no dia da prova e depois */
function planned(s, o){
 o = norm(o); const w = wd(s); if (s >= o.exam || o.off.has(s) || w === 0) return 0; if (w === 6) return o.mocks.has(s) ? 240 : o.sa;
 const sat = add(s, 6 - w); if (!o.mocks.has(sat)) return o.wk;
 const n = days(add(sat, -5), add(sat, -1)).filter(x=>!o.off.has(x)).length; return Math.max(0, o.wk - Math.round(Math.max(0, 240 - o.sa) / n));
}
const days = (a, b2) => { const o = []; for (let s = a; s <= b2; s = add(s, 1)) o.push(s); return o; };
const work = (a, b2) => days(a, b2).filter(s=>wd(s) % 6 !== 0);
/* los: [{id, book, w}] na ordem da GARP. Data prevista de cada LO: peso acumulado repartido pelos dias úteis da fase */
function baseline(los){
 const due = {};
 for (const [bk, a, z] of CFG.phases){ const l = los.filter(x=>x.book === bk), W = l.reduce((s, x)=>s + x.w, 0), D = work(a, z); let c = 0; for (const x of l){ c += x.w; due[x.id] = D[Math.min(D.length - 1, Math.ceil(c / W * D.length - 1e-9) - 1)]; } }
 return due;
}
const sum = l => l.reduce((s, x)=>s + x.w, 0);
const SPAN = work(CFG.start, CFG.phases[3][2]).length, LAST = CFG.phases[3][2], EXTRA = add(LAST, 7);
/* LOs de um dia: em dia, os previstos até ele (se já acabaram, os do próximo dia útil). Com atraso ou menos horas, até 1,5 vez o ritmo; com muita revisão vencida, metade do ritmo. No máximo 5. */
function pick(los, first, day, o, due, perDay){
 const pend = los.filter(x=>!first[x.id] || first[x.id] >= day); if (!pend.length || wd(day) % 6 === 0 || !planned(day, o)) return [];
 const debt = pend.some(x=>due[x.id] < day && !first[x.id]), k = o.wk / 75, lim = o.heavy ? perDay * .5 : debt || k < 1 ? perDay * 1.5 * k : Infinity, now = pend.filter(x=>due[x.id] <= day), src = now.length ? now : pend.filter(x=>due[x.id] === due[pend[0].id]), mx = Math.max(5, Math.round(5 * k)), l = []; let c = 0;
 for (const x of src){ if (l.length && (c + x.w > lim + 1e-9 || l.length >= mx)) break; l.push(x); c += x.w; }
 return l;
}
/* roda a regra do dia para a frente: data nova de cada LO ainda não praticado e fim da primeira passada */
function replan(los, first, ref, o){
 o = norm(o); const due = baseline(los), perDay = sum(los) / SPAN, f = {...first}, date = {}, o2 = {...o, heavy:false}; let left = los.filter(x=>!f[x.id]).length, d = ref, end = null, g = 0;
 for (; left > 0 && d < o.exam && g < 400; g++, d = add(d, 1)) for (const x of pick(los, f, d, d === ref ? o : o2, due, perDay)) if (!f[x.id]){ f[x.id] = date[x.id] = d; left--; end = d; }
 return {date, end:left ? null : end, left};
}
const split = (m, r) => { const t = r.reduce((a, b2)=>a + b2, 0), a = Math.round(m * r[0] / t / 5) * 5, b = Math.round(m * r[1] / t / 5) * 5; return [a, b, m - a - b]; };
/* first: {lo: dia da primeira resposta} */
function make(los, first, today, opt){
 const o = norm(opt), exam = o.exam, due = baseline(los), W = sum(los), perDay = W / SPAN, ref = today < CFG.start ? CFG.start : today, wk = wd(ref);
 const before = los.filter(x=>first[x.id] && first[x.id] < today), pend = los.filter(x=>!first[x.id] || first[x.id] >= today), rest = pend.filter(x=>!first[x.id]), debt = rest.filter(x=>due[x.id] < today);
 const phase = today < CFG.start ? 'before' : today > exam ? 'after' : today === exam ? 'exam' : today > LAST ? 'final' : 'first', list = phase === 'after' || phase === 'exam' ? [] : pick(los, first, ref, o, due, perDay);
 /* sem acelerar: ritmo do plano nos dias úteis disponíveis */
 let need = Math.ceil(sum(rest) / (perDay * o.wk / 75) - 1e-9), d = ref, g = 0; while (need > 0 && g++ < 1500){ if (wd(d) % 6 !== 0 && !o.off.has(d)) need--; if (need > 0) d = add(d, 1); }
 /* ritmo medido: o que foi praticado nos últimos 10 dias úteis disponíveis (a partir de 5) */
 const past = days(CFG.start, add(today, -1)).filter(s=>wd(s) % 6 !== 0 && !o.off.has(s)).slice(-10), pace = today > CFG.start && past.length >= 5 ? sum(los.filter(x=>first[x.id] >= past[0] && first[x.id] < today)) / past.length / perDay : null;
 const m = planned(ref, o), mock = o.mocks.has(ref);
 return {phase, free:!m, off:o.off.has(ref), mock, day:ref, wd:wk, minutes:m, blocks:!m ? [] : mock ? [240] : split(m, wk === 6 ? [30, 60, 30] : phase === 'final' && !list.length ? [30, 25, 20] : [35, 25, 15]), list, due, debt, debtMin:Math.round(sum(debt) * 206.25 * 60 / W), done:los.length - rest.length, total:los.length, planned:los.filter(x=>due[x.id] < today).length, forecast:rest.length ? d : null, pace, end:LAST, extra:EXTRA, exam, o, toExam:diff(today, exam), old:before};
}
/* minutos por dia útil que bastam para fechar a primeira passada até a data limite */
function enough(los, first, ref, opt, limit){ for (const wk of [75, 90, 105, 120, 150, 180]) if (wk > norm(opt).wk){ const z = replan(los, first, ref, {...opt, wk}); if (z.end && z.end <= limit) return wk; } return null; }
/* agenda no formato iCalendar, em horário local, sem enviar nada a lugar nenhum */
function ics(los, first, ref, opt, L){
 const o = norm(opt), z = replan(los, first, ref, o), by = {}, c = s => s.replace(/-/g, ''), q = s => s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n'), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FRM Atlas//Study plan//EN', 'CALSCALE:GREGORIAN'];
 los.forEach(x=>{ const d = z.date[x.id]; if (d) (by[d] = by[d] || []).push(x); });
 const fold = l => { const e = new TextEncoder(), o2 = []; let a = ''; for (const ch of l){ if (e.encode(a + ch).length > 73){ o2.push(a); a = ' '; } a += ch; } return o2.concat(a); };
 const at2 = (d, hm, m) => { const [h, mi] = hm.split(':').map(Number), t = h * 60 + mi + m, n = Math.floor(t / 1440), r = t % 1440; return c(add(d, n)) + 'T' + String(Math.floor(r / 60)).padStart(2, '0') + String(r % 60).padStart(2, '0') + '00'; };
 const ev = (d, a, b2, h, t) => out.push('BEGIN:VEVENT', 'UID:frm-' + d + '@frm-atlas.local', 'DTSTAMP:' + c(ref) + 'T000000Z', a, b2, ...fold('SUMMARY:' + q(h)), ...(t ? fold('DESCRIPTION:' + q(t)) : []), 'END:VEVENT');
 for (const d of days(ref, add(o.exam, -1))){ const m = planned(d, o); if (!m) continue; const l = by[d] || [], mk = o.mocks.has(d), sa = wd(d) === 6, tot = sa ? m : m + L.en, hm = mk ? L.mockAt : L.at; ev(d, 'DTSTART:' + at2(d, hm, 0), 'DTEND:' + at2(d, hm, tot), mk ? L.mock : l.length ? 'FRM · ' + l.map(x=>x.c + ' LO' + x.n).join(', ') : sa ? L.sat : L.rev, l.map(x=>x.c + ' LO' + x.n + ': ' + x.t).join('\n')); }
 ev(o.exam, 'DTSTART;VALUE=DATE:' + c(o.exam), 'DTEND;VALUE=DATE:' + c(add(o.exam, 1)), L.exam, ''); out.push('END:VCALENDAR'); return out.join('\r\n') + '\r\n';
}
FRM2.planner = {CFG, make, replan, enough, ics, norm, baseline, minutes, planned, days, work, add, diff, key, wd};

/* ---------- ligação com o atlas ---------- */
const Q = FRM2.qbank, E = FRM2.ev, DATA = FRM2.curriculum;
const LOS = Object.keys(Q.LOS).map(id=>({id, c:Q.LOS[id].c, n:Q.LOS[id].i + 1, book:Q.LOS[id].c.split('-')[0], w:Q.needsCalc(id) ? 1.5 : 1})).filter(x=>CFG.phases.some(p=>p[0] === x.book));
const firstDays = () => { const o = {}, d = safeStore.get('frm-evidence', null); ((d && d.ev) || []).forEach(e=>{ if (e.b) return; const lo = E.loOf(e.q); if (o[lo] === undefined || e.t < o[lo]) o[lo] = e.t; }); Object.keys(o).forEach(k=>o[k] = key(new Date(o[k]))); const old = safeStore.get('frm-lo-mastery', {}) || {}; Object.keys(old).forEach(k=>{ if (old[k] && (old[k].ok || old[k].err) && !o[k]) o[k] = key(new Date(old[k].last || 0)); }); return o; };
const conf = () => safeStore.get('frm-plan', {}) || {};
const todayKey = () => { const m = /[?&]day=(\d{4}-\d\d-\d\d)/.exec(location.search); return m ? m[1] : key(new Date()); };
const fmt = (s, o) => at(s).toLocaleDateString(state.lang === 'pt' ? 'pt-BR' : 'en-GB', o || {day:'2-digit', month:'short'});
const cap = s => s[0].toUpperCase() + s.slice(1);
const lesson = x => { const d = FRM2.deep && FRM2.deep[x.c], i = d ? d.sections.findIndex(s=>(s.los || []).includes(x.n)) : -1; return i; };
const scene = x => Object.values(FRM2.scenes || {}).find(s=>s.read === x.c && s.lo.includes(x.n));
const nq = x => Q.trainable(x.id).length;
function openLO(c, n, what){
 navigate('g/' + c);
 const x = {c, n}, go = () => { const el = what === 'scene' ? document.querySelector('#content .sc') : $('dpS' + lesson(x)) || document.querySelectorAll('#content .lo-item')[n - 1]; if (el) window.scrollTo({top:el.getBoundingClientRect().top + scrollY - 66, behavior:'instant'}); };
 go(); setTimeout(go, 260);
}
/* questões do dia: até 3 por LO novo, alternadas; depois erros e LOs já praticados, até n questões */
function questionList(p, n){
 const new_ = p.list.map(x=>x.id), out = [], m = Object.fromEntries(new_.map(l=>[l, Math.min(3, nq({id:l}))]));
 for (let r = 0; r < 3; r++) new_.forEach(l=>{ if (r < m[l] && out.length < n) out.push(l); });
 const more = E.shuffle(LOS.filter(x=>!new_.includes(x.id) && Q.state(x.id) && Q.state(x.id).n)).sort((a, b2)=>Number(Q.ev.wrong(b2.id)) - Number(Q.ev.wrong(a.id)));
 more.forEach(x=>{ if (out.length < n) out.push(x.id); }); return out;
}
/* um LO aparece uma vez para cada questão pendente que já pode voltar */
const dueList = () => LOS.filter(x=>Q.ev.due(x.id)).sort((a, b2)=>Q.state(a.id).nextAt - Q.state(b2.id).nextAt).flatMap(x=>Array(Math.max(1, Q.ev.redo(x.id).length)).fill(x.id));
const wrongList = () => E.shuffle(LOS.filter(x=>Q.ev.wrong(x.id))).map(x=>x.id);

function loRow(x, p, first){
 const o = Q.LOS[x.id].o, dn = first[x.id], sc = scene(x), sec = lesson(x), late = p.due[x.id] < p.day && p.phase !== 'before';
 return '<li class="' + (dn ? 'done' : '') + '"><div class="td-lo"><code>' + x.c + ' · LO' + x.n + '</code>' + Q.lvPill(Q.level(x.id), x.id) + (late && !dn ? '<span class="td-late">' + esc(tr('previsto para ','planned for ') + fmt(p.due[x.id])) + '</span>' : '') + '</div><p lang="en">' + esc(o.t) + '</p><div class="td-b">' +
  (sc ? '<button class="outline" data-lo="' + x.c + '|' + x.n + '|scene">▶ ' + esc(tr('Cena animada','Animated scene')) + '</button>' : '') + '<button class="outline" data-lo="' + x.c + '|' + x.n + '|text">' + esc(sec >= 0 ? tr('Lição, parte ','Lesson, part ') + (sec + 1) : tr('Nota e resumo','Note and summary')) + '</button><button class="outline" data-q="' + x.id + '">' + nq(x) + ' ' + esc(tr(nq(x) === 1 ? 'questão' : 'questões', nq(x) === 1 ? 'question' : 'questions')) + '</button></div></li>';
}
const card = (min, h, body, foot) => '<section class="paper td-card"><header><b>' + min + ' min</b><h3>' + esc(h) + '</h3></header>' + body + (foot ? '<div class="td-foot">' + foot + '</div>' : '') + '</section>';
const btn = (a, l, main, off) => '<button class="' + (main ? 'primary' : 'outline') + '" data-t="' + a + '"' + (off ? ' disabled' : '') + '>' + esc(l) + '</button>';

/* ajustes guardados em frm-plan. A carga de revisão é medida uma vez por dia, para a lista não mudar enquanto se estuda */
function opts(t, first){
 const f = conf(); if (!f.load || f.load.d !== t){ f.load = {d:t, n:dueList().length}; if (Object.keys(first).length) safeStore.set('frm-plan', f); }
 return {exam:f.exam, off:f.off || [], wk:f.wk, sa:f.sa, heavy:f.load.n > 24};
}
let wkOff = 0, setOpen = false;
/* do início à prova: previsto, feito e caminho recalculado */
function burn(p, first, z){
 const W = 1060, H = 250, l = 44, r2 = W - 16, t = 26, b2 = H - 34, a = CFG.start, end = p.exam, X = d => l + diff(a, d) / diff(a, end) * (r2 - l), Y = n => b2 - n / p.total * (b2 - t), tl = (x, y, tx, c, an) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + (c || '') + '" text-anchor="' + (an || 'start') + '">' + esc(tx) + '</text>';
 const cum = f => { const m = {}; LOS.forEach(x=>{ const d = f(x); if (d) m[d < a ? a : d] = (m[d < a ? a : d] || 0) + 1; }); let c = 0; return Object.keys(m).sort().map(d=>[d, c += m[d]]); }, step = (q, n0, d0) => 'M' + X(d0).toFixed(1) + ' ' + Y(n0).toFixed(1) + q.map(([d, n])=>'L' + X(d).toFixed(1) + ' ' + Y(n).toFixed(1)).join('');
 const base = cum(x=>p.due[x.id]), done = cum(x=>first[x.id]), re = cum(x=>z.date[x.id]).map(([d, n])=>[d, n + p.done]), now = p.day < a ? a : p.day > end ? end : p.day, tk = [0, 100, 200, 300, 400, p.total];
 let g = CFG.phases.map(([k, s, e], i)=>'<rect x="' + X(s).toFixed(1) + '" y="' + t + '" width="' + (X(add(e, 1)) - X(s)).toFixed(1) + '" height="' + (b2 - t) + '" fill="' + (i % 2 ? '#fbfaf6' : '#f1f5f5') + '"/>' + tl((X(s) + X(e)) / 2, t - 9, k, 'bk', 'middle')).join('') + tl((X(add(LAST, 1)) + X(end)) / 2, t - 9, tr('revisão final','final review'), 'bk', 'middle');
 g += tk.map(n=>'<line x1="' + l + '" x2="' + r2 + '" y1="' + Y(n).toFixed(1) + '" y2="' + Y(n).toFixed(1) + '" class="gd"/>' + tl(l - 6, Y(n) + 4, String(n), '', 'end')).join('');
 for (let m = 1; m <= 8; m++){ const d = '2027-0' + m + '-01'; if (d >= a && d < end) g += tl(X(d), b2 + 17, fmt(d, {month:'short'}).replace('.', ''), '', 'middle'); }
 g += '<path d="' + step(base, 0, a) + '" class="b"/>' + (re.length ? '<path d="' + step(re, p.done, now) + '" class="r"/>' : '') + (done.length ? '<path d="' + step(done, 0, a) + 'L' + X(now).toFixed(1) + ' ' + Y(p.done).toFixed(1) + '" class="d"/>' : '');
 g += [...p.o.mocks].map(d=>'<path d="M' + X(d).toFixed(1) + ' ' + (b2 - 11) + 'l5 5l-5 5l-5 -5z" class="mk"><title>' + esc(tr('Simulado de 4 h, ','4-hour mock, ') + fmt(d)) + '</title></path>').join('') + tl(X('2027-07-10') - 10, b2 - 14, tr('simulados','mocks'), 'mkt', 'end') + '<circle cx="' + X(now).toFixed(1) + '" cy="' + Y(p.done).toFixed(1) + '" r="5" class="nw"/>' + tl(X(now) + 9, Math.min(b2 - 6, Y(p.done) + 16), tr('hoje: ','today: ') + p.done, 'nwt', X(now) > W - 160 ? 'end' : 'start');
 return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(tr('Objetivos praticados ao longo do plano. Feitos: ' + p.done + ' de ' + p.total + '. Previstos até ontem: ' + p.planned + '. Fim da primeira passada recalculado: ' + (z.end ? fmt(z.end) : 'não cabe antes da prova') + '.', 'Objectives practised along the plan. Done: ' + p.done + ' of ' + p.total + '. Planned by yesterday: ' + p.planned + '. Recalculated end of first pass: ' + (z.end ? fmt(z.end) : 'does not fit before the exam') + '.')) + '">' + g + '</svg>';
}
function save(text, name, type){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

function render(){
 const t = todayKey(), first = firstDays(), op = opts(t, first), cf = conf(), p = make(LOS, first, t, op), D = p.day, due = dueList(), z = p.phase === 'after' || p.phase === 'exam' ? {date:{}, end:null, left:0} : replan(LOS, first, D, op), wr = LOS.filter(x=>Q.ev.wrong(x.id)).length;
 $('crumb').textContent = 'FRM / ' + tr('HOJE','TODAY');
 const long = cap(fmt(D, {weekday:'long', day:'numeric', month:'long'})), en = (cf.en || {})[t] || {};
 const sub = p.mock ? tr('Dia de simulado: 4 horas seguidas, sem consulta, no horário da prova se der.','Mock exam day: 4 hours straight, no notes, at exam time if you can.') : p.off ? tr('Folga marcada por você. O plano já conta com ela.','A day off you marked. The plan already accounts for it.') : {before:tr('O plano começa em ' + fmt(p.day, {day:'numeric', month:'long'}) + '. Esta é a prévia do primeiro dia; você já pode usar.', 'The plan starts on ' + fmt(p.day, {day:'numeric', month:'long'}) + '. This is a preview of day one; you can already use it.'), first:p.wd === 0 ? tr('Domingo livre. O descanso faz parte do plano.','Sunday off. Rest is part of the plan.') : p.wd === 6 ? tr('Sábado sem matéria nova: revisar, misturar e corrigir.','No new material on Saturday: review, mix and fix.') : tr('Estude os objetivos do dia, responda as questões deles e feche com a revisão.','Study today’s objectives, answer their questions and close with the review.'), final:p.free ? tr('Domingo livre. Descansar também prepara para a prova.','Sunday off. Rest also prepares you for the exam.') : tr('Revisão final: simulados completos e correção dos erros.','Final review: full mock exams and error fixing.'), exam:tr('Hoje é a prova. Boa prova.','Exam day. Good luck.'), after:tr('A data da prova já passou. Ajuste a data abaixo se ela mudou.','The exam date has passed. Change it below if it moved.')}[p.phase];
 let h = '<div class="chapter-head"><div><div class="tag">' + esc(p.phase === 'before' ? tr('Prévia do primeiro dia','Preview of day one') : tr('Hoje','Today')) + (!p.free ? ' · ' + (p.minutes + (p.wd === 6 ? 0 : 45)) + ' min' : '') + '</div><h2>' + esc(long) + '</h2><p class="subtitle">' + esc(sub) + '</p></div></div>';
 const hrs = m => { const a = Math.floor(m / 60), r = m % 60; return a + 'h' + String(r).padStart(2, '0'); };
 h += '<div class="cv-cards td-kpi">' + [[Math.max(0, p.toExam), tr('dias até a prova','days to the exam'), fmt(p.exam, {day:'2-digit', month:'short', year:'numeric'})], [p.done + '<small>/' + p.total + '</small>', tr('objetivos praticados','objectives practised'), tr('previstos até ontem: ','planned by yesterday: ') + p.planned], [due.length, tr('revisões vencidas','reviews due'), tr('a corrigir: ','to fix: ') + wr], [p.debt.length ? hrs(p.debtMin) : '0h', tr('de atraso','behind'), p.debt.length + tr(' objetivos',' objectives')], [z.left ? '—' : z.end ? fmt(z.end) : '✓', tr('fim da 1ª passada','end of first pass'), z.left ? tr('não cabe antes da prova','does not fit before the exam') : p.debt.length && p.forecast ? tr('recuperando; sem acelerar, ','catching up; at plain pace, ') + fmt(p.forecast) : tr('meta ','target ') + fmt(p.end)]].map(([v, l, s])=>'<div class="cv-card"><b>' + v + '</b><span>' + esc(l) + '</span><small>' + esc(s) + '</small></div>').join('') + '</div>';
 /* aviso só quando há o que decidir */
 { const late = z.left || z.end > p.end, fix = late ? enough(LOS, first, D, op, p.end) : null, sc = Math.max(0, p.extra >= (z.end || '9') ? 1 : 0), w = [];
  if (late) w.push((z.left ? tr('No ritmo atual a primeira passada não termina antes da prova.','At this rate the first pass does not finish before the exam.') : tr('A primeira passada termina em ' + fmt(z.end) + ', depois da meta de ' + fmt(p.end) + '. ' + (sc ? 'Usa parte da primeira semana da revisão final; os quatro simulados ficam onde estão.' : 'Isso come mais de uma semana da revisão final.'), 'The first pass ends on ' + fmt(z.end) + ', after the ' + fmt(p.end) + ' target. ' + (sc ? 'It uses part of the first week of final review; the four mocks stay where they are.' : 'That takes more than one week of the final review.'))) + ' ' + (fix ? tr('Com ' + fix + ' minutos por dia útil ela volta à meta.', 'With ' + fix + ' minutes per weekday it gets back on target.') : tr('Nem 180 minutos por dia útil resolvem: vale priorizar livros ou rever a data.', 'Not even 180 minutes per weekday is enough: prioritise books or review the date.')));
  if (p.o.heavy) w.push(tr('Há muita revisão vencida (' + cf.load.n + ' no início do dia). Hoje entra metade da matéria nova.', 'Many reviews are overdue (' + cf.load.n + ' at the start of the day). Today brings half the new material.'));
  if (p.pace !== null && p.pace < .8 && p.list.length) w.push(tr('Nos últimos dias úteis você praticou ' + Math.round(p.pace * 100) + '% do ritmo do plano.', 'Over recent weekdays you practised ' + Math.round(p.pace * 100) + '% of the plan’s pace.'));
  if (w.length) h += '<div class="td-warn" role="status">' + w.map(x=>'<p>' + esc(x) + '</p>').join('') + '</div>'; }
 const B = p.blocks, rev = min => card(min, tr('Revisão','Review'), '<p>' + esc(due.length ? due.length + tr(due.length === 1 ? ' revisão vencida. Comece pela mais antiga.' : ' revisões vencidas. Comece pelas mais antigas.', due.length === 1 ? ' review due. Start with the oldest.' : ' reviews due. Start with the oldest.') : tr('Nada vencido agora. Erros voltam aqui 10 minutos depois; acertos, em 1, 3, 7, 21 e 60 dias.','Nothing due right now. Mistakes come back here after 10 minutes; correct answers after 1, 3, 7, 21 and 60 days.')) + '</p>', btn('due', tr('Revisar vencidas','Review due'), due.length > 0, !due.length) + btn('cards', tr('Cartões','Flashcards')));
 if (p.mock) h += card(240, tr('Simulado completo','Full mock exam'), '<p>' + esc(tr('100 questões em 4 horas, de uma vez só. Depois, corrija os erros nos próximos dias: eles entram na revisão sozinhos.','100 questions in 4 hours, in one sitting. Fix the mistakes over the next days: they enter your reviews on their own.')) + '</p>', btn('mock', tr('Abrir simulado','Open mock exam'), true));
 else if (!p.free && ((p.phase === 'final' && !p.list.length) || p.wd === 6)) h += '<div class="td-grid">' + rev(B[0]) + card(B[1], tr('Bloco misto','Mixed block'), '<p>' + esc(tr('Questões misturadas do que você já praticou, sem aviso do assunto. É assim que a prova vem.','Mixed questions from what you have practised, with no topic label. That is how the exam comes.')) + '</p>', btn('mix', tr('Começar bloco misto','Start mixed block'), true, !p.done) + (p.phase === 'final' ? btn('mock', tr('Simulado completo','Full mock exam')) : '')) + card(B[2], tr('Erros','Errors'), '<p>' + esc(wr ? wr + tr(wr === 1 ? ' objetivo com erro a corrigir.' : ' objetivos com erro a corrigir.', wr === 1 ? ' objective to fix.' : ' objectives to fix.') : tr('Nenhum erro pendente.','No pending errors.')) + '</p>', btn('wrong', tr('Corrigir erros','Fix errors'), wr > 0, !wr)) + '</div>';
 if (p.list.length && !p.free && p.wd !== 6){
  const ql = questionList(p, 10), dn = p.list.filter(x=>first[x.id]).length;
  h += '<div class="td-main">' + card(B[0], tr('Teoria: ' + (p.list.length === 1 ? 'o objetivo do dia' : 'os ' + p.list.length + ' objetivos do dia'), 'Theory: ' + (p.list.length === 1 ? 'today’s objective' : 'today’s ' + p.list.length + ' objectives')), '<ol class="td-los">' + p.list.map(x=>loRow(x, p, first)).join('') + '</ol>', '<span class="tiny">' + esc(tr('Um objetivo só fica praticado quando você responde uma questão dele. Hoje: ','An objective only counts as practised once you answer one of its questions. Today: ') + dn + '/' + p.list.length) + '</span>') +
   '<div class="td-side">' + card(B[1], tr('Questões','Questions'), '<p>' + esc(ql.length + tr(' questões: primeiro as dos objetivos de hoje, depois erros e revisões antigas.',' questions: today’s objectives first, then errors and older material.')) + '</p>', btn('today', tr('Responder as questões de hoje','Answer today’s questions'), true)) + rev(B[2]) + '</div></div>';
 }
 if (!p.free && p.wd !== 6){ const x = p.list[0], items = [['l', tr('Ouvir','Listen'), tr('um trecho em inglês sobre o tema do dia, sem legenda na primeira vez','a clip in English on today’s topic, no captions the first time')], ['r', tr('Ler e reter termos','Read and retain terms'), tr('o texto da lição em inglês; anote 5 termos no glossário','the lesson in English; note 5 glossary terms')], ['s', tr('Falar','Speak'), x ? tr('explique em voz alta, em inglês e sem consultar: ','explain aloud, in English, without notes: ') + x.c + ' LO' + x.n : tr('explique um conceito em voz alta, sem consultar','explain one concept aloud, without notes')]];
  h += card(45, tr('Inglês','English'), '<div class="td-en">' + items.map(([k, a, b2])=>'<label><input type="checkbox" data-en="' + k + '"' + (en[k] ? ' checked' : '') + '><span><b>15 min · ' + esc(a) + '</b>' + esc(b2) + '</span></label>').join('') + '</div>'); }
 /* semana: feito no dia em que foi praticado; o que falta, na data recalculada */
 const mon = add(D, -((p.wd + 6) % 7) + wkOff * 7), W = days(mon, add(mon, 6)), when = x => first[x.id] || z.date[x.id];
 h += '<section class="paper td-week"><header><h3>' + esc(wkOff ? tr('Semana de ','Week of ') + fmt(mon) : tr('A semana','The week')) + '</h3><span><button class="outline" data-w="-1" aria-label="' + esc(tr('Semana anterior','Previous week')) + '"' + (mon <= CFG.start ? ' disabled' : '') + '>←</button><button class="outline" data-w="0"' + (wkOff ? '' : ' disabled') + '>' + esc(tr('Hoje','Today')) + '</button><button class="outline" data-w="1" aria-label="' + esc(tr('Próxima semana','Next week')) + '"' + (add(mon, 7) > p.exam ? ' disabled' : '') + '>→</button></span></header><div>' + W.map(s=>{ const l = LOS.filter(x=>when(x) === s), ok = l.filter(x=>first[x.id]).length, g = {}, m = planned(s, p.o); l.forEach(x=>(g[x.c] = g[x.c] || []).push(x.n)); return '<div class="' + (s === D ? 'cur' : '') + '"><b>' + esc(cap(fmt(s, {weekday:'short', day:'2-digit'}))) + '</b><span>' + (m ? m + ' min' : esc(s === p.exam ? tr('prova','exam') : p.o.off.has(s) ? tr('folga','day off') : tr('livre','off'))) + '</span>' + Object.entries(g).map(([c, n])=>'<button data-go="g/' + c + '">' + c + ' · LO ' + (n.length > 1 ? n[0] + '–' + n[n.length - 1] : n[0]) + '</button>').join('') + (l.length ? '<small>' + ok + '/' + l.length + ' ' + esc(tr('praticados','practised')) + '</small>' : p.o.mocks.has(s) ? '<small>' + esc(tr('simulado de 4 h','4-hour mock')) + '</small>' : m && (wd(s) === 6 || s > LAST) ? '<small>' + esc(tr('revisão e misto','review and mix')) + '</small>' : '') + '</div>'; }).join('') + '</div></section>';
 h += '<section class="paper td-burn"><h3>' + esc(tr('Do início à prova','From start to exam')) + '</h3><p class="lg"><i class="b"></i>' + esc(tr('previsto','planned')) + '<i class="d"></i>' + esc(tr('praticado','practised')) + '<i class="r"></i>' + esc(tr('daqui em diante, recalculado','from here on, recalculated')) + '</p><div class="sv">' + burn(p, first, z) + '</div></section>';
 const sel = (id, v, xs, f) => '<select id="' + id + '">' + xs.map(x=>'<option value="' + x + '"' + (String(v) === String(x) ? ' selected' : '') + '>' + esc(f(x)) + '</option>').join('') + '</select>', mins = x => x + ' min', offs = [...p.o.off].filter(d=>d >= CFG.start).sort(), runs = []; offs.forEach(d=>{ const q = runs[runs.length - 1]; if (q && add(q[1], 1) === d) q[1] = d; else runs.push([d, d]); });
 h += '<details class="paper td-set"' + (setOpen ? ' open' : '') + '><summary>' + esc(tr('Ajustar o plano','Adjust the plan')) + '<small>' + esc(p.o.wk + tr(' min por dia útil · ',' min per weekday · ') + p.o.sa + tr(' min no sábado · prova em ',' min on Saturday · exam on ') + fmt(p.exam) + (offs.length ? ' · ' + offs.length + tr(offs.length === 1 ? ' dia de folga' : ' dias de folga', offs.length === 1 ? ' day off' : ' days off') : '')) + '</small></summary><div class="g"><label>' + esc(tr('Dia útil','Weekday')) + sel('tdWk', p.o.wk, [45, 60, 75, 90, 105, 120, 150, 180], mins) + '</label><label>' + esc(tr('Sábado','Saturday')) + sel('tdSa', p.o.sa, [60, 90, 120, 150, 180], mins) + '</label><label>' + esc(tr('Data da prova','Exam date')) + sel('tdExam', p.exam, ['2027-08-13', '2027-08-14'], d=>fmt(d, {day:'numeric', month:'long', year:'numeric'})) + '</label></div>' +
  '<div class="g"><label>' + esc(tr('Folga ou viagem, de','Days off or travel, from')) + '<input type="date" id="tdA" min="' + CFG.start + '" max="' + p.exam + '"></label><label>' + esc(tr('até (opcional)','to (optional)')) + '<input type="date" id="tdB" min="' + CFG.start + '" max="' + p.exam + '"></label><button class="outline" data-t="off">' + esc(tr('Marcar folga','Mark days off')) + '</button><span class="msg" id="tdMsg" role="status"></span></div>' + (runs.length ? '<p class="offs">' + runs.map(([a, b2])=>'<button class="outline" data-on="' + a + '|' + b2 + '" aria-label="' + esc(tr('Remover folga de ','Remove days off ') + fmt(a) + (a === b2 ? '' : ' – ' + fmt(b2))) + '">' + esc(fmt(a) + (a === b2 ? '' : ' – ' + fmt(b2))) + ' ×</button>').join('') + '</p>' : '') +
  '<div class="g"><label>' + esc(tr('Horário de estudo','Study time')) + '<input type="time" id="tdAt" value="' + esc(cf.at || '19:00') + '"></label><button class="outline" data-t="ics">' + esc(tr('Baixar agenda (.ics)','Download calendar (.ics)')) + '</button><button class="outline" data-t="export">' + esc(tr('Exportar progresso','Export progress')) + '</button><button class="outline" data-t="cards">' + esc(tr('Importar progresso','Import progress')) + '</button></div><p class="tiny">' + esc(tr('A agenda abre no Google Agenda, Outlook ou celular. O arquivo é criado aqui e nada é enviado. Se o plano mudar, baixe de novo.','The calendar opens in Google Calendar, Outlook or your phone. The file is created here and nothing is sent. If the plan changes, download it again.')) + '</p></details>';
 const c = $('content'); c.innerHTML = '<div class="td">' + h + '</div>';
 const put = o => { safeStore.set('frm-plan', Object.assign({}, conf(), o)); const y = scrollY; render(); window.scrollTo(0, y); }, dt = c.querySelector('.td-set'); dt.ontoggle = () => { setOpen = dt.open; };
 $('tdExam').onchange = e => put({exam:e.target.value}); $('tdWk').onchange = e => put({wk:+e.target.value}); $('tdSa').onchange = e => put({sa:+e.target.value}); $('tdAt').onchange = e => { if (/^\d\d:\d\d$/.test(e.target.value)) safeStore.set('frm-plan', Object.assign({}, conf(), {at:e.target.value})); };
 c.querySelectorAll('[data-en]').forEach(b2=>b2.onchange = () => { const f = conf(), a = Object.assign({}, f.en); a[t] = Object.assign({}, a[t], {[b2.dataset.en]:b2.checked ? 1 : 0}); safeStore.set('frm-plan', Object.assign({}, f, {en:a})); });
 c.querySelector('.td').onclick = e => { const a = e.target.closest('[data-lo],[data-q],[data-t],[data-w],[data-on]'); if (!a) return; const d = a.dataset;
  if (d.w !== undefined){ wkOff = d.w === '0' ? 0 : wkOff + Number(d.w); const y = scrollY; render(); window.scrollTo(0, y); return; }
  if (d.on){ const [x, y] = d.on.split('|'); put({off:(conf().off || []).filter(k=>k < x || k > y)}); return; }
  if (d.t === 'off'){ const x = $('tdA').value, y = $('tdB').value || x; if (!x || y < x || x < CFG.start || y >= p.exam){ $('tdMsg').textContent = tr('Escolha datas entre o início do plano e a véspera da prova.','Pick dates between the plan start and the day before the exam.'); return; } put({off:[...new Set([...(conf().off || []), ...days(x, y)])].sort()}); return; }
  if (d.t === 'ics'){ save(ics(LOS.map(x=>({...x, t:Q.LOS[x.id].o.t})), first, D, op, {at:conf().at || '19:00', mockAt:'09:00', en:45, mock:tr('FRM · Simulado de 4 horas','FRM · 4-hour mock exam'), sat:tr('FRM · Revisão, bloco misto e erros','FRM · Review, mixed block and errors'), rev:tr('FRM · Revisão final','FRM · Final review'), exam:tr('Prova FRM Parte I','FRM Part I exam')}), 'frm-plano-' + D + '.ics', 'text/calendar'); return; }
  if (d.lo){ const [cc, n, w] = d.lo.split('|'); openLO(cc, Number(n), w); }
  else if (d.q) Q.start([d.q, d.q, d.q].slice(0, Math.max(1, Math.min(3, Q.trainable(d.q).length))), 'study-plan');
  else if (d.t === 'today') Q.start(questionList(p, 10), 'study-plan');
  else if (d.t === 'due') Q.start(dueList().slice(0, p.wd === 6 ? 12 : 8), 'study-plan');
  else if (d.t === 'wrong') Q.start(wrongList().slice(0, 12), 'study-plan');
  else if (d.t === 'mix') Q.start(E.shuffle(LOS.filter(x=>first[x.id])).slice(0, 25).map(x=>x.id), 'study-plan');
  else if (d.t === 'cards') navigate('cartoes'); else if (d.t === 'mock') navigate('simulado-1'); else if (d.t === 'export') FRM2.exportProgress(); };
}
FRM2.today = {render, LOS, questionList, dueList, firstDays, plan:t=>{ const f = firstDays(), k = t || todayKey(); return make(LOS, f, k, opts(k, f)); }, opts};

const _nav = window.navigate;
window.navigate = function(id, push = true){
 if (id !== 'study-plan') return _nav(id, push);
 stopPlay(); stopSweep(); stopPracticeTimer(); FRM2.qbank.leave();
 state.view = 'today'; state.id = null; state.gcode = null; document.body.classList.add('reading');
 if (push && location.hash !== '#study-plan') history.pushState(null, '', '#study-plan');
 render(); renderNav(); updateFrame(); closeMenu(); window.scrollTo({top:0, behavior:'instant'});
};
const _rv = window.renderView;
window.renderView = function(){ if (state.view === 'today') return render(); return _rv(); };
/* porta de entrada: chamada na página inicial */
const _home = window.home;
window.home = function(){ const r = _home.apply(this, arguments), c = $('content'), p = FRM2.today.plan(), n = dueList().length; if (c && !$('tdHome')) c.insertAdjacentHTML('afterbegin', '<button class="td-home" id="tdHome" data-go="study-plan"><b>' + esc(tr('Hoje','Today')) + '</b><span>' + esc(p.list.length ? p.list.map(x=>x.c + ' LO' + x.n).join(', ') : tr('revisão','review')) + (n ? ' · ' + n + ' ' + esc(tr('revisões vencidas','reviews due')) : '') + '</span><i>' + esc(tr('Abrir a sessão →','Open the session →')) + '</i></button>'); return r; };
document.addEventListener('DOMContentLoaded', ()=>{ if (location.hash === '#study-plan') navigate('study-plan', false); else if (state.view === 'home') home(); });
})();
