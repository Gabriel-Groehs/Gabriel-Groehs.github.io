/* Perceptron — Rosenblatt (1958). Diagrama: neurônio de limiar + regra de correção de erro + geometria do hiperplano.
   Gráficos: treino ao vivo (dados separáveis), XOR (não separável) e o limite de Novikoff (1962). */
(function(){
/* ---------- geometria do inset (espaço de dados [-1,1]² → caixa do SVG) ---------- */
const GX = u => 716 + (u+1)/2*212, GY = v => 64 + (1-v)/2*212;
const PTS = [[.55,.6,1],[-.6,-.4,0],[.2,.75,1],[-.2,-.7,0],[.8,.15,1],[.3,-.75,0],[-.45,.8,1],[-.8,.2,0],[.5,.1,1],[-.5,.35,0],[.75,.7,1],[.1,-.25,0],[.9,-.3,1],[.45,-.85,0],[-.1,.5,1],[-.85,-.85,0]];
/* treino do perceptron nos pontos do inset (η = 0,25), guardado para a animação do passo 6 */
const SEQ = (()=>{ let w = [.1,-.8], b = .2; const out = [{w:[...w], b, i:-1}];
  for (let ep=0; ep<40; ep++){ let e = 0;
    PTS.forEach((p,i)=>{ const yh = w[0]*p[0]+w[1]*p[1]+b >= 0 ? 1 : 0; if (yh!==p[2]){ const d = p[2]-yh; w = [w[0]+.25*d*p[0], w[1]+.25*d*p[1]]; b += .25*d; e++; out.push({w:[...w], b, i}); } });
    if (!e) break; }
  return out; })();
const FIN = SEQ[SEQ.length-1];
let T5 = 0;
/* recorte da reta w·x + b = 0 no quadrado [-1,1]² e semiplano positivo (Sutherland–Hodgman) */
function clipLine(w, b){
  const P = [], C = [[-1,-1],[1,-1],[1,1],[-1,1]];
  for (let k=0;k<4;k++){ const a = C[k], c = C[(k+1)%4], fa = w[0]*a[0]+w[1]*a[1]+b, fc = w[0]*c[0]+w[1]*c[1]+b;
    if ((fa<0) !== (fc<0)){ const t = fa/(fa-fc); P.push([a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t]); } }
  return P.length>=2 ? [P[0], P[1]] : null;
}
function halfPoly(w, b){
  const C = [[-1,-1],[1,-1],[1,1],[-1,1]], out = [];
  for (let k=0;k<4;k++){ const a = C[k], c = C[(k+1)%4], fa = w[0]*a[0]+w[1]*a[1]+b, fc = w[0]*c[0]+w[1]*c[1]+b;
    if (fa>=0) out.push(a);
    if ((fa<0) !== (fc<0)){ const t = fa/(fa-fc); out.push([a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t]); } }
  return out;
}
const f1 = v => Math.round(v*10)/10;
function geoAttrs(w, b){
  const seg = clipLine(w, b), poly = halfPoly(w, b);
  const r = {shade: poly.length ? poly.map(p=>`${f1(GX(p[0]))},${f1(GY(p[1]))}`).join(' ') : ''};
  if (seg){
    r.line = [GX(seg[0][0]), GY(seg[0][1]), GX(seg[1][0]), GY(seg[1][1])].map(f1);
    const m = [(seg[0][0]+seg[1][0])/2, (seg[0][1]+seg[1][1])/2], n = Math.hypot(w[0], w[1]) || 1, L = .42;
    const e = [m[0]+w[0]/n*L, m[1]+w[1]/n*L];
    const x1 = GX(m[0]), y1 = GY(m[1]), x2 = GX(e[0]), y2 = GY(e[1]), a = Math.atan2(y2-y1, x2-x1);
    r.norm = `M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)} M${f1(x2-9*Math.cos(a)+4.5*Math.sin(a))} ${f1(y2-9*Math.sin(a)-4.5*Math.cos(a))} L${f1(x2)} ${f1(y2)} L${f1(x2-9*Math.cos(a)-4.5*Math.sin(a))} ${f1(y2-9*Math.sin(a)+4.5*Math.cos(a))}`;
    r.wl = [f1(x2+8*Math.cos(a)), f1(y2+8*Math.sin(a)+4)];
  }
  return r;
}
function setGeo(svg, w, b, ring){
  const g = geoAttrs(w, b), q = s=>svg.querySelector(s);
  const ln = q('#pcLine'), nm = q('#pcNorm'), sh = q('#pcShade'), wl = q('#pcWl'), rg = q('#pcRing');
  if (sh) sh.setAttribute('points', g.shade);
  if (ln && g.line){ ln.setAttribute('x1', g.line[0]); ln.setAttribute('y1', g.line[1]); ln.setAttribute('x2', g.line[2]); ln.setAttribute('y2', g.line[3]); }
  if (nm && g.norm) nm.setAttribute('d', g.norm);
  if (wl && g.wl){ wl.setAttribute('x', g.wl[0]); wl.setAttribute('y', g.wl[1]); }
  if (rg){ if (ring!=null && ring>=0){ const p = PTS[ring]; rg.setAttribute('cx', f1(GX(p[0]))); rg.setAttribute('cy', f1(GY(p[1]))); rg.style.opacity = 1; } else rg.style.opacity = 0; }
}

/* ---------- motor dos gráficos de treino ao vivo (compartilhado por “Treino ao vivo” e “XOR”) ---------- */
function perceptronLive(api, o){
  const {ctx, W, H, TOK, SER, nf} = api, X = o.X, Y = o.Y, n = X.length;
  /* roda o algoritmo inteiro primeiro (determinístico) e depois reproduz os eventos no tempo */
  const r = api.rng(o.seed||3), ev = [], errs = [];
  let w = [0,0], b = 0;
  for (let ep=0; ep<o.maxEp; ep++){
    const ord = [...Array(n).keys()]; if (o.shuffle) for (let i=n-1;i>0;i--){ const j = Math.floor(r()*(i+1)); [ord[i],ord[j]] = [ord[j],ord[i]]; }
    let e = 0;
    ord.forEach(i=>{ const z = w[0]*X[i][0]+w[1]*X[i][1]+b, yh = z>=0?1:0, mis = yh!==Y[i];
      const w0 = [...w], b0 = b;
      if (mis){ const d = Y[i]-yh; w = [w[0]+d*X[i][0], w[1]+d*X[i][1]]; b += d; e++; }
      ev.push({i, ep, mis, w0, b0, w:[...w], b}); });
    errs.push(e); if (!e) break;
  }
  const conv = errs[errs.length-1]===0, upd = ev.filter(e=>e.mis).length;
  /* linha do tempo da reprodução */
  let T = 0; ev.forEach((e,k)=>{ e.t0 = T; T += e.mis ? (k<n*2 ? o.tMis : o.tMis*.6) : o.tOk; e.t1 = T; });
  const [lo, hi] = o.range, side = Math.min(H-34, W*.52), mx = 6, my = 26;
  const P = v => [mx+(v[0]-lo)/(hi-lo)*side, my+(hi-v[1])/(hi-lo)*side];
  const nE = errs.length, eMax = Math.max(...errs, 1);
  const yStep = Math.max(1, Math.ceil(eMax/4)), yMax = Math.max(2, Math.ceil(eMax*1.15/yStep)*yStep), xStep = nE<=8 ? 1 : nE<=16 ? 2 : Math.ceil(nE/6);
  const F = api.frame({l:mx+side+34, r:8, t:62, b:30, xmin:.4, xmax:nE+.6, ymin:0, ymax:yMax, xt:[...Array(nE).keys()].map(i=>i+1).filter(v=>v===1||v%xStep===0), xf:v=>String(v), yt:[...Array(Math.floor(yMax/yStep)+1).keys()].map(i=>i*yStep), yf:v=>String(v), xl:'época'});
  api.legend([{name:'classe 0', col:SER[0], type:'dt'},{name:'classe 1', col:SER[1], type:'dt'},{name:'erros na época', col:SER[3]}]);
  api.table(['época','erros (atualizações)'], errs.map((e,i)=>[String(i+1), String(e)]).concat([[conv?'convergiu':'não convergiu', `w = (${nf(w[0],2)}; ${nf(w[1],2)}), b = ${nf(b,2)}`]]));
  const t0 = api.now(); let hov = null, done = false, cur = null;
  function lineAt(wv, bv){ /* reta recortada ao retângulo visível */
    const pts = []; const C = [[lo,lo],[hi,lo],[hi,hi],[lo,hi]];
    for (let k=0;k<4;k++){ const a = C[k], c = C[(k+1)%4], fa = wv[0]*a[0]+wv[1]*a[1]+bv, fc = wv[0]*c[0]+wv[1]*c[1]+bv; if ((fa<0)!==(fc<0)){ const t = fa/(fa-fc); pts.push([a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t]); } }
    return pts.length>=2 ? pts : null;
  }
  function draw(){
    const t = api.STILL ? 1e12 : api.now()-t0;
    let k = ev.findIndex(e=>t < e.t1); if (k<0){ k = ev.length; done = true; }
    cur = ev[Math.min(k, ev.length-1)];
    let wv, bv, frac = 1;
    if (k>=ev.length){ wv = w; bv = b; }
    else { const e = ev[k]; frac = (t-e.t0)/(e.t1-e.t0); if (e.mis){ const u = api.easeIO(Math.max(0,(frac-.35)/.65)); wv = [api.lerp(e.w0[0],e.w[0],u), api.lerp(e.w0[1],e.w[1],u)]; bv = api.lerp(e.b0,e.b,u); } else { wv = e.w0; bv = e.b0; } }
    api.clear();
    /* semiplanos */
    const has = Math.hypot(wv[0],wv[1])>1e-9 || Math.abs(bv)>1e-9, res = 40, cs = side/res;
    for (let i=0;i<res;i++) for (let j=0;j<res;j++){ const u = lo+(j+.5)/res*(hi-lo), v = hi-(i+.5)/res*(hi-lo); const z = wv[0]*u+wv[1]*v+bv; ctx.fillStyle = (has && z>=0) ? SER[1] : SER[0]; ctx.globalAlpha = has ? .09 : .03; ctx.fillRect(mx+j*cs, my+i*cs, cs+.5, cs+.5); }
    ctx.globalAlpha = 1; ctx.strokeStyle = TOK.axis; ctx.lineWidth = 1; ctx.strokeRect(mx+.5, my+.5, side-1, side-1);
    if (lo<0 && hi>0){ ctx.save(); ctx.strokeStyle = TOK.grid; const [ox,oy] = P([0,0]); ctx.beginPath(); ctx.moveTo(mx,oy); ctx.lineTo(mx+side,oy); ctx.moveTo(ox,my); ctx.lineTo(ox,my+side); ctx.stroke(); ctx.restore(); }
    /* pontos (anel escuro = mal classificado pela reta atual) */
    X.forEach((p,i)=>{ const [px,py] = P(p); const z = wv[0]*p[0]+wv[1]*p[1]+bv; const bad = (z>=0?1:0)!==Y[i];
      api.dot(px, py, o.big?7:3.4, SER[Y[i]]); if (bad && has){ ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(px, py, o.big?11:6.2, 0, 7); ctx.stroke(); } });
    if (o.labels) X.forEach((p,i)=>{ const [px,py] = P(p); api.text(o.labels[i], px+(p[0]>.5?12:-12), py+(p[1]>.5?-10:18), {size:11, col:TOK.t1, weight:700, align:p[0]>.5?'left':'right', mono:true}); });
    /* exemplo visitado agora */
    if (!done && cur){ const [px,py] = P(X[cur.i]); ctx.strokeStyle = cur.mis ? SER[4] : TOK.t2; ctx.lineWidth = cur.mis ? 2.4 : 1.4; ctx.beginPath(); ctx.arc(px, py, (o.big?13:8)+(cur.mis?3*Math.sin(frac*Math.PI):0), 0, 7); ctx.stroke(); }
    /* reta e vetor normal */
    const seg = has ? lineAt(wv, bv) : null;
    if (seg){ const a = P(seg[0]), c = P(seg[1]); ctx.save(); ctx.strokeStyle = TOK.t1; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(c[0],c[1]); ctx.stroke();
      const m = [(seg[0][0]+seg[1][0])/2, (seg[0][1]+seg[1][1])/2], nn = Math.hypot(wv[0],wv[1])||1, L = (hi-lo)*.16, q = P(m), e2 = P([m[0]+wv[0]/nn*L, m[1]+wv[1]/nn*L]), an = Math.atan2(e2[1]-q[1], e2[0]-q[0]);
      ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(q[0],q[1]); ctx.lineTo(e2[0],e2[1]); ctx.stroke(); ctx.fillStyle = TOK.t1; ctx.beginPath(); ctx.moveTo(e2[0],e2[1]); ctx.lineTo(e2[0]-8*Math.cos(an)+4*Math.sin(an), e2[1]-8*Math.sin(an)-4*Math.cos(an)); ctx.lineTo(e2[0]-8*Math.cos(an)-4*Math.sin(an), e2[1]-8*Math.sin(an)+4*Math.cos(an)); ctx.fill();
      api.text('w', e2[0]+6*Math.cos(an)+(Math.cos(an)<0?-6:2), e2[1]+6*Math.sin(an)+4, {size:12, col:TOK.t1, weight:700}); ctx.restore(); }
    else if (!has) api.text('w = 0: ainda sem fronteira', mx+side/2, my+side/2, {align:'center', size:11, col:TOK.t2, weight:600});
    const epNow = done ? nE : cur.ep+1, seen = done ? 0 : ev.indexOf(cur) - cur.ep*n + 1;
    api.text(done ? (conv ? `convergiu na época ${nE}` : `parou após ${nE} épocas`) : `época ${epNow} · exemplo ${seen}/${n}`, mx, 14, {size:11, col:TOK.t1, weight:700});
    /* barras: erros por época (a época corrente cresce enquanto é varrida) */
    F.draw();
    const bw = Math.min(26, (F.x1-F.x0)/nE*.62);
    errs.forEach((e,i)=>{ let v = e; if (!done){ if (i > cur.ep) return; if (i===cur.ep) v = ev.filter((q,k)=>q.ep===i && q.mis && q.t1<=t).length; }
      const x = F.X(i+1)-bw/2; ctx.globalAlpha = hov && hov.bar!==i ? .45 : 1; api.rbar(x, F.Y(v), bw, F.Y(0)-F.Y(v), SER[3]); ctx.globalAlpha = 1;
      if (nE<=16 && (done || i<cur.ep)) api.text(String(e), x+bw/2, F.Y(v)-5, {size:10, col:TOK.t1, weight:600, align:'center'}); });
    api.text('erros por época', F.x0-26, 14, {size:11, col:TOK.t1, weight:700});
    const updNow = done ? upd : ev.filter(q=>q.mis && q.t1<=t).length;
    o.info(updNow, done, conv).forEach((s,i)=>api.text(s, F.x0-26, 30+i*14, {size:10.5, col:i?TOK.t2:TOK.t1, weight:600}));
    if (hov && hov.pt!=null){ const [px,py] = P(X[hov.pt]); ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, o.big?12:7, 0, 7); ctx.stroke(); }
    hov && (hov.wv = wv, hov.bv = bv);
    return !done || !!hov;
  }
  api.loop(draw);
  api.hover((x,y)=>{
    if (x==null){ hov = null; api.untip(); draw(); return; }
    if (x < mx+side+8){ let bi = -1, bd = (o.big?16:9)**2; X.forEach((p,i)=>{ const [px,py] = P(p), d = (px-x)**2+(py-y)**2; if (d<bd){ bd = d; bi = i; } });
      if (bi<0){ hov = null; api.untip(); draw(); return; }
      hov = {pt:bi}; draw(); const z = hov.wv[0]*X[bi][0]+hov.wv[1]*X[bi][1]+hov.bv, ok = (z>=0?1:0)===Y[bi];
      api.tip(`<b>${o.labels?o.labels[bi]+' · ':''}classe ${Y[bi]}</b><br>x = (${nf(X[bi][0],2)}; ${nf(X[bi][1],2)})<br>w·x + b = ${nf(z,2)} → ${ok?'correto':'<b>errado</b>'}`, x, y); return; }
    const i = Math.round(F.IX(x))-1;
    if (i>=0 && i<nE && x>=F.x0 && x<=F.x1){ hov = {bar:i}; draw(); api.tip(`<b>época ${i+1}</b><br>erros = atualizações: ${errs[i]}`, x, y); } else { hov = null; api.untip(); draw(); }
  });
  return {};
}

DL.model({
  id:'perceptron', name:'Perceptron', full:'Perceptron de Rosenblatt', year:1958,
  authors:'Frank Rosenblatt', venue:'Psychological Review 65(6)',
  fam:'ff', tipo:'sup', apps:['tab','vis'],
  summary:'O primeiro neurônio que aprende com exemplos: soma ponderada das entradas, limiar e uma regra que corrige os pesos a cada erro. Desenha um hiperplano no espaço dos dados e converge sempre que as classes forem linearmente separáveis.',
  diaTitle:'neurônio de limiar e regra de correção de erro',
  legend:['neu','op','edge','grad'],
  diagram: D => {
    const sb = D.sb, SX = 336, SY = 206, R = 24;
    const ins = [[86,'x',1],[146,'x',2],[206,'x',3],[300,'x','d']];
    const to = (x,y,rr)=>{ const dx = SX-x, dy = SY-y, L = Math.hypot(dx,dy); return [f1(SX-dx/L*rr), f1(SY-dy/L*rr)]; };
    const wl = [.5,.5,.5,.52];
    /* rótulo do peso deslocado na perpendicular da aresta (lado de cima) */
    const perp = (x0,y0,x1,y1,f,d)=>{ const dx = x1-x0, dy = y1-y0, L = Math.hypot(dx,dy); let nx = dy/L, ny = -dx/L; if (ny>0){ nx = -nx; ny = -ny; } return [f1(x0+dx*f+nx*d), f1(y0+dy*f+ny*d+5)]; };
    let inp = '';
    ins.forEach(([y,b,i],k)=>{
      inp += `<g class="nu" ${D.dat({s:0,n:0})}><circle cx="96" cy="${y}" r="13" style="--j:${k}"/></g>`;
      inp += D.txt(74, y+5, sb(b, i), {c:'tx', a:'end', s:0, n:0, size:17});
      const e = to(96, y, R+2); inp += D.edge([[109, y],[e[0], e[1]]], {s:1, n:1, hot:[1,5], r:0});
      const q = perp(109, y, e[0], e[1], wl[k], 13);
      inp += D.txt(q[0], q[1], sb('w', i), {c:'tx', s:1, n:1, hot:[1,5], size:16});
    });
    const eb = to(96, 356, R+2);
    return `
    ${D.txt(96,38,'ENTRADAS',{c:'tk',s:0,n:0,hot:[0]})}
    ${inp}
    <g class="dots" ${D.dat({s:0,n:0})}><circle class="dots" cx="96" cy="240" r="1.8" fill="#8fa4ba"/><circle class="dots" cx="96" cy="253" r="1.8" fill="#8fa4ba"/><circle class="dots" cx="96" cy="266" r="1.8" fill="#8fa4ba"/></g>
    <g class="nu" ${D.dat({s:0,n:0})}><circle cx="96" cy="356" r="13" style="--j:4"/></g>
    ${D.txt(96,361,'+1',{c:'tmb',s:0,n:0,size:11})}
    ${D.txt(96,386,'viés',{c:'t2',s:0,n:0})}
    ${D.edge([[109,356],[eb[0],eb[1]]],{s:1,n:1,hot:[1,5],r:0})}
    ${(q=>D.txt(q[0], q[1],'b',{c:'tx',s:1,n:1,hot:[1,5],size:16}))(perp(109,356,eb[0],eb[1],.5,-13))}
    ${D.brace({y1:74,y2:368,x:46,left:true,label:'',s:0,n:0})}
    ${D.op({x:SX,y:SY,r:R,t:'Σ',s:1,n:1,fs:21,dy:7})}
    ${D.txt(SX,SY-34,'soma ponderada',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.edge([[SX+R,SY],[398,SY]],{s:2,n:2,label:'z',lx:378,ly:SY-7})}
    ${D.box({x:398,y:164,w:108,h:84,t:'',s:2,n:2})}
    <path d="M410 236 L494 236 M452 176 L452 240" stroke="#c3ccd6" stroke-width="1" fill="none" ${D.dat({s:2,n:2,hot:[]})}/>
    ${D.curve('M410 234 L452 234 L452 184 L494 184',{s:2,n:2,hot:[2],w:2.8})}
    ${D.txt(498,188,'1',{c:'tm',a:'start',s:2,n:2,size:10})}${D.txt(406,231,'0',{c:'tm',a:'end',s:2,n:2,size:10})}
    ${D.txt(452,264,'degrau de Heaviside',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.edge([[506,SY],[547,SY]],{s:2,n:2})}
    ${D.op({x:566,y:SY,r:19,t:'<tspan class="tx" style="font-weight:400;font-size:19px">ŷ</tspan>',s:2,n:2,dy:6})}
    ${D.txt(566,SY+38,'resposta',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(566,SY+52,'ŷ ∈ {0, 1}',{c:'tm',s:2,n:2})}
    <!-- erro e atualização -->
    ${D.box({x:612,y:92,w:64,h:40,t:'y',sub:'rótulo',s:4,n:4,m:true,badge:false})}
    ${D.edge([[644,132],[644,189]],{s:4,n:4,label:'+',lx:654,ly:176,la:'start'})}
    ${D.edge([[585,SY],[627,SY]],{s:4,n:4,label:'−',lx:612,ly:SY-8})}
    ${D.op({x:644,y:SY,r:16,t:'−',s:4,n:4})}
    ${D.edge([[644,SY+16],[644,394],[470,394]],{s:4,n:4,hot:[4,5],grad:true,label:'e = y − ŷ',lx:560,ly:386})}
    ${D.box({x:232,y:368,w:238,h:52,t:'w ← w + η e x',sub:'regra do perceptron',s:5,n:5,m:true,fs:18})}
    ${D.edge([[30,226],[30,394],[232,394]],{s:5,n:5,dash:true,label:'x',lx:140,ly:388})}
    ${D.edge([[SX,368],[SX,SY+R+2]],{s:5,n:5,grad:true,label:'Δw, Δb',lx:SX+8,ly:300,la:'start'})}
    <!-- geometria -->
    ${D.plate({x:700,y:30,w:244,h:398,label:'GEOMETRIA · d = 2',s:3,n:3,hot:[3,5]})}
    <g ${D.dat({s:3,n:3,hot:[3,5]})}>
      <polygon id="pcShade" points="" fill="var(--bc)" fill-opacity=".1"/>
      <rect x="716" y="64" width="212" height="212" fill="none" stroke="#c3ccd6" stroke-width="1"/>
      <path d="M716 170 L928 170 M822 64 L822 276" stroke="#e1e7ee" stroke-width="1"/>
      ${PTS.map(p=>p[2] ? `<circle cx="${f1(GX(p[0]))}" cy="${f1(GY(p[1]))}" r="5.4" fill="var(--bc)" stroke="#fff" stroke-width="1.4"/>` : `<rect x="${f1(GX(p[0])-4.6)}" y="${f1(GY(p[1])-4.6)}" width="9.2" height="9.2" fill="#fff" stroke="var(--bc)" stroke-width="1.8"/>`).join('')}
      <circle id="pcRing" cx="0" cy="0" r="11" fill="none" stroke="var(--bc)" stroke-width="2.4" style="opacity:0"/>
      <line id="pcLine" x1="0" y1="0" x2="0" y2="0" stroke="#15202c" stroke-width="2.4" stroke-linecap="round"/>
      <path id="pcNorm" d="" stroke="#15202c" stroke-width="1.8" fill="none" stroke-linejoin="round"/>
      <text id="pcWl" class="tx" x="0" y="0" style="font-size:15px" text-anchor="middle">w</text>
    </g>
    ${D.txt(924,186,'x₁',{c:'tx',a:'end',s:3,n:3,size:14})}${D.txt(830,78,'x₂',{c:'tx',a:'start',s:3,n:3,size:14})}
    ${D.txt(716,300,'w·x + b = 0',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(716,316,'● classe 1   □ classe 0',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    <text id="pcCnt" class="tm lbl" x="928" y="300" text-anchor="end" ${D.dat({s:5,n:5,hot:[5]})}>atualização 0/${SEQ.length-1}</text>
    <!-- XOR -->
    <g ${D.dat({s:6,n:6,hot:[6]})}>
      <rect x="716" y="338" width="78" height="78" fill="none" stroke="#c3ccd6" stroke-width="1"/>
      <rect x="725.4" y="402.4" width="9.2" height="9.2" fill="#fff" stroke="var(--bc)" stroke-width="1.8"/>
      <rect x="775.4" y="342.4" width="9.2" height="9.2" fill="#fff" stroke="var(--bc)" stroke-width="1.8"/>
      <circle cx="730" cy="347" r="5.4" fill="var(--bc)" stroke="#fff" stroke-width="1.4"/>
      <circle cx="780" cy="407" r="5.4" fill="var(--bc)" stroke="#fff" stroke-width="1.4"/>
      <line id="pcXor" x1="712" y1="352" x2="798" y2="402" stroke="#15202c" stroke-width="1.8" stroke-dasharray="4 3"/>
    </g>
    ${D.txt(806,356,'XOR',{c:'tmb',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(806,374,'nenhuma reta',{c:'t2',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(806,388,'separa as classes',{c:'t2',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(806,406,'(Minsky e Papert, 1969)',{c:'t2',a:'start',s:6,n:6,size:10})}
    `;
  },
  onStep:(k,svg)=>{ if (k===5) T5 = performance.now(); if (k!==5){ setGeo(svg, FIN.w, FIN.b, null); const c = svg.querySelector('#pcCnt'); if (c) c.textContent = `atualização ${SEQ.length-1}/${SEQ.length-1}`; } },
  tick:(t,k,svg)=>{
    const x = svg.querySelector('#pcXor');
    if (k===6 && x){ const a = t/900; x.setAttribute('x2', f1(756+42*Math.cos(a))); x.setAttribute('y2', f1(377+42*Math.sin(a))); x.setAttribute('x1', f1(756-42*Math.cos(a))); x.setAttribute('y1', f1(377-42*Math.sin(a))); }
    if (k!==5) return;
    const per = 1100, nU = SEQ.length-1, tot = nU*per + 1800, u = Math.max(0, t-T5) % tot, j = Math.min(nU, Math.floor(u/per)+1), f = (u - (j-1)*per)/per;
    let w, b, ring;
    if (u >= nU*per){ w = FIN.w; b = FIN.b; ring = null; }
    else { const A = SEQ[j-1], B = SEQ[j], s = Math.max(0, Math.min(1, (f-.4)/.45)), e = s<.5 ? 4*s*s*s : 1-Math.pow(-2*s+2,3)/2;
      w = [A.w[0]+(B.w[0]-A.w[0])*e, A.w[1]+(B.w[1]-A.w[1])*e]; b = A.b+(B.b-A.b)*e; ring = B.i; }
    setGeo(svg, w, b, ring);
    const c = svg.querySelector('#pcCnt'); if (c) c.textContent = `atualização ${u>=nU*per?nU:j}/${nU}`;
  },
  steps:[
    {t:'Entradas', d:'$x_1,\\dots,x_d$ e viés', cap:'O artigo de 1958 descreve o <b>fotoperceptron</b>: uma retina de unidades sensoriais (S) liga-se a unidades de associação (A), cujas saídas alimentam uma unidade de resposta (R). Na forma didática consagrada, as saídas das unidades A são as entradas <b>x<sub>1</sub>, …, x<sub>d</sub></b>, e uma entrada constante +1 carrega o <b>viés</b> (bias).',
      sym:[['\\mathbf{x}\\in\\mathbb{R}^{d}','vetor de entradas'],['x_0=1','entrada constante do viés']]},
    {t:'Soma ponderada', d:'$z=\\mathbf{w}^\\top\\mathbf{x}+b$', cap:'Cada entrada é multiplicada pelo seu <b>peso</b> w<sub>i</sub> (a força da sinapse) e tudo é somado com o viés b. O resultado z, o potencial do neurônio, mede de que lado de uma fronteira o exemplo está.',
      sym:[['w_i','peso da entrada i'],['b','viés (desloca o limiar)'],['z','potencial (pré-ativação)']], ex:'z=0{,}6\\cdot0{,}8-0{,}4\\cdot0{,}3+0{,}9\\cdot0{,}5-0{,}5=0{,}31'},
    {t:'Limiar', d:'$\\hat y=H(z)$', cap:'A unidade de resposta dispara (ŷ = 1) quando o potencial passa do limiar e fica em silêncio (ŷ = 0) caso contrário: é a <b>função degrau de Heaviside</b>. Não há gradiente útil aqui (a derivada é zero quase em toda parte), e por isso o aprendizado usa uma regra de correção de erro, não a descida do gradiente.',
      sym:[['H(z)','degrau: 1 se z ≥ 0, senão 0'],['\\hat y','classe prevista']], ex:'\\hat y=H(0{,}31)=1'},
    {t:'Geometria', d:'hiperplano $\\mathbf{w}^\\top\\mathbf{x}+b=0$', cap:'Os pontos com z = 0 formam um <b>hiperplano</b> (uma reta em duas dimensões). O vetor de pesos <b>w</b> é normal a ele e aponta para o lado da classe 1; o viés desloca a reta da origem. O perceptron é, portanto, um <b>classificador linear</b>: a distância com sinal de um ponto à fronteira é z/‖w‖.',
      sym:[['\\mathbf{w}','normal ao hiperplano'],['z/\\lVert\\mathbf{w}\\rVert','distância com sinal']], ex:'d=0{,}31/\\lVert\\mathbf{w}\\rVert=0{,}31/1{,}153\\approx0{,}27'},
    {t:'Erro', d:'$e=y-\\hat y$', cap:'O rótulo verdadeiro y é comparado com a resposta. O erro e = y − ŷ só pode valer −1, 0 ou +1: um exemplo classificado corretamente (e = 0) <b>não ensina nada</b>; só os erros movem a fronteira.',
      sym:[['y\\in\\{0,1\\}','rótulo verdadeiro'],['e','erro: −1, 0 ou +1']], ex:'y=0,\\;\\hat y=1\\;\\Rightarrow\\;e=-1'},
    {t:'Atualização', d:'$\\mathbf{w}\\leftarrow\\mathbf{w}+\\eta\\,e\\,\\mathbf{x}$', cap:'A cada erro, soma-se (ou subtrai-se) o próprio exemplo aos pesos, na escala da taxa η. Geometricamente, a normal <b>w</b> gira na direção do ponto mal classificado e a reta passa para o outro lado dele. No inset, o perceptron corrige a fronteira erro a erro até separar as duas classes.',
      sym:[['\\eta','taxa de aprendizado'],['\\Delta\\mathbf{w}=\\eta\\,e\\,\\mathbf{x}','correção proporcional à entrada']], ex:'w_1\\leftarrow0{,}6+0{,}1\\cdot(-1)\\cdot0{,}8=0{,}52', ms:(SEQ.length-1)*1100+1800},
    {t:'Convergência e limite', d:'Novikoff; XOR', cap:'Se existe um hiperplano que separa os dados com margem γ, o perceptron para depois de no máximo <b>(R/γ)²</b> atualizações (Novikoff, 1962), independentemente da ordem dos exemplos. Se não existe, como no <b>XOR</b>, a reta gira para sempre. Minsky e Papert (1969) formalizaram esses limites; a saída foi empilhar camadas com ativações diferenciáveis: o MLP.',
      sym:[['R=\\max\\lVert\\mathbf{x}_i\\rVert','raio dos dados'],['\\gamma','margem do melhor separador']], ex:'R=1{,}5,\\;\\gamma=0{,}1\\;\\Rightarrow\\;k\\le225', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathbf{x}=(x_1,\\dots,x_d)\\in\\mathbb{R}^{d},\\qquad x_0=1', lbl:'entradas e a entrada constante que carrega o viés'},
    {n:1, tex:'z=\\sum_{i=1}^{d}w_i\\,x_i+b=\\mathbf{w}^{\\top}\\mathbf{x}+b', lbl:'soma ponderada (potencial do neurônio)', hot:[1,3]},
    {n:2, tex:'\\hat y=H(z)=\\begin{cases}1 & z\\ge 0\\\\ 0 & z<0\\end{cases}', lbl:'limiar: função degrau de Heaviside'},
    {n:3, tex:'\\{\\mathbf{x}:\\mathbf{w}^{\\top}\\mathbf{x}+b=0\\},\\qquad d(\\mathbf{x})=\\frac{\\mathbf{w}^{\\top}\\mathbf{x}+b}{\\lVert\\mathbf{w}\\rVert}', lbl:'fronteira de decisão: hiperplano de normal w; d é a distância com sinal'},
    {n:4, tex:'e=y-\\hat y\\in\\{-1,\\,0,\\,+1\\}', lbl:'erro: só os exemplos mal classificados movem a fronteira'},
    {n:5, tex:'\\mathbf{w}\\leftarrow\\mathbf{w}+\\eta\\,(y-\\hat y)\\,\\mathbf{x},\\qquad b\\leftarrow b+\\eta\\,(y-\\hat y)', lbl:'regra do perceptron (correção de erro)', hot:[4,5]},
    {n:6, tex:'k\\le\\frac{R^{2}}{\\gamma^{2}},\\qquad \\gamma=\\min_i\\,y^{\\pm}_i\\,\\mathbf{w}_*^{\\top}\\mathbf{x}_i', lbl:'teorema de Novikoff (1962): limite de atualizações para dados separáveis (y<sup>±</sup> = 2y − 1, ‖w<sub>*</sub>‖ = 1, viés incorporado em x, w começando em zero)'}
  ],
  charts:[
    {name:'Treino ao vivo', prov:'calc', note:'O algoritmo roda agora, no navegador, sobre 56 pontos linearmente separáveis (w começa em zero, η = 1, ordem embaralhada a cada época). Cada erro gira a reta; anéis escuros marcam os pontos ainda mal classificados. À direita, erros por época e o limite de Novikoff (R/γ)² calculado com o separador que gerou os dados.',
      fn: api => {
        const r = api.rng(21), th = 2.2, ws = [Math.cos(th), Math.sin(th)], bs = .15, X = [], Y = [];
        while (X.length < 56){ const p = [r()*2-1, r()*2-1], m = ws[0]*p[0]+ws[1]*p[1]+bs; if (Math.abs(m) < .11) continue; X.push(p); Y.push(m>0?1:0); }
        const nrm = Math.hypot(ws[0], ws[1], bs); let R = 0, g = 1e9;
        X.forEach((p,i)=>{ R = Math.max(R, Math.hypot(p[0],p[1],1)); g = Math.min(g, (2*Y[i]-1)*(ws[0]*p[0]+ws[1]*p[1]+bs)/nrm); });
        const bound = (R/g)**2;
        return perceptronLive(api, {X, Y, range:[-1.08,1.08], maxEp:60, shuffle:true, seed:5, tOk:20, tMis:560,
          info:(u,done,conv)=>[`atualizações: ${u}`, `limite (R/γ)² ≈ ${api.nf(bound,0)}`]});
      }},
    {name:'XOR', prov:'calc', note:'Os quatro pontos do <b>ou exclusivo</b>: (0,0) e (1,1) na classe 0; (0,1) e (1,0) na classe 1. O mesmo algoritmo roda por 12 épocas e nenhuma época termina sem erro: a reta gira em ciclo. Nenhuma reta acerta mais de 3 dos 4 pontos. É o exemplo que Minsky e Papert (1969) tornaram célebre e que só se resolve com uma camada oculta.',
      fn: api => perceptronLive(api, {X:[[0,0],[0,1],[1,0],[1,1]], Y:[0,1,1,0], labels:['(0,0)','(0,1)','(1,0)','(1,1)'], range:[-.45,1.45], maxEp:12, shuffle:false, tOk:420, tMis:900, big:true,
        info:(u,done)=>[`atualizações: ${u}`, done?'nunca zera: não separável':'reta em ciclo…']})},
    {name:'Limite de Novikoff', prov:'calc', note:'Cada ponto é um conjunto de 60 exemplos separáveis com margem diferente (separador sorteado). Eixo x: o limite teórico (R/γ)²; eixo y: atualizações que o perceptron de fato fez até convergir. Todos ficam abaixo da diagonal: o teorema sempre vale, e costuma ser folgado. Margens menores exigem mais atualizações.',
      fn: api => {
        const {ctx, TOK, SER, nf} = api, r = api.rng(9), pts = [];
        for (let k=0;k<44;k++){
          const gm = Math.pow(10, -2+1.4*k/43), th = r()*Math.PI*2, ws = [Math.cos(th), Math.sin(th)], bs = (r()-.5)*.6, X = [], Y = [];
          let guard = 0; while (X.length<60 && guard++<20000){ const p = [r()*2-1, r()*2-1], m = ws[0]*p[0]+ws[1]*p[1]+bs; if (Math.abs(m) < gm) continue; X.push(p); Y.push(m>0?1:0); }
          if (X.length<60 || Y.every(v=>v===Y[0])) continue;
          const nrm = Math.hypot(ws[0],ws[1],bs); let R = 0, g = 1e9; X.forEach((p,i)=>{ R = Math.max(R, Math.hypot(p[0],p[1],1)); g = Math.min(g, (2*Y[i]-1)*(ws[0]*p[0]+ws[1]*p[1]+bs)/nrm); });
          let w = [0,0,0], u = 0;
          for (let ep=0; ep<5000; ep++){ let e = 0; for (let i=0;i<X.length;i++){ const z = w[0]*X[i][0]+w[1]*X[i][1]+w[2], yh = z>=0?1:0; if (yh!==Y[i]){ const d = Y[i]-yh; w[0]+=d*X[i][0]; w[1]+=d*X[i][1]; w[2]+=d; e++; u++; } } if (!e) break; }
          pts.push({b:(R/g)**2, u:Math.max(1,u), g});
        }
        const sup = v => '10'+String(Math.round(Math.log10(v))).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
        const F = api.frame({l:46, r:16, t:14, b:36, xmin:10, xmax:1e5, ymin:1, ymax:1e5, xlog:true, ylog:true, xgrid:true, xl:'limite teórico (R/γ)²', yl:'atualizações observadas',
          xf:v=>v<1000?String(v):sup(v), yf:v=>v<1000?String(v):sup(v)});
        api.legend([{name:'conjunto de dados', col:SER[0], type:'dt'},{name:'k = (R/γ)² (limite)', col:TOK.t2, type:'dash'}]);
        api.table(['margem γ','limite (R/γ)²','atualizações'], pts.map(p=>[nf(p.g,3), nf(p.b,0), String(p.u)]));
        const t0 = api.now(); let hp = null;
        function draw(){
          const t = (api.now()-t0)/1600; api.clear(); F.draw();
          ctx.save(); ctx.fillStyle = TOK.grid; ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(F.X(10), F.Y(10)); ctx.lineTo(F.X(1e5), F.Y(1e5)); ctx.lineTo(F.X(10), F.Y(1e5)); ctx.closePath(); ctx.fill(); ctx.restore();
          ctx.save(); ctx.strokeStyle = TOK.t2; ctx.setLineDash([5,4]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(F.X(10), F.Y(10)); ctx.lineTo(F.X(1e5), F.Y(1e5)); ctx.stroke(); ctx.restore();
          api.text('região impossível', F.X(14), F.Y(1e5)+14, {size:10.5, col:TOK.t2, weight:700});
          api.text('k > (R/γ)² nunca ocorre', F.X(14), F.Y(1e5)+28, {size:10, col:TOK.t2});
          pts.forEach((p,i)=>{ const q = api.ease((t - i*.012)*2); if (q<=0) return; ctx.globalAlpha = q; api.dot(F.X(p.b), F.Y(p.u), 4.2, SER[0]); ctx.globalAlpha = 1; });
          if (hp){ ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(F.X(hp.b), F.Y(hp.u), 7, 0, 7); ctx.stroke(); }
          return t < 1.8;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hp = null; draw(); return; } let b = null, bd = 120; pts.forEach(p=>{ const d = (F.X(p.b)-x)**2+(F.Y(p.u)-y)**2; if (d<bd){ bd = d; b = p; } }); hp = b; draw();
          if (b) api.tip(`<b>margem γ = ${nf(b.g,3)}</b><br>limite (R/γ)² = ${nf(b.b,0)}<br>atualizações = ${b.u} (${nf(100*b.u/b.b,1)}% do limite)`, x, y); else api.untip(); });
        return {};
      }}
  ],
  cards:{
    oque:'Classificador binário linear com <b>uma única unidade de limiar</b>: soma ponderada das entradas, função degrau e uma regra de aprendizado que corrige os pesos somente quando erra.',
    intuicao:'Cada erro empurra a fronteira na direção certa: o exemplo mal classificado é somado (ou subtraído) ao vetor de pesos, que gira até deixar todos os pontos do lado correto.',
    quando:'Hoje, como fundamento: é o neurônio de todas as redes. Na prática, ainda serve como classificador online muito barato (perceptron médio e votado em texto esparso) e como base de modelos de margem.',
    limite:'Só separa classes <b>linearmente separáveis</b>; com ruído ou sobreposição nunca converge (a reta oscila). Não produz probabilidades e o degrau não é diferenciável, o que impede a retropropagação.',
    custo:'d + 1 parâmetros. Cada passo custa O(d); com margem γ, no máximo (R/γ)² atualizações. O Mark I Perceptron (1958) implementava isso em hardware, com uma retina de 20 × 20 fotocélulas e pesos em potenciômetros.'
  },
  refs:[
    {k:'paper', t:'Rosenblatt, F. (1958). The perceptron: a probabilistic model for information storage and organization in the brain. Psychological Review, 65(6), 386–408.', u:'https://doi.org/10.1037/h0042519'},
    {k:'paper', t:'Block, H. D. (1962). The perceptron: a model for brain functioning. I. Reviews of Modern Physics, 34(1), 123–135.', u:'https://doi.org/10.1103/RevModPhys.34.123'},
    {k:'paper', t:'Novikoff, A. B. J. (1962). On convergence proofs on perceptrons. Symposium on the Mathematical Theory of Automata, 12, 615–622. Polytechnic Institute of Brooklyn.'},
    {k:'paper', t:'Minsky, M.; Papert, S. (1969). Perceptrons: an introduction to computational geometry. Cambridge, MA: MIT Press.'},
    {k:'paper', t:'Freund, Y.; Schapire, R. E. (1999). Large margin classification using the perceptron algorithm. Machine Learning, 37(3), 277–296.', u:'https://doi.org/10.1023/A:1007662407062'}
  ],
  books:[['goodfellow','Cap. 6 — Deep Feedforward Networks (6.1 Example: Learning XOR)'],['bishop','Cap. 5 — Single-layer Networks: Classification'],['geron','Cap. 10 — Introduction to Artificial Neural Networks with Keras'],['murphy1','Cap. 13 — Neural Networks for Tabular Data']]
});
})();
