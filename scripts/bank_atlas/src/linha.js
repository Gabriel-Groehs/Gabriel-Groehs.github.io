function openTimeline(){
  /* escala regular de 1930 a 2025; o que veio antes fica na borda. Pontos do mesmo período se acomodam em três fileiras. */
  const svg = $('#tlSvg'), W = 1180, lane = 50, top = 30, Hh = top + DL.FAMS.length*lane + 30, lx = 286, rx = W-24, a0 = 1930, a1 = 2025;
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  const X = y => lx + (Math.max(a0-3, y)-a0)/(a1-a0)*(rx-lx), L = ORDER.filter(m=>m.year).sort((a,b)=>a.year-b.year), pos = {}, pl = {};
  let s = '';
  DL.FAMS.forEach((f,i)=>{ const y = top+i*lane; s += `<rect class="lane" x="0" y="${y}" width="${W}" height="${lane-6}" rx="4"/><circle cx="14" cy="${y+lane/2-3}" r="5" fill="${f.c}"/><text class="laneT" x="26" y="${y+lane/2+1}">${f.n} · ${esc(f.t.length>26?f.t.slice(0,25)+'…':f.t)}</text>`; });
  for (let y=a0;y<=2020;y+=10) s += `<line class="yl" x1="${X(y)}" y1="${top-6}" x2="${X(y)}" y2="${Hh-24}"/><text class="yr" x="${X(y)}" y="${Hh-8}" text-anchor="middle">${y===a0?'até ':''}${y}</text>`;
  s += `<text class="yr" x="${rx}" y="${top-12}" text-anchor="end">${ORDER.some(m=>m.ficha)?'círculo vazado: ficha · ':''}${ORDER.length-L.length} modelos sem artigo original datado ficam de fora</text>`;
  L.forEach(m=>{ const fi = DL.FAMS.findIndex(f=>f.k===m.fam), P = pl[fi] = pl[fi]||[], cy = top+fi*lane+lane/2-3; let x = X(m.year), r;
    for (;;x+=4){ r = [0,-13,13].find(d=>!P.some(q=>Math.hypot(q[0]-x, q[1]-d)<12.6)); if (r!==undefined) break; }
    P.push([x,r]); pos[m.id] = [x, cy+r]; });
  L.forEach((m,i)=>{ if (m.parent && pos[m.parent]){ const [x1,y1] = pos[m.parent], [x2,y2] = pos[m.id]; s += `<path class="lk" style="animation-delay:${i*9+200}ms" d="M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2} ${y2}"/>`; } });
  L.forEach((m,i)=>{ const [x,y] = pos[m.id], c = famOf(m.fam).c, an = x>rx-90?'end':x<lx+60?'start':'middle';
    s += `<g class="node" data-go="${m.id}" style="animation-delay:${i*9}ms"><circle cx="${x}" cy="${y}" r="5.6" ${m.ficha?`style="fill:#fff;stroke:${c}"`:`fill="${c}"`}/><text x="${x}" y="${y-11}" text-anchor="${an}">${esc(m.name)}, ${m.year}</text><title>${esc(m.name)} (${m.year}) — ${esc(m.authors)}</title></g>`; });
  svg.innerHTML = s;
  $$('#tlSvg .node').forEach(g=>{ g.onclick = ()=>{ closeOv(); go(g.dataset.go); }; });
  openOv('#timeline');
}
