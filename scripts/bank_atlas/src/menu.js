/* Sumário em árvore: grupos recolhidos por padrão nos três modos (família, tipo, aplicação).
   Abrir um modelo expande só o grupo dele; a busca expande os grupos com resultado. */
const ABERTOS = {fam:new Set(), tipo:new Set(), app:new Set()}; let autoG = null;
const grupoDe = x => groupMode==='fam' ? x.fam : groupMode==='tipo' ? x.tipo : (x.apps||[])[0];
function renderMenu(){
  const m = $('#menu'), q = ($('#search').value||'').trim(), A = ABERTOS[groupMode]; m.innerHTML = '';
  const G = (groupMode==='fam' ? DL.FAMS.map(f=>({k:f.k, n:'Parte '+f.n, t:f.t, c:f.c})) : groupMode==='tipo' ? DL.TIPOS.map((f,i)=>({k:f.k, n:'Tipo '+(i+1), t:f.t})) : DL.APPS.map((f,i)=>({k:f.k, n:'Aplicação '+(i+1), t:f.t})))
    .map(g=>({...g, items:ORDER.filter(x=>grupoDe(x)===g.k && (!q || DL.busca(x, q)))})).filter(g=>g.items.length);
  $('#tocMode').textContent = 'por '+({fam:'família', tipo:'tipo', app:'aplicação'})[groupMode];
  if (!G.length){ m.innerHTML = '<p class="intro">Nenhum modelo encontrado.</p>'; return; }
  const bar = document.createElement('div'); bar.className = 'gBar'; m.appendChild(bar);
  const pinta = ()=>{ const n = G.filter(g=>A.has(g.k)).length, tudo = n<G.length; bar.innerHTML = q ? `<span>${G.reduce((s,g)=>s+g.items.length,0)} modelos encontrados</span>` : `<span>${G.length} grupos</span><button type="button">${tudo?'Expandir tudo':'Recolher tudo'}</button>`;
    const b = bar.querySelector('button'); if (b) b.onclick = ()=>{ if (tudo) G.forEach(g=>A.add(g.k)); else A.clear(); autoG = null; renderMenu(); $('.gBar button').focus(); }; };
  G.forEach(g=>{
    const h = document.createElement('button'), box = document.createElement('div'), id = 'g-'+groupMode+'-'+g.k; h.type = 'button'; h.className = 'gHead'; box.className = 'gBox'; box.id = id; box.dataset.k = g.k;
    h.dataset.k = g.k; h.setAttribute('aria-controls', id);
    h.innerHTML = `<i style="--fc:${g.c||'var(--navy3)'}"></i><span><small>${esc(g.n)}</small>${esc(g.t)}</span><em>${g.items.length}</em><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4"/></svg>`;
    const enche = ()=>{ if (box.childElementCount) return; g.items.forEach(x=>{ const b = document.createElement('button'); b.type = 'button'; b.className = 'mBtn'+(x.ficha?' semLab':'')+(cur&&cur.id===x.id?' active':''); b.dataset.id = x.id;
      b.innerHTML = `<span class="num">${String(ORDER.indexOf(x)+1).padStart(2,'0')}</span><strong>${esc(x.name)}</strong><span class="yr">${x.year||''}</span><small>${esc(DL.sub(x))}</small>`; b.onclick = ()=>go(x.id); box.appendChild(b); }); };
    const poe = on=>{ if (on) enche(); box.hidden = !on; h.setAttribute('aria-expanded', on); h.classList.toggle('on', on); };
    h._poe = poe; poe(!!q || A.has(g.k));
    h.onclick = ()=>{ const on = box.hidden; if (!q){ on ? A.add(g.k) : A.delete(g.k); if (autoG===g.k) autoG = null; } poe(on); pinta(); };
    m.append(h, box);
  });
  pinta(); m._pinta = pinta; marcaGrupo();
}
function marcaGrupo(){ const k = cur && !document.body.classList.contains('home') ? grupoDe(cur) : null; $$('.gHead').forEach(h=>h.classList.toggle('atual', h.dataset.k===k)); }
function markActive(){
  const A = ABERTOS[groupMode], k = cur && grupoDe(cur), h = z=>$$('.gHead').find(x=>x.dataset.k===z);
  if (k && !($('#search').value||'').trim() && !A.has(k)){
    if (autoG && autoG!==k){ A.delete(autoG); const o = h(autoG); if (o) o._poe(false); }
    A.add(k); autoG = k; if (h(k)) h(k)._poe(true); if ($('#menu')._pinta) $('#menu')._pinta();
  }
  $$('.mBtn').forEach(b=>b.classList.toggle('active', cur&&b.dataset.id===cur.id)); marcaGrupo();
  const a = $('.mBtn.active'); if (a && a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false);
}
DL.recolhe = ()=>{ if (autoG){ ABERTOS[groupMode].delete(autoG); autoG = null; renderMenu(); } else marcaGrupo(); };
