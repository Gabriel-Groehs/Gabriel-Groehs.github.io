/* Traz os laboratórios do Time Series Atlas (LAB.add, assets/ts-atlas-lab) para o painel do motor DL.
   O diagrama e o gráfico continuam sendo os do laboratório original; trilha, fórmulas e ficha usam a casca comum.
   Tudo é calculado só quando o modelo é aberto (execução do lab, diagrama e gráfico). */
(function(){
'use strict';
const LAB = window.LAB, K = LAB.K, $ = s => document.querySelector(s);
/* a cor do passo é a mesma nos dois motores */
LAB.COLS.splice(0, LAB.COLS.length, ...Array.from({length:8}, (_, i) => DL.hue(i)));
const R = d => LAB._getR(d);
const plain = s => String(s || '').replace(/\$([^$]*)\$/g, (m, g) => g.replace(/\\[a-zA-Z]+/g, '').replace(/[{}_^\\]/g, ''));
const memo = f => { let v, ok = false; return () => ok ? v : (ok = true, v = f()); };

function chart(def){
  return api => {
    const body = $('#resBody'), Z = 1.12, spec = def.chart(R(def));
    spec.W = Math.round(api.W / Z); spec.H = Math.round(api.H / Z);
    const L = {def, uid:'tsx' + Math.random().toString(36).slice(2, 7)};
    const host = document.createElement('div'); host.className = 'tsHost'; host.innerHTML = LAB._chart(L, spec); body.appendChild(host);
    const svg = host.firstElementChild;
    const cur = document.createElementNS('http://www.w3.org/2000/svg', 'line'); cur.setAttribute('class', 'tsCur'); svg.appendChild(cur);
    const ro = spec.readouts || [];
    /* séries com rótulo: servem à dica do mouse e à tabela */
    const S = spec.panels.flatMap(p => p.layers.filter(l => ['line', 'dots', 'bars', 'stems', 'area'].includes(l.type)).map(l =>
      ({n:plain(l.label || p.ylabel || ''), s:l.s || 0, col:l.col || (/\bobs\b/.test(l.c || '') ? '#14202b' : LAB.col(l.n !== undefined ? l.n : (l.s || 0))), p:LAB._pts(l).filter(q => q && Number.isFinite(q[1]))}))).filter(s => s.n && s.p.length);
    const dg = v => { const a = Math.abs(v); return api.nf(v, a >= 100 ? 1 : a >= 1 ? 2 : 4); };
    if (S.length){
      const xs = [...new Set(S.flatMap(s => s.p.map(q => q[0])))].sort((a, b) => a - b), every = Math.ceil(xs.length / 80);
      const at = S.map(s => new Map(s.p));
      api.table([plain(spec.xlabel) || 'x', ...S.map(s => s.n)], xs.filter((_, i) => i % every === 0).map(x => [api.nf(x, x % 1 ? 2 : 0), ...at.map(m => m.has(x) ? dg(m.get(x)) : '—')]));
      const l = spec.padL || 46, r = 12, [x0, x1] = spec.x;
      let step = 0; L.setStep = k => { step = k; };
      api.hover((px) => {
        if (px == null){ cur.style.opacity = 0; return; }
        const v = x0 + (px / Z - l) / (spec.W - l - r) * (x1 - x0), tol = (x1 - x0) / 40;
        if (v < x0 || v > x1){ cur.style.opacity = 0; api.untip(); return; }
        const rows = S.filter(s => s.s <= step).map(s => { let b = null; for (const q of s.p) if (!b || Math.abs(q[0] - v) < Math.abs(b[0] - v)) b = q; return b && Math.abs(b[0] - v) <= tol ? {s, b} : null; }).filter(Boolean).slice(0, 6);
        if (!rows.length){ cur.style.opacity = 0; api.untip(); return; }
        const xv = rows[0].b[0], X = l + (xv - x0) / ((x1 - x0) || 1) * (spec.W - l - r);
        cur.setAttribute('x1', X); cur.setAttribute('x2', X); cur.setAttribute('y1', 14); cur.setAttribute('y2', spec.H - 24); cur.style.opacity = 1;
        api.tip(`<b>${plain(spec.xlabel) || 'x'}: ${api.nf(xv, xv % 1 ? 2 : 0)}</b><br>` + rows.map(q => `<span style="color:${q.s.col}">●</span> ${DL.esc(q.s.n)}: ${dg(q.b[1])}`).join('<br>'), px, 34);
      });
    }
    if (L.scans && L.scans.length && !DL.STILL) api.loop(t => {
      if (!host.isConnected) return false;
      host.querySelectorAll('.lys.in').forEach(g => { const P = L.scans[+g.dataset.scan]; if (!P || P.length < 2) return;
        const f = ((t / 5200) % 1) * (P.length - 1), i = Math.floor(f), a = f - i, p = P[i], q = P[Math.min(P.length - 1, i + 1)], x = p[0] + (q[0] - p[0]) * a, y = p[1] + (q[1] - p[1]) * a;
        const ln = g.querySelector('.sg'), c = g.querySelector('.sc'); ln.setAttribute('x1', x); ln.setAttribute('x2', x); c.setAttribute('cx', x); c.setAttribute('cy', y); });
    });
    return {
      step(k){
        if (L.setStep) L.setStep(k);
        host.querySelectorAll('[data-s]').forEach(e => e.classList.toggle('in', +e.dataset.s <= k));
        host.querySelectorAll('[data-h]').forEach(e => { const h = e.dataset.h.trim(); if (!h) return; const v = h.split(/\s+/).map(Number), on = v.includes(k); e.classList.toggle('hot', on); e.classList.toggle('past', !on && Math.max(...v) < k); });
        $('#resLegend').innerHTML = ro.filter(r => (r.s || 0) <= k && isFinite(r.v)).map(r => `<span class="tsRo" style="--bc:${LAB.col(r.n ?? r.s ?? 0)}"><b>${LAB.rich(r.label)}</b>${LAB.nf(r.v, r.dec ?? 2)}${r.suf || ''}</span>`).join('');
      },
      stop(){ host.remove(); }
    };
  };
}

const EX = {real:'exec', hibrida:'sim', ilustrativa:'sim'};
/* devolve uma definição DL.model com as partes caras calculadas na primeira leitura */
DL.fromLab = function(id, over){
  const d = LAB.byId[id]; if (!d){ console.error('laboratório de séries não encontrado:', id); return null; }
  const steps = memo(() => { const r = R(d); return d.steps.map(s => { let ex = ''; try { ex = s.live ? s.live(r) : ''; } catch (e){ console.error('live', id, e); } return {t:plain(s.t), d:s.d, cap:LAB.rich(s.cap || ''), ex, ms:s.ms}; }); });
  const fm = memo(() => (Array.isArray(d.formula[0]) && Array.isArray(d.formula[0][0]) || d.formula.some(r => Array.isArray(r) && r.some(Array.isArray)) ? d.formula : [d.formula]).map(row => {
    const ks = row.flatMap(it => Array.isArray(it) ? [].concat(it[0]) : []);
    return {n:ks.length ? Math.min(...ks) : 0, hot:ks.length ? [...new Set(ks)] : [0], tex:row.map(it => Array.isArray(it) ? `\\textcolor{${LAB.col([].concat(it[0])[0])}}{${it[1]}}` : it).join('\\,')};
  }));
  const m = {id, name:d.name.split(' — ')[0], full:d.title, summary:plain(String(d.oque).replace(/<[^>]+>|\*\*/g, '')), vb:`0 0 ${d.W} ${d.H}`, svgClass:'dsvgx lab-svg', rico:LAB.rich(d.oque), legend:['box', 'op', 'edge'], diaTitle:plain(d.name),
    diagram:() => d.diagram(K, R(d)).replace(/<animateMotion[^>]*\/>/g, ''),   /* as partículas são movidas pelo laço do motor DL */
    charts:[{name:'Resultado', prov:EX[d.exec] || 'sim', note:LAB.rich(d.execNote || ''), fn:chart(d)}],
    cards:{oque:LAB.rich(d.oque), quando:LAB.rich(d.quando), limite:LAB.rich(d.limite)}, refs:[], books:[]};
  Object.assign(m, over);
  Object.defineProperty(m, 'steps', {get:steps, enumerable:true}); Object.defineProperty(m, 'fm', {get:fm, enumerable:true});
  return m;
};
})();
