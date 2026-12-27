/* ===== FRM2 · Evidência de aprendizagem (esquema 2) =====
 * Lógica pura, sem DOM: o relógio, o armazenamento e o banco são injetados, para poder testar com relógio simulado.
 *
 * Armazenamento
 *  frm-evidence     {v:2, ev:[{a,q,t,o,s,k?,b?}]}  histórico de tentativas, só cresce
 *                   a = id da tentativa (idempotência) · q = id da questão · t = instante (ms) · o = 1 certo, 0 errado
 *                   x = 1 se a questão já tinha sido exibida antes sem resposta (não vale como inédita)
 *                   s = origem (train | lo | mock) · k = alternativa marcada · b = 1 se ficou em branco no simulado
 *  frm-lo-mastery   esquema 1 (agregado por LO). É lido, nunca alterado: a versão anterior do atlas continua abrindo.
 *  frm-q-exposed    {id:t}  questões já exibidas em simulado (controle de exposição)
 *
 * O estado de cada LO não é gravado: é recalculado a partir do esquema 1 + tentativas.
 *
 * Regras
 *  1. Erro: volta à revisão em 10 minutos e zera o estágio. Em branco no simulado: vai para a revisão na hora, sem contar como erro de conhecimento.
 *     Acertar outra questão do LO antes desses 10 minutos conta o acerto, mas não cancela a revisão; na revisão volta a questão errada.
 *     Cada questão errada ou em branco fica pendente por si (s.bad: id → quando volta), qualquer que seja o estágio do LO: corrigir uma não apaga a outra.
 *  2. Acerto só avança o estágio (1, 3, 7, 21, 60 dias) quando a revisão já venceu.
 *  3. Repetir a mesma questão antes do vencimento não dá crédito. Errar de novo uma questão já consolidada conta.
 *  4. Dominado: ≥3 acertos com crédito, em ≥2 questões distintas; ≥2 revisões espaçadas em dias diferentes;
 *     ≥1 delas numa questão nunca vista; ≥75% de acerto; última resposta correta; e um acerto de cálculo se o LO manda calcular.
 */
(function(){
'use strict';
const DAY = 864e5, RETRY = 6e5, MINGAP = 432e5, IV = [1, 3, 7, 21, 60], KEY = 'frm-evidence', OLD = 'frm-lo-mastery', EXP = 'frm-q-exposed';
const loOf = q => String(q).replace(/-Q\d+$/, '');
const p2 = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
/* vence no início do dia civil local, com no mínimo 12 h de intervalo */
function plusDays(t, n){ const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return Math.max(d.getTime(), t + MINGAP); }
const num = x => Number.isFinite(x) && x >= 0 ? x : 0;
const validEv = e => !!e && typeof e.a === 'string' && typeof e.q === 'string' && Number.isFinite(e.t) && (e.o === 0 || e.o === 1);

function blank0(){ return {n:0, ok:0, err:0, blank:0, early:0, stage:0, next:0, last:0, lastOk:false, qs:new Set(), days:[], reviews:0, fresh:false, calc:false, seen:{}, bad:{}, credit:0}; }
/* estado inicial a partir do esquema 1: acertos repetidos no mesmo dia não viram crédito */
function fromV1(lo, r, kindOf){
 const s = blank0(); if (!r || typeof r !== 'object') return s;
 const ok = num(r.ok), err = num(r.err), rev = num(r.rev); if (!ok && !err) return s;
 s.ok = ok ? Math.min(ok, 1 + rev) : 0; s.err = err; s.n = ok + err; s.early = ok - s.ok; s.last = num(r.last); s.reviews = Math.min(rev, Math.max(0, s.ok - 1));
 s.lastOk = num(r.streak) > 0; s.stage = s.lastOk ? Math.min(num(r.streak), s.ok) : 0; s.next = Math.min(num(r.next) || s.last + RETRY, s.last + 60 * DAY); s.seen[lo] = s.last;
 if (ok){ s.qs.add(lo); s.credit = s.last; s.days.push(dayKey(s.last)); if (kindOf(lo) === 'calc') s.calc = true; }
 return s;
}
function step(s, e, kindOf){
 const seenAt = s.seen[e.q], fix = s.bad[e.q] !== undefined && e.t >= s.bad[e.q], early = seenAt !== undefined && e.t < s.next && !fix;
 s.n++; s.last = Math.max(s.last, e.t);
 if (e.b){ s.bad[e.q] = e.t; s.blank++; s.stage = 0; s.next = e.t; s.lastOk = false; if (seenAt === undefined) s.seen[e.q] = e.t; return 'blank'; }
 if (e.o){
  if (early){ s.early++; return 'early'; }
  const d = dayKey(e.t), hold = s.stage === 0 && e.t < s.next; delete s.bad[e.q];
  s.ok++; s.qs.add(e.q); s.lastOk = true; if (kindOf(e.q) === 'calc') s.calc = true;
  if (s.credit && !s.days.includes(d) && e.t - s.credit >= MINGAP){ s.reviews++; if (seenAt === undefined && !e.x) s.fresh = true; }
  if (!s.days.includes(d)) s.days.push(d);
  if (!hold && (s.stage === 0 || e.t >= s.next)){ s.stage++; s.next = plusDays(e.t, IV[Math.min(s.stage - 1, IV.length - 1)]); }
  s.credit = e.t; s.seen[e.q] = e.t; return 'credit';
 }
 if (early && s.stage === 0){ s.early++; return 'early'; }
 s.bad[e.q] = e.t + RETRY; s.err++; s.stage = 0; s.next = e.t + RETRY; s.lastOk = false; s.seen[e.q] = e.t; return 'error';
}

/* store: {get(k, fallback), set(k, v)} · bank: {kindOf(q), needsCalc(lo), studied(lo), count(lo)} */
function make(store, bank, now){
 let cache = null, sig = null;
 const kindOf = q => bank.kindOf(q);
 function load(){ const d = store.get(KEY, null); return d && d.v === 2 && Array.isArray(d.ev) ? d : {v:2, ev:[]}; }
 function build(){
  const d = load(), old = store.get(OLD, {}) || {}, S = {}, ids = new Set();
  for (const lo of Object.keys(old)) S[lo] = fromV1(lo, old[lo], kindOf);
  const ev = d.ev.filter(validEv).map((e, i)=>[e, i]).sort((x, y)=>x[0].t - y[0].t || x[1] - y[1]);
  for (const [e] of ev){ if (ids.has(e.a)) continue; ids.add(e.a); const lo = loOf(e.q); step(S[lo] || (S[lo] = blank0()), e, kindOf); }
  /* nextAt: a revisão mais próxima, seja do LO ou de uma questão pendente */
  for (const s of Object.values(S)) s.nextAt = Math.min(s.next, ...Object.values(s.bad));
  return {S, ids};
 }
 function all(){ if (!cache) cache = build(); return cache.S; }
 const state = lo => all()[lo] || null;
 function missing(lo){
  const s = state(lo) || blank0(), m = [], tot = s.ok + s.err;
  if (s.ok < 3) m.push('ok'); if (s.qs.size < 2) m.push('distinct'); if (s.reviews < 2) m.push('reviews'); if (!s.fresh) m.push('fresh');
  if (!tot || s.ok / tot < .75) m.push('acc'); if (!s.lastOk || Object.keys(s.bad).length) m.push('last'); if (bank.needsCalc(lo) && !s.calc) m.push('calc');
  return m;
 }
 function level(lo){ const s = state(lo); if (s && s.ok && !missing(lo).length) return 3; if (s && s.ok) return 2; return bank.studied(lo) ? 1 : 0; }
 const due = (lo, t) => { const s = state(lo); return !!s && s.n > 0 && s.nextAt <= (t === undefined ? now() : t); };
 const wrong = lo => { const s = state(lo); return !!s && s.n > 0 && (s.stage === 0 && s.err + s.blank > 0 || Object.keys(s.bad).length > 0); };
 /* questões pendentes do LO que já podem voltar, da mais antiga para a mais nova */
 const redo = (lo, t) => { const s = state(lo), n = t === undefined ? now() : t; return s ? Object.keys(s.bad).filter(q=>s.bad[q] <= n).sort((a, b)=>s.bad[a] - s.bad[b]) : []; };
 /* a mesma tentativa (a) nunca é gravada duas vezes; o histórico é relido antes de gravar, para não perder o que outra aba gravou */
 function recordMany(list){
  const d = load(), ids = new Set(d.ev.map(x=>x.a)); let added = 0; cache = null;
  for (const e of list){ if (ids.has(e.a)) continue; ids.add(e.a); added++;
   const r = {a:String(e.a), q:e.q, t:e.t === undefined ? now() : e.t, o:e.ok ? 1 : 0, s:e.src || 'train'}; if (e.k !== undefined && e.k !== null) r.k = e.k; if (e.blank) r.b = 1; if (e.x) r.x = 1; d.ev.push(r); }
  const saved = added ? store.set(KEY, d) !== false : true; cache = null;
  return {added, saved};
 }
 function record(e){
  const lo = loOf(e.q), b0 = state(lo), n0 = b0 ? b0.n : 0, c0 = b0 ? b0.early : 0, r = recordMany([e]), s = state(lo);
  return {dup:!r.added, saved:r.saved, state:s, effect:!r.added ? 'dup' : e.blank ? 'blank' : s && s.n > n0 && s.early > c0 ? 'early' : e.ok ? 'credit' : 'error'};
 }
 /* questão do LO a mostrar: na revisão de um erro, a própria errada; senão, nunca vista primeiro, depois a vista há mais tempo */
 function pick(lo, ids){ const s = state(lo), bad = redo(lo).filter(q=>ids.includes(q)); if (bad.length) return bad[0]; const seen = s ? s.seen : {}, ex = store.get(EXP, {}) || {}, key = q => seen[q] !== undefined ? seen[q] : ex[q] !== undefined ? 0 : -1; return ids.slice().sort((a, b)=>key(a) - key(b))[0]; }
 const exposed = q => { const s = state(loOf(q)); return !!(s && s.seen[q] !== undefined) || (store.get(EXP, {}) || {})[q] !== undefined; };
 function expose(ids, t){ const x = store.get(EXP, {}) || {}; let ch = 0; for (const q of ids) if (x[q] === undefined){ x[q] = t === undefined ? now() : t; ch++; } if (ch) store.set(EXP, x); }
 return {state, level, missing, due, wrong, redo, record, recordMany, pick, exposed, expose, all, refresh:()=>{ cache = null; }, count:()=>load().ev.length};
}

/* ---------- sorteio ---------- */
function shuffle(a, rng){ a = a.slice(); rng = rng || Math.random; for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* cotas inteiras pelo maior resto */
function quotas(n, w){ const k = Object.keys(w), tot = k.reduce((s, x)=>s + w[x], 0), raw = k.map(x=>n * w[x] / tot), q = raw.map(Math.floor); let left = n - q.reduce((a, b)=>a + b, 0); raw.map((r, i)=>[r - q[i], i]).sort((a, b)=>b[0] - a[0] || a[1] - b[1]).forEach(([, i])=>{ if (left > 0){ q[i]++; left--; } }); return Object.fromEntries(k.map((x, i)=>[x, q[i]])); }
/* assinatura de enunciado: iguais a menos dos números = mesma família */
const family = s => String(s).toLowerCase().normalize('NFKD').replace(/[\d.,%$€£]+/g, '#').replace(/[^a-z#]+/g, ' ').replace(/(# ?)+/g, '# ').trim();
/* monta uma prova: cota por livro, leituras em rodízio, no máximo uma questão por LO e por família,
 * inéditas primeiro e mistura de dificuldade 20/55/25. items: [{id, lo, c, book, d, fam}] */
function assemble(items, cfg, opt){
 const rng = opt.rng || Math.random, seen = opt.exposed || (()=>false), Q = quotas(cfg.n, cfg.w), ids = [], LO = new Set(), FAM = new Set(), short = {};
 for (const bk of Object.keys(Q)){
  const need = quotas(Q[bk], {1:20, 2:55, 3:25}), by = {};
  for (const it of shuffle(items.filter(x=>x.book === bk), rng)) (by[it.c] = by[it.c] || []).push(it);
  let left = Q[bk];
  /* primeira passada só com inéditas; a segunda completa com as já vistas, se faltar */
  for (const pass of [0, 1]){ let rs = shuffle(Object.keys(by), rng);
  while (left > 0 && rs.length){
   const nextRs = [];
   for (const c of rs){
    if (left <= 0) break;
    const cand = by[c].filter(x=>!LO.has(x.lo) && !FAM.has(x.fam) && (pass || !seen(x.id))); if (!cand.length) continue;
    const sc = x => need[x.d] > 0 ? 1 : 0; let best = cand[0]; for (const x of cand) if (sc(x) > sc(best)) best = x;
    ids.push(best.id); LO.add(best.lo); FAM.add(best.fam); need[best.d]--; left--; nextRs.push(c);
   }
   rs = shuffle(nextRs, rng);
  } }
  if (left > 0) short[bk] = left;
 }
 return {ids:shuffle(ids, rng), short, seen:ids.filter(seen).length};
}

/* ---------- armazenamento: falha nunca é silenciosa ---------- */
const mem = {};
function banner(msg){
 if (typeof document === 'undefined' || !document.body) return;
 let el = document.getElementById('evWarn');
 if (!el){ el = document.createElement('div'); el.id = 'evWarn'; el.setAttribute('role', 'alert'); el.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;background:#fff4e0;color:#4a2f00;border:1px solid #a86f12;border-radius:10px;padding:12px 16px;font:14px/1.45 system-ui,sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap'; document.body.appendChild(el); }
 el.innerHTML = '<span style="flex:1 1 260px"></span><button class="outline" data-x="exp"></button><button class="outline" data-x="ok"></button>';
 el.firstChild.textContent = msg; const [a, b2] = el.querySelectorAll('button');
 a.textContent = tr('Exportar progresso', 'Export progress'); b2.textContent = tr('Fechar', 'Close');
 a.onclick = () => { if (FRM2.exportProgress) FRM2.exportProgress(); }; b2.onclick = () => el.remove();
}
/* Várias abas: cada gravação parte do que está salvo agora e aplica só o que esta aba mudou (base = última versão que ela conheceu). */
const SHARED = {'frm-completed':'set', 'frm-favorites':'set', 'frm-garp-done':'set', 'frm-notes':'map', 'frm-missed-chapters':'map', 'frm-cards':'map', 'frm-mastery':'map', 'frm-plan':'map'};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), clone = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
function merge3(kind, base, mine, theirs){
 if (kind === 'set'){ const B = new Set(Array.isArray(base) ? base : []), M = new Set(mine), out = new Set(Array.isArray(theirs) ? theirs : []); M.forEach(x=>{ if (!B.has(x)) out.add(x); }); B.forEach(x=>{ if (!M.has(x)) out.delete(x); }); return [...out]; }
 const o = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, B = o(base), M = o(mine), out = Object.assign({}, o(theirs));
 new Set([...Object.keys(B), ...Object.keys(M)]).forEach(k=>{ if (same(B[k], M[k])) return; if (M[k] === undefined) delete out[k]; else out[k] = M[k]; });
 return out;
}
const base = {};
if (typeof state !== 'undefined' && state.completed){ base['frm-completed'] = [...state.completed]; base['frm-favorites'] = [...state.favorites]; base['frm-notes'] = clone(state.notes); }
/* o que a página mantém em memória acompanha o que foi salvo, por esta aba ou por outra */
function toState(k, v){
 if (typeof state === 'undefined') return;
 if (k === 'frm-completed' || k === 'frm-favorites'){ const s = state[k === 'frm-completed' ? 'completed' : 'favorites']; s.clear(); (Array.isArray(v) ? v : []).forEach(x=>s.add(x)); }
 else if (k === 'frm-notes'){ Object.keys(state.notes).forEach(x=>delete state.notes[x]); Object.assign(state.notes, v); }
}
if (typeof window !== 'undefined') window.addEventListener('storage', e=>{
 if (!['frm-completed', 'frm-favorites', 'frm-notes'].includes(e.key)) return;
 let v = null; try { v = JSON.parse(e.newValue); } catch (x) {} v = v || (e.key === 'frm-notes' ? {} : []);
 base[e.key] = clone(v); toState(e.key, v); try { updateProgress(); renderNav(); } catch (x) {}
});
const _get = safeStore.get;
safeStore.get = function(k, fb){ const v = read(k, fb); if (SHARED[k] && !(k === 'frm-completed' || k === 'frm-favorites' || k === 'frm-notes')) base[k] = clone(v); return v; };
function read(k, fb){
 if (Object.prototype.hasOwnProperty.call(mem, k)) return mem[k];
 if (k === KEY){ let raw = null; try { raw = localStorage.getItem(k); } catch (e) { return fb; }
  if (raw !== null){ let d = null; try { d = JSON.parse(raw); } catch (e) {}
   if (!d || d.v !== 2 || !Array.isArray(d.ev)){ /* dado ilegível ou de esquema futuro: guarda uma cópia antes de seguir */
    const bk = KEY + '-corrupt-' + Date.now(); let kept = true; try { localStorage.setItem(bk, JSON.stringify(raw)); localStorage.removeItem(k); } catch (e) { kept = false; mem[k] = {v:2, ev:[]}; }
    banner(kept ? tr('O histórico de respostas estava ilegível. Uma cópia foi guardada em “', 'The answer history was unreadable. A copy was kept in “') + bk + tr('” e um histórico novo foi iniciado.', '” and a new history was started.') : tr('O histórico de respostas está ilegível e não foi possível copiá-lo. Nada será sobrescrito nesta sessão.', 'The answer history is unreadable and could not be copied. Nothing will be overwritten in this session.'));
    return fb; }
   return d; }
  return fb; }
 return _get.call(safeStore, k, fb);
}
safeStore.set = function(k, v){
 if (SHARED[k]){ v = merge3(SHARED[k], base[k], v, read(k, null)); base[k] = clone(v); toState(k, v); }
 if (!Object.prototype.hasOwnProperty.call(mem, k)) try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) {}
 mem[k] = v;
 banner(tr('O navegador não está gravando o seu progresso. Ele vale só enquanto esta aba estiver aberta: exporte antes de fechar.', 'The browser is not saving your progress. It lasts only while this tab is open: export it before closing.'));
 return false;
};
let seq = 0;
const newId = p => (p || 'a') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8) + '-' + (++seq).toString(36);
FRM2.ev = {make, merge3, step, fromV1, blank0, loOf, dayKey, plusDays, shuffle, quotas, family, assemble, mem, newId, IV, RETRY, DAY, KEY, OLD, EXP};
})();
