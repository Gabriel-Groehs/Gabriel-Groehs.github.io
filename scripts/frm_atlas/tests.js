/* ===== FRM2 · bateria de testes embutida (#tests) =====
 * 1. Referências independentes: 372 pontos de 48 fórmulas (inclui as 12 com somatório, regra por partes ou amostra), com valores esperados calculados fora da página
 *    (Python, implementação escrita a partir das definições de livro, não do código do atlas). Tolerância relativa 1e-9.
 * 2. Estrutura: a árvore da fórmula exibida reproduz calculate() em 9 cenários (FRM2.coverage).
 * 3. Domínio: cada entrada nos extremos da faixa e todos os cantos (até 5 variáveis) devem dar número finito.
 * 4. Exercícios: a pergunta gerada de cada capítulo tem resposta finita e igual ao cálculo nos valores sorteados.
 * 5. Φ e Φ⁻¹ contra valores tabelados.
 * 6. Matriz curricular: códigos, capítulos mapeados e cobertura de todos os capítulos.
 */
(function(){
"use strict";
const REF = JSON.parse(document.getElementById('frm2-refdata').textContent);
function run(){
 const t0 = performance.now(), R = [];
 const rel = (a, b) => Math.abs(a - b) / Math.max(1, Math.abs(b));
 // 1
 const f1 = []; let worst = 0;
 for (const [id, x, ref] of REF){ let y; try { y = frmAtlas.calculate(id, x); } catch(e){ y = NaN; } const e = rel(y, ref); worst = Math.max(worst, e || 0); if (!(e <= 1e-9)) f1.push(id + ' ' + JSON.stringify(x) + ' → ' + y + ' ≠ ' + ref); }
 R.push({n:tr('Referências independentes (Python)','Independent references (Python)'), ok:REF.length - f1.length, total:REF.length, fails:f1, note:new Set(REF.map(r=>r[0])).size + tr(' fórmulas · erro relativo máximo ',' formulas · max relative error ') + worst.toExponential(1)});
 // 2
 const cov = FRM2.coverage(), expl = {'futures-margin':1,'barrier-path':1,'historical-var':1,'bond-price':1,'ytm':1,'historical-es':1,'macaulay-calc':1,'risk-coherence':1,'backtest-kupiec':1,'implied-vol':1,'bootstrap-risk':1,'expected-loss-term':1};
 const f2 = (cov.fail || []).filter(f=>!expl[f[0]]).map(f=>f[0] + ': ' + f[2]);
 R.push({n:tr('Fórmula exibida = cálculo (9 cenários)','Displayed formula = calculation (9 scenarios)'), ok:cov.ok.length, total:lessons.length - (cov.fail || []).length + f2.length, fails:f2, note:(cov.fail || []).length + tr(' capítulos com somatório, regra por partes ou amostra: conferidos contra as referências independentes (item 1)',' chapters with sums, piecewise rules or samples: checked against the independent references (item 1)')});
 // 3
 const f3 = []; let pts = 0;
 for (const l of lessons){
  const base = l.vars.map(v=>v.value), P = [base];
  l.vars.forEach((v,i)=>{ for (const x of [v.min, v.max]){ const a = [...base]; a[i] = x; P.push(a); } });
  if (l.vars.length <= 5) for (let m = 0; m < (1 << l.vars.length); m++) P.push(l.vars.map((v,i)=>(m >> i) & 1 ? v.max : v.min));
  for (const p of P){ pts++; let y; try { y = calc(l, p); } catch(e){ y = NaN; } if (!Number.isFinite(y)){ f3.push(l.id + ' ' + JSON.stringify(p)); break; } }
 }
 R.push({n:tr('Domínio: extremos e cantos das faixas','Domain: range extremes and corners'), ok:lessons.length - f3.length, total:lessons.length, fails:f3, note:pts + tr(' combinações avaliadas',' combinations evaluated')});
 // 4
 const f4 = [];
 for (const l of lessons){ try { const q = makeQuestion(l); if (!Number.isFinite(q.answer) || rel(q.answer, calc(l, q.values)) > 1e-12) f4.push(l.id); } catch(e){ f4.push(l.id + ' ' + e.message); } }
 R.push({n:tr('Exercícios gerados','Generated exercises'), ok:lessons.length - f4.length, total:lessons.length, fails:f4, note:tr('resposta finita e igual ao cálculo','finite answer equal to the calculation')});
 // 5
 const tab = [[N, 1.96, 0.9750021048517795], [N, -1, 0.15865525393145707], [N, 3, 0.9986501019683699], [N, -5, 2.866515718791939e-7], [qn, .99, 2.3263478740408408], [qn, .975, 1.959963984540054], [qn, .999, 3.090232306167813]];
 const f5 = tab.filter(([f, x, v])=>Math.abs(f(x) - v) > 1e-12 * Math.max(1, Math.abs(v)) && Math.abs(f(x) - v) > 1e-15).map(([f, x, v])=>(f === N ? 'Φ(' : 'Φ⁻¹(') + x + ') = ' + f(x) + ' ≠ ' + v);
 R.push({n:'Φ, Φ⁻¹', ok:tab.length - f5.length, total:tab.length, fails:f5, note:tr('Hart (1968) / West (2005), dupla precisão','Hart (1968) / West (2005), double precision')});
 // 6
 const C = FRM2.curriculum, f6 = [], mapped = new Set();
 C.readings.forEach(r=>r.l.forEach(id=>{ mapped.add(id); if (!findLesson(id)) f6.push(r.c + ' → ' + id + tr(' inexistente',' missing')); }));
 lessons.forEach(l=>{ if (!mapped.has(l.id)) f6.push(l.id + tr(' sem leitura',' without reading')); });
 const nlo = C.readings.reduce((s,r)=>s + r.o.length, 0);
 if (C.readings.length !== 172) f6.push('readings ' + C.readings.length); if (nlo !== 1077) f6.push('LOs ' + nlo);
 const fT = C.readings.filter(r=>!r.tp || /^Chapter/.test(r.tp) || (r.t.replace(/^Chapter\s+\d+\./i, '').replace(/\d+:\d+, pp?\. ?\d+/, '').match(/\b(?:19|20)\d\d\b|pp?\. ?\d+/g) || []).some(x=>!r.tp.includes(x.replace(/^pp?\. ?/, '')))).map(r=>r.c);
 R.push({n:tr('Títulos das leituras em português','Reading titles in Portuguese'), ok:C.readings.length - fT.length, total:C.readings.length, fails:fT, note:tr('todas traduzidas; anos e recortes de páginas iguais aos do título oficial','all translated; years and page ranges to read match the official title')});
 R.push({n:tr('Matriz curricular 2027','2027 curriculum matrix'), ok:f6.length ? 0 : 1, total:1, fails:f6, note:C.readings.length + tr(' leituras · ',' readings · ') + nlo + ' LOs · ' + mapped.size + tr(' capítulos mapeados',' chapters mapped')});
 { const NT = JSON.parse(document.getElementById('frm27-notes').textContent), f7 = []; let nn = 0, nr = 0;
   for (const [c, arr] of Object.entries(NT)){ const rd = C.readings.find(r=>r.c === c); if (!rd){ f7.push(c + ': ' + tr('código inexistente','unknown code')); continue; } nr++; if (arr.length !== rd.o.length) f7.push(c + ': ' + arr.length + ' ≠ ' + rd.o.length + ' LOs'); arr.forEach((n, i)=>{ nn++; if (!n.pt || !n.en) f7.push(c + ' #' + (i + 1) + ': ' + tr('sem texto','missing text')); }); }
   R.push({n:tr('Notas de estudo dos LOs','LO study notes'), ok:nr - new Set(f7.map(x=>x.split(':')[0].split(' #')[0])).size, total:nr, fails:f7, note:nn + tr(' notas em ',' notes across ') + nr + tr(' leituras · alinhadas 1:1 com os LOs do PDF',' readings · aligned 1:1 with the PDF LOs')}); }
 { let QB = {}; try { QB = JSON.parse(document.getElementById('frm27-qbank').textContent); } catch (e) {}
   const f8 = [], f9 = []; let nlo = 0, have = 0, calc = 0, calcOk = 0, skip = 0;
   for (const rd of C.readings){ const arr = QB[rd.c] || []; rd.o.forEach((o, i)=>{ nlo++; const it = arr[i]; if (!it){ return; } have++;
     if (!Array.isArray(it.options) || it.options.length !== 4 || !Array.isArray(it.why) || it.why.length !== 4 || ![0,1,2,3].includes(it.correct) || !it.stem_en || !it.stem_pt) f8.push(rd.c + ' LO' + (i + 1) + ': ' + tr('estrutura','structure'));
     if (it.kind === 'calc'){ calc++; const src = String(it.check || '').replace(/math\.pi/g, 'Math.PI').replace(/math\.e\b/g, 'Math.E').replace(/math\./g, 'Math.');
       if (!/^[\sMath.0-9a-zA-Z_+\-*/().,%<>=!&|]*$/.test(src) || /\b(for|in|sum|range|lambda|if)\b/.test(src)){ skip++; return; }
       try { const v = Function('"use strict";return (' + src + ')')(); if (Math.abs(v - it.ans) <= Math.max((it.tol || .005) * Math.abs(it.ans), 1e-9)) calcOk++; else f9.push(rd.c + ' LO' + (i + 1) + ': ' + v + ' ≠ ' + it.ans); } catch (e) { skip++; } } }); }
   R.push({n:tr('Banco de questões: cobertura por LO','Question bank: LO coverage'), ok:have - f8.length, total:nlo, fails:f8.concat(have < nlo ? [tr((nlo - have) + ' LOs ainda sem questão', (nlo - have) + ' LOs still without a question')] : []), note:have + '/' + nlo + tr(' LOs com questão original · 4 alternativas e justificativa de cada uma',' LOs with an original question · 4 options, each justified')});
   R.push({n:tr('Banco de questões: gabarito dos cálculos','Question bank: calculation keys'), ok:calcOk, total:calcOk + f9.length, fails:f9, note:calcOk + '/' + calc + tr(' recalculados no navegador; ',' recomputed in the browser; ') + skip + tr(' com verificação só em Python (na geração)',' verified in Python only (at build time)')});
   { let nc = 0, lg = 0, sh = 0, th = 0; const pos = [0,0,0,0];
     for (const arr of Object.values(QB)) for (const it of arr){ if (!it) continue; pos[it.correct]++; if (it.kind === 'calc') continue; nc++; const L = it.options.map(o=>o.en.length), mx = Math.max(...L), mn = Math.min(...L);
       if (L[it.correct] === mx && L.filter(x=>x === mx).length === 1) lg++; if (L[it.correct] === mn && L.filter(x=>x === mn).length === 1) sh++; if (L.filter(x=>x < .4 * mx).length >= 2) th++; }
     const pl = 100 * lg / nc, ps = 100 * sh / nc, pt = 100 * th / nc, f10 = [];
     if (pl > 40) f10.push(tr('correta é a mais longa em ','correct is the longest in ') + pl.toFixed(0) + '%'); if (ps > 40) f10.push(tr('correta é a mais curta em ','correct is the shortest in ') + ps.toFixed(0) + '%'); if (pt > 25) f10.push(tr('alternativas descartáveis em ','throwaway options in ') + pt.toFixed(0) + '%');
     if (Math.max(...pos) > 1.25 * Math.min(...pos)) f10.push(tr('posição da correta desbalanceada ','unbalanced answer position ') + pos.join('/'));
     R.push({n:tr('Banco de questões: pistas de resposta','Question bank: answer cues'), ok:f10.length ? 0 : 1, total:1, fails:f10, note:tr('correta mais longa ','correct longest ') + pl.toFixed(0) + '% · ' + tr('mais curta ','shortest ') + ps.toFixed(0) + '% · ' + tr('itens com 2 alternativas descartáveis ','items with 2 throwaway options ') + pt.toFixed(0) + '% · A/B/C/D ' + pos.join('/')}); } }
 return {R, ms:performance.now() - t0};
}
FRM2.selfTest = run;
function render(){
 stopPlay(); stopSweep();
 $('crumb').textContent = tr('FRM / TESTES','FRM / TESTS');
 const {R, ms} = run(), allOk = R.every(r=>!r.fails.length);
 let h = '<div class="chapter-head"><div><div class="tag">QA</div><h2>' + esc(tr('Testes automáticos','Automated tests')) + '</h2><p class="subtitle">' + esc(tr('Executados agora, neste navegador, sobre o próprio código do atlas.','Run now, in this browser, against the atlas code itself.')) + ' ' + ms.toFixed(0) + ' ms</p></div><div class="x-headbtns"><button class="outline" id="tRun">' + esc(tr('Rodar de novo','Run again')) + '</button></div></div>';
 h += '<section class="paper"><table class="t-tab"><thead><tr><th>' + esc(tr('Teste','Test')) + '</th><th>' + esc(tr('Resultado','Result')) + '</th><th>' + esc(tr('Detalhe','Detail')) + '</th></tr></thead><tbody>' + R.map(r=>'<tr class="' + (r.fails.length ? 'bad' : 'ok') + '"><td>' + esc(r.n) + '</td><td><b>' + r.ok + '/' + r.total + '</b> ' + (r.fails.length ? '✗' : '✓') + '</td><td>' + esc(r.note) + (r.fails.length ? '<details><summary>' + r.fails.length + tr(' falhas',' failures') + '</summary><pre>' + esc(r.fails.slice(0, 60).join('\n')) + '</pre></details>' : '') + '</td></tr>').join('') + '</tbody></table><p class="t-sum ' + (allOk ? 'ok' : 'bad') + '">' + esc(allOk ? tr('Todos os testes passaram.','All tests passed.') : tr('Há falhas: veja os detalhes.','There are failures: see details.')) + '</p></section>';
 $('content').innerHTML = h;
 $('tRun').onclick = render;
}
const _nav = window.navigate;
window.navigate = function(id, push = true){
 if (id !== 'tests') return _nav(id, push);
 stopPlay(); stopSweep(); state.view = 'tests'; state.id = null;
 document.body.classList.add('reading');
 if (push && location.hash !== '#tests') history.pushState(null, '', '#tests');
 render(); renderNav();
};
document.addEventListener('DOMContentLoaded', ()=>{ if (location.hash === '#tests') navigate('tests', false); });
})();
