/* =====================================================================
   Deep Learning Models Atlas — motor (engine.js)
   Autoria: Gabriel Groehs. Mesma essência de architecture_ai.html, agora
   com o "laboratório do modelo" da defesa: cada passo acende, na mesma cor,
   a peça do diagrama técnico, o termo da fórmula e o resultado.

   ---------------------------------------------------------------------
   COMO REGISTRAR UM MODELO  (arquivos src/models/*.js)
   ---------------------------------------------------------------------
   DL.model({
     id:'lstm', name:'LSTM', full:'Long Short-Term Memory', year:1997,
     authors:'Hochreiter & Schmidhuber', venue:'Neural Computation',
     fam:'rnn', tipo:'sup', apps:['ts','nlp','audio'], parent:'rnn',
     summary:'uma frase executiva',
     vb:'0 0 960 440',                      // viewBox do diagrama (padrão)
     diagram:D=>`...svg...`,                 // usa as primitivas D.* (abaixo)
     legend:['box','op','ten','edge','grad'],// itens da legenda do diagrama (opcional)
     steps:[{t:'Entrada', d:'x_t e h_{t-1}', cap:'texto do passo (HTML)',
             sym:[['\\sigma','sigmoide: comprime em (0,1)']],   // símbolos do passo
             ex:'f_t=\\sigma(0{,}8)\\approx0{,}69', ms:4200}],  // exemplo numérico (opcional)
     fm:[{n:1, tex:'f_t=\\sigma(W_f[h_{t-1},x_t]+b_f)', lbl:'porta de esquecimento', hot:[1,3]}],
     charts:[{name:'Gradiente', prov:'calc'|'sim'|'paper', note:'fonte/explicação (HTML)', fn:api=>ctrl}],
     cards:{oque, intuicao, quando, limite, custo},
     refs:[{k:'paper'|'read'|'soft', t:'citação ABNT/APA', u:'https://doi.org/...'}],
     books:[['goodfellow','Cap. 10 — Sequence Modeling'], ...],
     tick:(t,k,svg)=>{},   onStep:(k,svg)=>{}   // animações próprias (opcional)
   });

   Primitivas do diagrama (todas devolvem string SVG). Opções comuns:
     s   = passo em que a peça aparece (0..)     n = cor/número do passo (padrão s)
     hot = passos em que a peça acende (padrão [n]; textos: [])
   D.box({x,y,w,h,t,sub,n,c:'dark|soft|gold|ghost',fs})   caixa com selo numerado (se n for dado)
   D.op({x,y,r,t})                                         operador circular (×, +, σ, ⊙…)
   D.edge(pts,{curve,vert,dash,thick,grad,noarrow,flow,label,lx,ly,r})  seta com traço que se desenha e partículas
   D.txt(x,y,t,{c:'t1|t2|tm|tmb|tk|tx',a,size,fill,w,rot})
   D.sb(base,sub,sup)                                      subscrito/sobrescrito para textos SVG
   D.tensor({x,y,w,h,d,label,dims,slices})                 paralelepípedo isométrico (tensor)
   D.maps({x,y,w,h,k,off,label,dims})                      pilha de mapas de características
   D.grid({x,y,rows,cols,cell,gap,vals,nums,neutral,colf,frame}) matriz/imagem/atenção
   D.scan({x0,y0,dx,dy,nx,ny,w,h,ms})                      janela que varre uma grade (quando acesa)
   D.vec({x,y,len,cell,vals,dir:'v'|'h'})                  vetor
   D.layer({id,x,y,count,gap,r,label,dots,vals})           coluna de neurônios (registra D.L[id])
   D.dense(idA,idB,{grad,every})                           conexões todos-com-todos
   D.plate({x,y,w,h,label,c:'navy',dash,rep})              placa/grupo com aba de título
   D.brace({x1,x2,y,up,label}) | D.brace({y1,y2,x,left,label}) chave de anotação
   D.tokens({id,x,y,words,w,h,gap,mask:[i]})              fichas de tokens (registra D.L[id])
   D.bars({x,y,w,h,vals,max,gap,cols,labels})              mini barras que crescem
   D.curve(d,{col,c:'thin|dash'})                          curva que se desenha
   D.arc(p,q,{bend,op,w})                                  arco (atenção) entre dois pontos
   D.call({x,y,tx,ty,t})                                   chamada com linha-guia
   D.raw(str)
   ===================================================================== */
(function(){
'use strict';
const DL = window.DL = window.DL || {};
DL.models = DL.models || []; DL.byId = DL.byId || {}; DL.books = DL.books || {};
DL.model = def => { DL.models.push(def); DL.byId[def.id] = def; };

const $ = (s,r=document)=>r.querySelector(s), $$ = (s,r=document)=>[...r.querySelectorAll(s)];
const esc = s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]nofx/.test(location.search);
const HUES = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const hue = n => HUES[((n%8)+8)%8];
const f1 = v => Math.round(v*10)/10;
const clamp = (v,a=0,b=1)=>Math.max(a,Math.min(b,v));
DL.hue = hue; DL.esc = esc; DL.STILL = STILL;

DL.FAMS = [
  {k:'ff', n:'I', t:'Redes feedforward', c:'#34495e'},
  {k:'cnn', n:'II', t:'Redes convolucionais', c:'#2f6db5'},
  {k:'rnn', n:'III', t:'Redes recorrentes e embeddings', c:'#0f9d8a'},
  {k:'tf', n:'IV', t:'Atenção e Transformers', c:'#7a5bd6'},
  {k:'gen', n:'V', t:'Modelos generativos', c:'#c2416b'},
  {k:'gnn', n:'VI', t:'Redes neurais em grafos', c:'#a07a1f'},
  {k:'ts', n:'VII', t:'Séries temporais profundas', c:'#2a8bb0'},
  {k:'rl', n:'VIII', t:'Aprendizado por reforço profundo', c:'#d9822b'},
  {k:'fr', n:'IX', t:'Fronteira: SSMs e esparsidade', c:'#4b55b8'}
];
DL.TIPOS = [
  {k:'sup', t:'Supervisionado (discriminativo)'},
  {k:'rep', t:'Representação não supervisionada'},
  {k:'ssl', t:'Auto-supervisionado e pré-treino'},
  {k:'gen', t:'Generativo'},
  {k:'rl', t:'Reforço'}
];
DL.APPS = [
  {k:'tab', t:'Fundamentos e dados tabulares'},
  {k:'vis', t:'Visão computacional'},
  {k:'nlp', t:'Linguagem natural'},
  {k:'ts', t:'Séries temporais e sinais'},
  {k:'audio', t:'Áudio e fala'},
  {k:'mm', t:'Multimodal'},
  {k:'graph', t:'Grafos e redes'},
  {k:'ctrl', t:'Controle, jogos e decisão'},
  {k:'gen', t:'Geração de conteúdo'}
];
const famOf = k => DL.FAMS.find(f=>f.k===k) || DL.FAMS[0];
const tipoOf = k => DL.TIPOS.find(f=>f.k===k) || {k, t:k};
const appOf = k => DL.APPS.find(f=>f.k===k) || {k, t:k};

/* =====================================================================
   PRIMITIVAS DO DIAGRAMA
   ===================================================================== */
function mkD(){
  const L = {};
  const D = {L, hue};
  const nOf = o => o.n!==undefined ? o.n : (o.s||0);
  const dat = (o, defHot) => {
    const s = o.s||0, n = nOf(o);
    const hot = o.hot!==undefined ? o.hot : (defHot===undefined ? [n] : defHot);
    return `data-s="${s}" data-h="${[].concat(hot==null?[]:hot).join(' ')}" style="--bc:${hue(n)}${o.style?';'+o.style:''}"`;
  };
  D.dat = dat;
  D.sb = (b, sub, sup) => `${b}${sub!=null&&sub!==''?`<tspan dy="3.6" font-size="74%">${sub}</tspan><tspan dy="-3.6">​</tspan>`:''}${sup!=null&&sup!==''?`<tspan dy="-5" font-size="70%">${sup}</tspan><tspan dy="5">​</tspan>`:''}`;
  D.raw = s => s;
  D.box = o => {
    const {x,y,w,h,t='',sub,c='',rx=8} = o, cx = x+w/2, n = nOf(o), fs = o.fs||(o.m?19:14);
    const tc = o.m ? 't1 tx' : 't1';
    const tx = sub!=null
      ? `<text class="${tc}" x="${cx}" y="${y+h/2-(o.m?1:2.5)}" text-anchor="middle" style="font-size:${fs}px">${t}</text><text class="t2" x="${cx}" y="${y+h/2+(o.m?14:11.5)}" text-anchor="middle"${o.fs2?` style="font-size:${o.fs2}px"`:''}>${sub}</text>`
      : `<text class="${tc}" x="${cx}" y="${y+h/2+(o.m?6:4.6)}" text-anchor="middle" style="font-size:${fs}px">${t}</text>`;
    const badge = (o.n===undefined || o.badge===false) ? '' : `<circle class="nbg" cx="${x+3}" cy="${y+3}" r="8.6"/><text class="nbt" x="${x+3}" y="${y+6.4}" text-anchor="middle">${n+1}</text>`;
    return `<g class="bx ${c}" ${dat(o)}${o.id?` id="${o.id}"`:''}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>${tx}${badge}</g>`;
  };
  D.op = o => {
    const {x,y,r=13,t,c=''} = o;
    return `<g class="bx ${c}" ${dat(o)}${o.id?` id="${o.id}"`:''}><circle cx="${x}" cy="${y}" r="${r}"/><text class="t1" x="${x}" y="${y+(o.dy!=null?o.dy:4.8)}" text-anchor="middle" style="font-size:${o.fs||(r>14?16:14)}px">${t}</text></g>`;
  };
  function roundPath(pts, r){
    if (pts.length<3 || !r) return 'M'+pts.map(p=>f1(p[0])+' '+f1(p[1])).join(' L');
    let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
    for (let i=1;i<pts.length-1;i++){
      const [px,py]=pts[i-1],[cx,cy]=pts[i],[nx,ny]=pts[i+1];
      const l1=Math.hypot(cx-px,cy-py), l2=Math.hypot(nx-cx,ny-cy), rr=Math.min(r,l1/2,l2/2);
      const ax=cx-(cx-px)/l1*rr, ay=cy-(cy-py)/l1*rr, bx=cx+(nx-cx)/l2*rr, by=cy+(ny-cy)/l2*rr;
      d += ` L${f1(ax)} ${f1(ay)} Q${cx} ${cy} ${f1(bx)} ${f1(by)}`;
    }
    const e = pts[pts.length-1];
    return d + ` L${f1(e[0])} ${f1(e[1])}`;
  }
  D.edge = (pts, o={}) => {
    const n = nOf(o);
    let d, ax, ay, bx, by;
    if (o.curve && pts.length===2){
      const [p,q] = pts, k = o.curve===true ? .5 : o.curve;
      if (o.vert){ const my = p[1]+(q[1]-p[1])*k; d=`M${p[0]} ${p[1]} C${p[0]} ${f1(my)} ${q[0]} ${f1(my)} ${q[0]} ${q[1]}`; ax=q[0]; ay=my; }
      else { const mx = p[0]+(q[0]-p[0])*k; d=`M${p[0]} ${p[1]} C${f1(mx)} ${p[1]} ${f1(mx)} ${q[1]} ${q[0]} ${q[1]}`; ax=mx; ay=q[1]; }
      bx=q[0]; by=q[1];
      if (Math.hypot(bx-ax,by-ay)<1){ ax=p[0]; ay=p[1]; }
    } else {
      d = roundPath(pts, o.r!==undefined?o.r:7);
      [ax,ay] = pts[pts.length-2]; [bx,by] = pts[pts.length-1];
    }
    const a = Math.atan2(by-ay,bx-ax), Lh = o.thick?10:8.2, W = o.thick?5:4;
    const ah = o.noarrow ? '' : `<polygon class="ah" points="${bx},${by} ${f1(bx-Lh*Math.cos(a)+W*Math.sin(a))},${f1(by-Lh*Math.sin(a)-W*Math.cos(a))} ${f1(bx-Lh*Math.cos(a)-W*Math.sin(a))},${f1(by-Lh*Math.sin(a)+W*Math.cos(a))}"/>`;
    let lab = '';
    if (o.label){
      let lx = o.lx, ly = o.ly;
      if (lx==null){ const m = pts[Math.floor((pts.length-1)/2)], m2 = pts[Math.floor((pts.length-1)/2)+1]||m; lx=(m[0]+m2[0])/2; ly=(m[1]+m2[1])/2-6; }
      lab = `<text class="el" x="${lx}" y="${ly}" text-anchor="${o.la||'middle'}">${o.label}</text>`;
    }
    const np = o.flow===false ? 0 : (o.flow||1);
    const pts_ = Array.from({length:np},()=>'<circle class="pt" r="3.6"/>').join('');
    const cls = 'ed'+(o.dash?' dsh':'')+(o.thick?' thick':'')+(o.grad?' grad':'');
    return `<g class="${cls}" ${dat(o)}${o.rev?' data-rev="1"':''}><path class="ln" pathLength="1" d="${d}"/>${ah}${pts_}${lab}</g>`;
  };
  D.txt = (x,y,t,o={}) => {
    const st = (o.size?`font-size:${o.size}px;`:'')+(o.w?`font-weight:${o.w};`:'')+(o.fill?`fill:${o.fill};`:'');
    const oo = Object.assign({}, o, {style:(o.style||'')+st});
    const el = `<text class="${o.c||'t2'} lbl"${o.id?` id="${o.id}"`:''} x="${x}" y="${y}" text-anchor="${o.a||'middle'}" ${dat(oo,[])}>${t}</text>`;
    return o.rot ? `<g transform="rotate(${o.rot} ${x} ${y})">${el}</g>` : el;
  };
  D.tensor = o => {
    const {x,y,w,h} = o, d = o.d!=null?o.d:16, dx = d, dy = -d*.62;
    let sl = '';
    for (let i=1;i<(o.slices||0);i++){ const f=i/o.slices; sl += `<path class="sl" d="M${f1(x+dx*f)} ${f1(y+dy*f)} L${f1(x+w+dx*f)} ${f1(y+dy*f)} L${f1(x+w+dx*f)} ${f1(y+h+dy*f)}"/>`; }
    const cx = x+w/2+dx/2;
    const lab = (o.label?`<text class="t1" x="${cx}" y="${y+h+(o.ly||17)}" text-anchor="middle" style="font-size:${o.fs||12}px">${o.label}</text>`:'')
              + (o.dims?`<text class="dims" x="${cx}" y="${y+h+(o.ly||17)+(o.label?13:0)}" text-anchor="middle">${o.dims}</text>`:'');
    const badge = o.n===undefined||o.badge===false ? '' : `<circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${nOf(o)+1}</text>`;
    return `<g class="ten ${o.c||''}" ${dat(o)}${o.id?` id="${o.id}"`:''}><polygon class="tp" points="${x},${y} ${f1(x+dx)},${f1(y+dy)} ${f1(x+w+dx)},${f1(y+dy)} ${x+w},${y}"/><polygon class="sd" points="${x+w},${y} ${f1(x+w+dx)},${f1(y+dy)} ${f1(x+w+dx)},${f1(y+h+dy)} ${x+w},${y+h}"/><rect class="f" x="${x}" y="${y}" width="${w}" height="${h}"/>${sl}${o.inner||''}${lab}${badge}</g>`;
  };
  D.maps = o => {
    const {x,y,w,h} = o, k = o.k||4, off = o.off!=null?o.off:7;
    let r = '';
    for (let i=0;i<k;i++){ const ox=x+i*off, oy=y+i*off*.8; r += `<rect class="${i===k-1?'f':'tp'}" x="${f1(ox)}" y="${f1(oy)}" width="${w}" height="${h}" rx="1.5"/>`; }
    const fx = x+(k-1)*off, fy = y+(k-1)*off*.8;
    const cx = (x+fx+w)/2;
    const lab = (o.label?`<text class="t1" x="${cx}" y="${fy+h+(o.ly||16)}" text-anchor="middle" style="font-size:${o.fs||12}px">${o.label}</text>`:'')
              + (o.dims?`<text class="dims" x="${cx}" y="${fy+h+(o.ly||16)+(o.label?13:0)}" text-anchor="middle">${o.dims}</text>`:'');
    const badge = o.n===undefined||o.badge===false ? '' : `<circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${nOf(o)+1}</text>`;
    return `<g class="ten ${o.c||''}" ${dat(o)}${o.id?` id="${o.id}"`:''}>${r}${o.inner||''}${lab}${badge}</g>`;
  };
  D.grid = o => {
    const {x,y,rows,cols} = o, cell = o.cell||12, gap = o.gap!=null?o.gap:1;
    let r = '';
    for (let i=0;i<rows;i++) for (let j=0;j<cols;j++){
      const v = typeof o.vals==='function' ? o.vals(i,j) : (o.vals ? (Array.isArray(o.vals[0]) ? o.vals[i][j] : o.vals[i*cols+j]) : .5);
      const cx = x+j*(cell+gap), cy = y+i*(cell+gap);
      const fill = o.colf ? o.colf(v,i,j) : (o.neutral ? '#1d2836' : 'var(--bc)');
      const op = o.opf ? o.opf(v,i,j) : (o.neutral ? clamp(v) : .07+.86*clamp(v));
      r += `<rect class="gc" x="${f1(cx)}" y="${f1(cy)}" width="${cell}" height="${cell}" rx="${o.rx!=null?o.rx:1.6}" fill="${fill}" fill-opacity="${f1(op*100)/100}"/>`;
      if (o.nums) r += `<text class="gv" x="${f1(cx+cell/2)}" y="${f1(cy+cell/2+3)}" text-anchor="middle"${(o.neutral?v:op)>.55?' style="fill:#fff"':''}>${o.fmt?o.fmt(v,i,j):v}</text>`;
    }
    const W = cols*(cell+gap)-gap, H = rows*(cell+gap)-gap;
    const fr = o.frame===false ? '' : `<rect class="gf" x="${x-2}" y="${y-2}" width="${W+4}" height="${H+4}" rx="3"/>`;
    const lab = (o.label?`<text class="t1" x="${x+W/2}" y="${y+H+(o.ly||17)}" text-anchor="middle" style="font-size:${o.fs||12}px">${o.label}</text>`:'')
              + (o.dims?`<text class="tm" x="${x+W/2}" y="${y+H+(o.ly||17)+(o.label?13:0)}" text-anchor="middle">${o.dims}</text>`:'');
    const badge = o.n===undefined||o.badge===false ? '' : `<circle class="nbg" cx="${x-2}" cy="${y-2}" r="8.6"/><text class="nbt" x="${x-2}" y="${y+1.4}" text-anchor="middle">${nOf(o)+1}</text>`;
    return `<g class="grd ${o.c||''}" ${dat(o)}${o.id?` id="${o.id}"`:''}>${fr}${r}${lab}${badge}</g>`;
  };
  D.scan = o => `<rect class="scan" x="${o.x0}" y="${o.y0}" width="${o.w}" height="${o.h}" rx="2" data-scan="${o.x0} ${o.y0} ${o.dx} ${o.dy} ${o.nx} ${o.ny} ${o.ms||420}" ${dat(o)}/>`;
  D.vec = o => D.grid(Object.assign({}, o, o.dir==='h' ? {rows:1, cols:o.len} : {rows:o.len, cols:1}));
  D.layer = o => {
    const {x,y} = o, count = o.count||4, gap = o.gap||26, r = o.r||9;
    const pts = [];
    const tot = (count-1)*gap + (o.dots?gap*.6:0);
    let yy = y - tot/2, out = '';
    for (let i=0;i<count;i++){
      if (o.dots && i===count-1){ out += `<g class="dots"><circle class="dots" cx="${x}" cy="${f1(yy+gap*.05)}" r="1.6"/><circle class="dots" cx="${x}" cy="${f1(yy+gap*.3)}" r="1.6"/><circle class="dots" cx="${x}" cy="${f1(yy+gap*.55)}" r="1.6"/></g>`; yy += gap*.6+gap*.35; }
      pts.push([x, yy]);
      const fill = o.vals ? ` style="fill:color-mix(in srgb,var(--bc) ${Math.round(clamp(o.vals[i])*70)}%,#fff)"` : '';
      out += `<circle cx="${x}" cy="${f1(yy)}" r="${r}" style="--j:${i}"${fill}/>`;
      yy += gap;
    }
    if (o.id) L[o.id] = {pts, r};
    const lab = (o.label?`<text class="t1" x="${x}" y="${f1(pts[pts.length-1][1]+r+(o.ly||18))}" text-anchor="middle" style="font-size:${o.fs||12}px">${o.label}</text>`:'')
              + (o.sub?`<text class="tm" x="${x}" y="${f1(pts[pts.length-1][1]+r+(o.ly||18)+13)}" text-anchor="middle">${o.sub}</text>`:'');
    const badge = o.n===undefined||o.badge===false ? '' : `<circle class="nbg" cx="${x}" cy="${f1(pts[0][1]-r-12)}" r="8.6"/><text class="nbt" x="${x}" y="${f1(pts[0][1]-r-8.6)}" text-anchor="middle">${nOf(o)+1}</text>`;
    return `<g class="nu" ${dat(o)}>${out.replace(/<circle cx/g,'<circle cx')}${lab}${badge}</g>`.replace('<g class="nu"', '<g class="nu"');
  };
  D.dense = (a, b, o={}) => {
    const A = L[a], B = L[b]; if (!A||!B) return '';
    let r = '';
    A.pts.forEach((p,i)=>B.pts.forEach((q,j)=>{ if (o.every && (i+j)%o.every) return; r += `<line x1="${p[0]+A.r}" y1="${p[1]}" x2="${q[0]-B.r}" y2="${q[1]}"/>`; }));
    return `<g class="dn ${o.grad?'grad':''}" ${dat(o)}>${r}</g>`;
  };
  D.plate = o => {
    const {x,y,w,h,label=''} = o, tw = o.tw || (label.length*7.1+20);
    const rep = o.rep ? `<text class="tk" x="${x+w-12}" y="${y+18}" text-anchor="end" style="font-size:12px;fill:#5f6b78">${o.rep}</text>` : '';
    return `<g class="plate ${o.c||''} ${o.dash?'dash':''}" ${dat(o,[])}><rect class="pf" x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx||12}"/>${label?`<rect class="ph" x="${x+14}" y="${y-10}" width="${tw}" height="20" rx="2"/><text x="${x+24}" y="${y+4}">${label}</text>`:''}${rep}</g>`;
  };
  D.brace = o => {
    const q = o.q||8;
    let d, tx, ty, a = 'middle';
    if (o.x1!=null){
      const {x1,x2,y} = o, xm = (x1+x2)/2, s = o.up ? -1 : 1;
      d = `M${x1} ${y} Q${x1} ${y+s*q} ${x1+q} ${y+s*q} L${xm-q} ${y+s*q} Q${xm} ${y+s*q} ${xm} ${y+s*2*q} Q${xm} ${y+s*q} ${xm+q} ${y+s*q} L${x2-q} ${y+s*q} Q${x2} ${y+s*q} ${x2} ${y}`;
      tx = xm; ty = o.up ? y-2*q-6 : y+2*q+13;
    } else {
      const {y1,y2,x} = o, ym = (y1+y2)/2, s = o.left ? -1 : 1;
      d = `M${x} ${y1} Q${x+s*q} ${y1} ${x+s*q} ${y1+q} L${x+s*q} ${ym-q} Q${x+s*q} ${ym} ${x+s*2*q} ${ym} Q${x+s*q} ${ym} ${x+s*q} ${ym+q} L${x+s*q} ${y2-q} Q${x+s*q} ${y2} ${x} ${y2}`;
      tx = o.left ? x-2*q-5 : x+2*q+5; ty = ym+4; a = o.left ? 'end' : 'start';
    }
    return `<g class="lbl" ${dat(o)}><path class="brc" d="${d}"/>${o.label?`<text class="${o.c||'t2'}" x="${tx}" y="${ty}" text-anchor="${a}">${o.label}</text>`:''}</g>`;
  };
  D.tokens = o => {
    const {x,y,words} = o, w = o.w||54, h = o.h||24, gap = o.gap!=null?o.gap:6, mask = o.mask||[];
    const pts = []; let r = '';
    words.forEach((t,i)=>{
      const xx = o.dir==='v' ? x : x+i*(w+gap), yy = o.dir==='v' ? y+i*(h+gap) : y;
      pts.push([xx+w/2, yy+h/2]);
      const hh = o.hotf ? o.hotf(i) : null;
      const oo = Object.assign({}, o, hh!=null?{hot:hh}:{} , {style:`transition-delay:${i*45}ms`});
      r += `<g class="tok ${mask.includes(i)?'mask':''}" ${dat(oo)}><rect x="${xx}" y="${yy}" width="${w}" height="${h}" rx="5"/><text x="${xx+w/2}" y="${yy+h/2+4}" text-anchor="middle">${t}</text></g>`;
    });
    if (o.id) L[o.id] = {pts, w, h};
    return r;
  };
  D.bars = o => {
    const {x,y,w,h,vals} = o, max = o.max||Math.max(...vals,1e-9), gap = o.gap!=null?o.gap:3, n = vals.length;
    const bw = (w-gap*(n-1))/n; let r = '';
    vals.forEach((v,i)=>{
      const bh = Math.max(1, h*clamp(v/max)), bx = x+i*(bw+gap);
      const fill = o.cols ? o.cols(i,v) : 'var(--bc)';
      const oo = Object.assign({}, o, {style:`transition-delay:${i*55}ms`});
      r += `<rect class="gr" x="${f1(bx)}" y="${f1(y+h-bh)}" width="${f1(bw)}" height="${f1(bh)}" rx="2" fill="${fill}" fill-opacity="${o.op||.85}" ${dat(oo)}/>`;
      if (o.labels) r += D.txt(f1(bx+bw/2), y+h+12, o.labels[i], {s:o.s, n:o.n, c:'tm', size:o.lsize||9.5});
      if (o.vlabels) r += D.txt(f1(bx+bw/2), f1(y+h-bh-4), o.vlabels[i], {s:o.s, n:o.n, c:'tm', size:9});
    });
    return r;
  };
  D.curve = (d, o={}) => `<path class="cv ${o.c||''}" pathLength="1" d="${d}" stroke="${o.col||hue(nOf(o))}" ${dat(o,[])}${o.op!=null?` stroke-opacity="${o.op}"`:''}${o.w?` stroke-width="${o.w}"`:''}/>`;
  D.arc = (p, q, o={}) => {
    const bend = o.bend!=null ? o.bend : -40;
    const mx = (p[0]+q[0])/2, my = Math.min(p[1],q[1]) + bend;
    return `<path class="cv thin" pathLength="1" d="M${p[0]} ${p[1]} Q${f1(mx)} ${f1(my)} ${q[0]} ${q[1]}" stroke="${o.col||hue(nOf(o))}" stroke-opacity="${o.op!=null?o.op:.8}" ${dat(Object.assign({}, o, o.w?{style:(o.style?o.style+';':'')+`stroke-width:${o.w}px`}:{}),[])}/>`;
  };
  D.call = o => `<g class="lbl" ${dat(o,[])}><path d="M${o.x} ${o.y} L${o.tx} ${o.ty}" stroke="#9aa7b5" stroke-width="1" stroke-dasharray="2 2" fill="none"/><circle cx="${o.x}" cy="${o.y}" r="2.4" fill="#9aa7b5"/><text class="${o.c||'t2'}" x="${o.tx+(o.a==='end'?-4:4)}" y="${o.ty+4}" text-anchor="${o.a||'start'}">${o.t}</text></g>`;
  return D;
}
DL.mkD = mkD;

const SVG_DEFS = `<defs><linearGradient id="gBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#edf2f7"/></linearGradient><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#9fb1c4" stroke-width="1"/></pattern></defs>`;

/* =====================================================================
   UTILITÁRIOS NUMÉRICOS
   ===================================================================== */
const NF = {};
const nf = (v, d=1) => { const k = d; if (!NF[k]) NF[k] = new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d, maximumFractionDigits:d}); return NF[k].format(v); };
function rng(seed){ let s = seed>>>0; return ()=>{ s = (s*1664525 + 1013904223)>>>0; return s/4294967296; }; }
function gauss(r){ return Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r()); }
const ease = t => 1-Math.pow(1-clamp(t),3);
const easeIO = t => { t = clamp(t); return t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; };
const lerp = (a,b,t)=>a+(b-a)*t;
function niceTicks(a, b, n=5){
  const span = b-a; if (!(span>0)) return [a];
  const raw = span/n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const st = [1,2,2.5,5,10].map(m=>m*mag).find(s=>span/s<=n) || mag*10;
  const t0 = Math.ceil(a/st-1e-9)*st, out = [];
  for (let v=t0; v<=b+st*1e-6; v+=st) out.push(Math.abs(v)<st*1e-9?0:+v.toPrecision(12));
  return out;
}
DL.util = {nf, rng, gauss, ease, easeIO, lerp, clamp, niceTicks, esc, hue};

/* =====================================================================
   GRÁFICOS DE RESULTADO (canvas)
   ===================================================================== */
const TOK = {t1:'#15202c', t2:'#5f6b78', t3:'#8a96a3', grid:'#e8ecf1', axis:'#c3ccd6', surf:'#ffffff'};
const SER = ['#2f6db5','#e0891f','#0f9d8a','#7a5bd6','#c2416b','#5f6b78'];
DL.SER = SER; DL.TOK = TOK;
const CH = {ctrl:null, loops:[], api:null, table:null};

function chartApi(){
  const body = $('#resBody'), cv = $('#resCanvas'), tip = $('#ctip');
  const rect = body.getBoundingClientRect();
  const dpr = Math.min(2.5, window.devicePixelRatio||1);
  const W = Math.max(200, Math.round(rect.width)), H = Math.max(160, Math.round(rect.height));
  cv.width = W*dpr; cv.height = H*dpr;
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0);
  const t0 = performance.now();
  const api = {W, H, ctx, dpr, TOK, SER, nf, rng, gauss, ease, easeIO, lerp, clamp, STILL, niceTicks,
    now: ()=>performance.now()-t0,
    loop(fn){ CH.loops.push(fn); },
    clear(){ ctx.clearRect(0,0,W,H); },
    font(sz=11, wt=500, fam='"Source Sans 3", system-ui, sans-serif'){ ctx.font = `${wt} ${sz}px ${fam}`; },
    text(s, x, y, o={}){ ctx.save(); api.font(o.size||11, o.weight||500, o.mono?'"Source Code Pro", monospace':undefined); ctx.fillStyle = o.col||TOK.t2; ctx.textAlign = o.align||'left'; ctx.textBaseline = o.base||'alphabetic'; if (o.rot){ ctx.translate(x,y); ctx.rotate(o.rot); ctx.fillText(s,0,0);} else ctx.fillText(s, x, y); ctx.restore(); },
    tip(html, px, py){ tip.innerHTML = html; tip.classList.add('on'); const tw = tip.offsetWidth, th = tip.offsetHeight; let x = px+14, y = py-th-8; if (x+tw>W) x = px-tw-14; if (y<0) y = py+14; tip.style.left = x+'px'; tip.style.top = y+'px'; },
    untip(){ tip.classList.remove('on'); },
    hover(fn){ body.onmousemove = e=>{ const r = body.getBoundingClientRect(); fn(e.clientX-r.left, e.clientY-r.top); }; body.onmouseleave = ()=>{ api.untip(); fn(null,null); }; },
    legend(items){ $('#resLegend').innerHTML = (items||[]).map(it=>`<span><i class="${it.type==='ln'?'ln':it.type==='dt'?'dt':''}" style="background:${it.type==='dash'?`repeating-linear-gradient(90deg,${it.col} 0 4px,transparent 4px 7px)`:it.col};${it.type==='dash'?'height:2px;width:16px':''}"></i>${esc(it.name)}</span>`).join(''); },
    table(head, rows){ CH.table = {head, rows}; $('#tblBtn').style.display = ''; },
    frame(o){
      const pad = {l:o.l!=null?o.l:46, r:o.r!=null?o.r:14, t:o.t!=null?o.t:12, b:o.b!=null?o.b:34};
      const x0 = pad.l, x1 = W-pad.r, y0 = pad.t, y1 = H-pad.b;
      const L10 = Math.log10;
      const X = o.xlog ? v=>x0+(L10(v)-L10(o.xmin))/(L10(o.xmax)-L10(o.xmin))*(x1-x0) : v=>x0+(v-o.xmin)/(o.xmax-o.xmin)*(x1-x0);
      const Y = o.ylog ? v=>y1-(L10(v)-L10(o.ymin))/(L10(o.ymax)-L10(o.ymin))*(y1-y0) : v=>y1-(v-o.ymin)/(o.ymax-o.ymin)*(y1-y0);
      const IX = px => o.xlog ? Math.pow(10, L10(o.xmin)+(px-x0)/(x1-x0)*(L10(o.xmax)-L10(o.xmin))) : o.xmin+(px-x0)/(x1-x0)*(o.xmax-o.xmin);
      const logT = (a,b)=>{ const r=[]; for (let e=Math.ceil(L10(a)-1e-9); e<=L10(b)+1e-9; e++) r.push(Math.pow(10,e)); return r; };
      const xt = o.xt || (o.xlog ? logT(o.xmin,o.xmax) : niceTicks(o.xmin,o.xmax,o.nx||6));
      const yt = o.yt || (o.ylog ? logT(o.ymin,o.ymax) : niceTicks(o.ymin,o.ymax,o.ny||5));
      const xf = o.xf || (v=>String(v).replace('.',',')), yf = o.yf || (v=>String(v).replace('.',','));
      const draw = ()=>{
        ctx.save(); ctx.lineWidth = 1;
        if (o.grid!==false){ ctx.strokeStyle = TOK.grid; yt.forEach(v=>{ const y = Math.round(Y(v))+.5; ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(x1,y); ctx.stroke(); }); }
        if (o.xgrid){ ctx.strokeStyle = TOK.grid; xt.forEach(v=>{ const x = Math.round(X(v))+.5; ctx.beginPath(); ctx.moveTo(x,y0); ctx.lineTo(x,y1); ctx.stroke(); }); }
        ctx.strokeStyle = TOK.axis; ctx.beginPath(); ctx.moveTo(x0, Math.round(y1)+.5); ctx.lineTo(x1, Math.round(y1)+.5); ctx.stroke();
        if (o.yaxis){ ctx.beginPath(); ctx.moveTo(Math.round(x0)+.5,y0); ctx.lineTo(Math.round(x0)+.5,y1); ctx.stroke(); }
        api.font(10.5, 500); ctx.fillStyle = TOK.t2; ctx.textBaseline = 'middle';
        if (o.yticks!==false){ ctx.textAlign = 'right'; yt.forEach(v=>ctx.fillText(yf(v), x0-6, Y(v))); }
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        if (o.xticks!==false) xt.forEach(v=>ctx.fillText(xf(v), X(v), y1+5));
        if (o.xl){ api.font(11, 600); ctx.fillStyle = TOK.t2; ctx.textBaseline = 'alphabetic'; ctx.fillText(o.xl, (x0+x1)/2, H-3); }
        if (o.yl){ ctx.save(); ctx.translate(11, (y0+y1)/2); ctx.rotate(-Math.PI/2); api.font(11, 600); ctx.fillStyle = TOK.t2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.yl, 0, 0); ctx.restore(); }
        ctx.restore();
      };
      return {X, Y, IX, x0, x1, y0, y1, draw, xt, yt, o};
    },
    line(F, pts, o={}){
      if (pts.length<2) return;
      const prog = o.prog!=null ? o.prog : 1, n = pts.length, last = Math.max(1, Math.floor((n-1)*prog));
      ctx.save(); ctx.beginPath(); ctx.lineWidth = o.w||2; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = o.col||SER[0];
      if (o.dash) ctx.setLineDash(o.dash);
      ctx.globalAlpha = o.alpha!=null?o.alpha:1;
      for (let i=0;i<=last;i++){ const x = F.X(pts[i][0]), y = F.Y(pts[i][1]); i?ctx.lineTo(x,y):ctx.moveTo(x,y); }
      const fr = (n-1)*prog - last;
      if (fr>0 && last<n-1){ const a = pts[last], b = pts[last+1]; ctx.lineTo(F.X(lerp(a[0],b[0],fr)), F.Y(lerp(a[1],b[1],fr))); }
      ctx.stroke();
      if (o.area){ ctx.lineTo(F.X(pts[Math.min(n-1,last)][0]), F.y1); ctx.lineTo(F.X(pts[0][0]), F.y1); ctx.closePath(); ctx.globalAlpha = .1; ctx.fillStyle = o.col||SER[0]; ctx.fill(); }
      ctx.restore();
    },
    dot(x, y, r, col){ ctx.save(); ctx.beginPath(); ctx.arc(x,y,r+2,0,7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fillStyle = col; ctx.fill(); ctx.restore(); },
    rbar(x, y, w, h, col, horiz){ // barra com ponta arredondada de 4px (base reta)
      if (w<=0||h<=0) return; const r = Math.min(4, horiz?h/2:w/2, horiz?w:h);
      ctx.beginPath();
      if (horiz){ ctx.moveTo(x,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h); ctx.lineTo(x,y+h); }
      else { ctx.moveTo(x,y+h); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r); ctx.lineTo(x+w,y+h); }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    }
  };
  return api;
}

function disposeChart(){
  CH.loops = []; CH.table = null;
  const body = $('#resBody'); body.onmousemove = null; body.onmouseleave = null; body.onclick = null;
  $('#ctip').classList.remove('on'); $('#tblWrap').classList.remove('on'); $('#tblBtn').classList.remove('on');
  $('#tblBtn').style.display = 'none';
  $('#resLegend').innerHTML = '';
  if (CH.ctrl && CH.ctrl.stop) try{ CH.ctrl.stop(); }catch(e){}
  CH.ctrl = null;
}
function mountChart(spec){
  disposeChart();
  const api = chartApi(); CH.api = api;
  api.clear();
  $('#resNote').innerHTML = spec.note || '';
  const P = {paper:'Reportado no artigo', sim:'Simulação didática', calc:'Cálculo exato'};
  const pv = $('#prov'); pv.className = 'prov pv-'+(spec.prov||'sim'); pv.textContent = P[spec.prov||'sim'];
  try { CH.ctrl = spec.fn(api) || {}; } catch(e){ console.error(e); api.text('Erro no gráfico: '+e.message, 10, 20, {col:'#b0413e'}); CH.ctrl = {}; }
  if (CH.ctrl.step) CH.ctrl.step(STEP.k);
}

/* ---------- gráficos genéricos ---------- */
DL.C = {};
/* barras horizontais/verticais: {cats, series:[{name,vals,col}], unit, fmt, max, min, ref:{v,label}, hl:[i], horiz:true, lower:true} */
DL.C.bars = o => api => {
  const {ctx, W, H} = api, horiz = o.horiz!==false, S = o.series, nS = S.length, cats = o.cats;
  const fmt = o.fmt || (v=>nf(v, o.dec!=null?o.dec:1)+(o.unit||''));
  const vmax = o.max!=null ? o.max : Math.max(...S.flatMap(s=>s.vals.filter(v=>v!=null)))*1.12;
  const vmin = o.min!=null ? o.min : 0;
  api.font(11, 600); const lw = horiz ? Math.min(W*.42, Math.max(...cats.map(c=>ctx.measureText(c).width))+12) : 34;
  const F = api.frame(horiz ? {l:lw, r:44, t:8, b:o.xl?34:22, xmin:vmin, xmax:vmax, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:o.xl, xf:o.axf||(v=>nf(v, v%1?1:0)), nx:o.nx||5}
                            : {l:44, r:10, t:16, b:o.cb||40, xmin:0, xmax:1, ymin:vmin, ymax:vmax, xticks:false, yl:o.yl, yf:o.axf||(v=>nf(v, v%1?1:0)), ny:o.ny||5});
  const band = horiz ? (F.y1-F.y0)/cats.length : (F.x1-F.x0)/cats.length;
  const th = Math.min(o.thick||22, (band*.78)/nS);
  if (nS>1 || o.legend) api.legend(S.map((s,i)=>({name:s.name, col:s.col||SER[i]})));
  api.table([o.catHead||'Categoria', ...S.map(s=>s.name)], cats.map((c,i)=>[c, ...S.map(s=>s.vals[i]==null?'—':fmt(s.vals[i]))]));
  let hov = null; const t0 = api.now();
  const geo = [];
  function draw(){
    const t = (api.now()-t0)/(o.dur||1400);
    api.clear(); F.draw(); geo.length = 0;
    if (o.ref){ const p = horiz ? F.X(o.ref.v) : F.Y(o.ref.v); ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([4,3]); ctx.beginPath(); if (horiz){ ctx.moveTo(p,F.y0); ctx.lineTo(p,F.y1);} else { ctx.moveTo(F.x0,p); ctx.lineTo(F.x1,p);} ctx.stroke(); ctx.restore(); api.text(o.ref.label, horiz?p+4:F.x1-2, horiz?F.y0+10:p-5, {size:10.5, col:TOK.t2, align:horiz?'left':'right', weight:600}); }
    cats.forEach((c,i)=>{
      const p = ease((t - i*.07)*1.25);
      const cpos = horiz ? F.y0+band*i+band/2 : F.x0+band*i+band/2;
      if (horiz){ api.font(11, (o.hl||[]).includes(i)?700:500); ctx.fillStyle = (o.hl||[]).includes(i)?TOK.t1:TOK.t2; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(c, F.x0-8, cpos); }
      else { api.text(c, cpos, F.y1+14, {align:'center', size:10.5, col:(o.hl||[]).includes(i)?TOK.t1:TOK.t2, weight:(o.hl||[]).includes(i)?700:500}); }
      S.forEach((s,j)=>{
        const v = s.vals[i]; if (v==null) return;
        const col = s.colf ? s.colf(i) : (s.col||SER[j]);
        const off = (j-(nS-1)/2)*(th+2);
        if (horiz){ const x = F.X(vmin), w = (F.X(v)-x)*p, y = cpos+off-th/2; ctx.globalAlpha = hov&&hov.i!==i?.45:1; api.rbar(x, y, w, th, col, true); ctx.globalAlpha = 1; geo.push({i,j,x,y,w,h:th,v,s});
          if (nS===1 || o.labelAll) api.text(fmt(v*(o.countUp!==false?p:1)), x+w+5, y+th/2+4, {size:10.5, col:TOK.t1, weight:600}); }
        else { const y = F.Y(vmin), h = (y-F.Y(v))*p, x = cpos+off-th/2; ctx.globalAlpha = hov&&hov.i!==i?.45:1; api.rbar(x, y-h, th, h, col, false); ctx.globalAlpha = 1; geo.push({i,j,x,y:y-h,w:th,h,v,s});
          if (nS===1 || o.labelAll) api.text(fmt(v*(o.countUp!==false?p:1)), x+th/2, y-h-5, {size:10.5, col:TOK.t1, weight:600, align:'center'}); }
      });
    });
    return t < 2.2 || hov;
  }
  api.loop(draw);
  api.hover((x,y)=>{
    if (x==null){ hov = null; draw(); return; }
    const g = geo.find(g=>x>=g.x-3&&x<=g.x+Math.max(g.w,6)+3&&y>=g.y-3&&y<=g.y+Math.max(g.h,6)+3);
    hov = g||null; draw();
    if (g) api.tip(`<b>${esc(cats[g.i])}</b><br>${esc(g.s.name)}: ${fmt(g.v)}${o.tipx?'<br>'+o.tipx(g.i,g.j):''}`, x, y); else api.untip();
  });
  return {};
};
/* linhas: {series:[{name,pts:[[x,y]],col,dash,w,area}], xmin,xmax,ymin,ymax,xlog,ylog,xl,yl,xf,yf, endLabels, dur, marks:[{x,label}]} */
DL.C.lines = o => api => {
  const {ctx} = api, S = o.series;
  const F = api.frame(Object.assign({l:o.l||48, r:o.endLabels?78:14, t:12, b:o.xl?36:24}, o));
  api.legend(S.filter(s=>!s.nolegend).map((s,i)=>({name:s.name, col:s.col||SER[i], type:s.dash?'dash':'ln'})));
  const xs = [...new Set(S.flatMap(s=>s.pts.map(p=>p[0])))].sort((a,b)=>a-b);
  const fx = o.tf || (v=>nf(v, 2));
  api.table([o.xl||'x', ...S.map(s=>s.name)], xs.filter((_,i)=>xs.length<=60 || i%Math.ceil(xs.length/60)===0).map(x=>[o.xf?o.xf(x):String(x), ...S.map(s=>{ const p = s.pts.find(p=>p[0]===x); return p?fx(p[1]):'—'; })]));
  const t0 = api.now(); let hx = null;
  function draw(){
    const t = (api.now()-t0)/(o.dur||2200), p = STILL?1:easeIO(t);
    api.clear(); F.draw();
    (o.marks||[]).forEach(m=>{ const x = F.X(m.x); ctx.save(); ctx.strokeStyle = '#b9c3ce'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(x,F.y0); ctx.lineTo(x,F.y1); ctx.stroke(); ctx.restore(); api.text(m.label, x+4, F.y0+10, {size:10, col:TOK.t2}); });
    (o.bands||[]).forEach(b=>{ ctx.save(); ctx.globalAlpha = .13*p; ctx.fillStyle = b.col; ctx.beginPath(); b.lo.forEach((q,i)=>{ const x=F.X(q[0]), y=F.Y(q[1]); i?ctx.lineTo(x,y):ctx.moveTo(x,y); }); for (let i=b.hi.length-1;i>=0;i--) ctx.lineTo(F.X(b.hi[i][0]), F.Y(b.hi[i][1])); ctx.closePath(); ctx.fill(); ctx.restore(); });
    S.forEach((s,i)=>{ const col = s.col||SER[i]; api.line(F, s.pts, {col, w:s.w||2, dash:s.dash, prog:p, area:s.area, alpha:s.alpha});
      if (p>=1 && o.endLabels && !s.nolabel){ const e = s.pts[s.pts.length-1]; api.dot(F.X(e[0]), F.Y(e[1]), 3.5, col); api.text(s.name, F.X(e[0])+7, F.Y(e[1])+4+(s.ldy||0), {size:10.5, col:TOK.t1, weight:600}); } });
    (o.points||[]).forEach(q=>{ if (p<1) return; api.dot(F.X(q.x), F.Y(q.y), q.r||4, q.col||SER[0]); if (q.label) api.text(q.label, F.X(q.x)+(q.dx||7), F.Y(q.y)+(q.dy||4), {size:10.5, col:TOK.t1, weight:600, align:q.align||'left'}); });
    if (hx!=null && p>=1){
      ctx.save(); ctx.strokeStyle = '#9aa7b5'; ctx.beginPath(); ctx.moveTo(Math.round(F.X(hx))+.5, F.y0); ctx.lineTo(Math.round(F.X(hx))+.5, F.y1); ctx.stroke(); ctx.restore();
      S.forEach((s,i)=>{ const q = nearest(s.pts, hx); if (q) api.dot(F.X(q[0]), F.Y(q[1]), 4, s.col||SER[i]); });
    }
    return t < 1.05 || o.live;
  }
  function nearest(pts, x){ let b = null, bd = 1e99; for (const q of pts){ const d = Math.abs(q[0]-x); if (d<bd){bd=d; b=q;} } return b; }
  api.loop(draw);
  api.hover((x,y)=>{
    if (x==null || x<F.x0 || x>F.x1){ hx = null; draw(); api.untip(); return; }
    const v = F.IX(x); let best = null, bd = 1e99; xs.forEach(q=>{ const d = Math.abs((o.xlog?Math.log10(q):q)-(o.xlog?Math.log10(v):v)); if (d<bd){bd=d; best=q;} });
    hx = best; draw();
    api.tip(`<b>${esc(o.xl||'x')}: ${o.xf?o.xf(best):nf(best, best%1?2:0)}</b><br>`+S.map((s,i)=>{ const q = s.pts.find(p=>p[0]===best); return q?`<span style="color:${s.col||SER[i]}">●</span> ${esc(s.name)}: ${fx(q[1])}`:''; }).filter(Boolean).join('<br>'), x, y);
  });
  return {};
};
/* mapa de calor: {rows, cols, vals, col, fmt, rl, cl} */
DL.C.heat = o => api => {
  const {ctx, W, H} = api, R = o.rows, Cc = o.cols, V = o.vals;
  api.font(11, 500);
  const lw = Math.max(...R.map(r=>ctx.measureText(r).width))+10;
  const top = o.top!=null ? o.top : 54;
  const cw = Math.min((W-lw-12)/Cc.length, (H-top-10)/R.length), ch = cw;
  const x0 = lw+4, y0 = top;
  const vmax = o.max || Math.max(...V.flat());
  const fmt = o.fmt || (v=>nf(v,2));
  api.table(['', ...Cc], R.map((r,i)=>[r, ...V[i].map(v=>fmt(v))]));
  const t0 = api.now(); let hv = null;
  function draw(){
    const t = (api.now()-t0)/(o.dur||1600);
    api.clear();
    Cc.forEach((c,j)=>{ ctx.save(); ctx.translate(x0+j*cw+cw/2, y0-6); ctx.rotate(-Math.PI/3.2); api.font(10.5, hv&&hv[1]===j?700:500); ctx.fillStyle = hv&&hv[1]===j?TOK.t1:TOK.t2; ctx.textAlign = 'left'; ctx.fillText(c, 0, 0); ctx.restore(); });
    R.forEach((r,i)=>{ api.text(r, x0-6, y0+i*ch+ch/2+4, {align:'right', size:10.5, col:hv&&hv[0]===i?TOK.t1:TOK.t2, weight:hv&&hv[0]===i?700:500});
      V[i].forEach((v,j)=>{ const p = ease((t-(i+j)/(R.length+Cc.length)*.8)*3); if (p<=0) return; ctx.globalAlpha = p; ctx.fillStyle = '#fff'; ctx.fillRect(x0+j*cw, y0+i*ch, cw, ch); ctx.fillStyle = o.col||SER[0]; ctx.globalAlpha = p*(.05+.95*clamp(v/vmax)); ctx.fillRect(x0+j*cw+1, y0+i*ch+1, cw-2, ch-2); ctx.globalAlpha = 1;
        if (o.nums && cw>26) api.text(fmt(v), x0+j*cw+cw/2, y0+i*ch+ch/2+4, {align:'center', size:9.5, col:v/vmax>.55?'#fff':TOK.t1, weight:600}); }); });
    if (hv){ ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.5; ctx.strokeRect(x0+hv[1]*cw+.5, y0+hv[0]*ch+.5, cw-1, ch-1); }
    return t < 1.4;
  }
  api.loop(draw);
  api.hover((x,y)=>{ if (x==null){ hv=null; draw(); return; } const j = Math.floor((x-x0)/cw), i = Math.floor((y-y0)/ch);
    if (i>=0&&i<R.length&&j>=0&&j<Cc.length){ hv=[i,j]; draw(); api.tip(`<b>${esc(R[i])} → ${esc(Cc[j])}</b><br>${o.vl||'valor'}: ${fmt(V[i][j])}`, x, y); } else { hv=null; draw(); api.untip(); } });
  return {};
};
/* dispersão: {groups:[{name,col,pts:[[x,y,label]]}], xmin..ymax, xl, yl, labels:true} */
DL.C.scatter = o => api => {
  const {ctx} = api;
  const F = api.frame(Object.assign({l:44, r:14, t:12, b:o.xl?36:24, xgrid:true}, o));
  api.legend(o.groups.map((g,i)=>({name:g.name, col:g.col||SER[i], type:'dt'})));
  api.table(['Grupo', o.xl||'x', o.yl||'y', 'Rótulo'], o.groups.flatMap(g=>g.pts.map(p=>[g.name, nf(p[0],2), nf(p[1],2), p[2]||''])));
  const cx = (o.xmin+o.xmax)/2, cy = (o.ymin+o.ymax)/2, t0 = api.now(); let hp = null; const geo = [];
  function draw(){
    const t = (api.now()-t0)/(o.dur||1500); api.clear(); F.draw(); geo.length = 0;
    o.groups.forEach((g,gi)=>g.pts.forEach((q,i)=>{ const p = ease((t-i*.012-gi*.1)*1.6); const x = F.X(lerp(cx,q[0],p)), y = F.Y(lerp(cy,q[1],p)); api.dot(x, y, q[3]||4.2, g.col||SER[gi]); geo.push({x,y,g,q});
      if (q[2] && o.labels!==false && p>=1) api.text(q[2], x+6, y-6, {size:10.5, col:TOK.t1, weight:600}); }));
    if (hp){ ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hp.x, hp.y, 7, 0, 7); ctx.stroke(); }
    return t < 1.6;
  }
  api.loop(draw);
  api.hover((x,y)=>{ if (x==null){ hp=null; draw(); return; } let b=null, bd=144; geo.forEach(g=>{ const d=(g.x-x)**2+(g.y-y)**2; if (d<bd){bd=d;b=g;} }); hp=b; draw(); if (b) api.tip(`<b>${esc(b.q[2]||b.g.name)}</b><br>${esc(b.g.name)} · (${nf(b.q[0],2)}; ${nf(b.q[1],2)})`, x, y); else api.untip(); });
  return {};
};
/* vários gráficos podem ser sincronizados com o passo: fn(api) devolve {step(k)} */

/* =====================================================================
   APLICAÇÃO
   ===================================================================== */
const STEP = {k:0};
let cur = null, playing = false, timer = null, groupMode = 'fam', chartIdx = 0, ORDER = [];

function ordered(){
  const fi = k => DL.FAMS.findIndex(f=>f.k===k);
  return DL.models.map((m,i)=>({m,i})).sort((a,b)=>(fi(a.m.fam)-fi(b.m.fam)) || (a.m.ord!=null&&b.m.ord!=null ? a.m.ord-b.m.ord : 0) || (a.m.year-b.m.year) || (a.i-b.i)).map(x=>x.m);
}
function bookCover(k, w){
  const b = DL.books[k]; if (!b) return '';
  const img = b.img ? `<img src="${b.img}" alt="Capa de ${esc(b.t)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
  return `<span class="bk" style="--w:${w||44}px;--bkc:${b.col||'#1c4a77'}" title="${esc(b.t)} — ${esc(b.a)}"><span class="bkFb"><b>${esc(b.t)}</b><i>${esc(String(b.a).split(/[,&]/)[0].trim())}</i></span>${img}</span>`;
}
DL.bookCover = bookCover;

function renderMenu(){
  const m = $('#menu'); m.innerHTML = '';
  const q = ($('#search').value||'').trim().toLowerCase();
  const groups = groupMode==='fam' ? DL.FAMS.map(f=>({k:f.k, n:'Parte '+f.n, t:f.t, c:f.c, items:ORDER.filter(x=>x.fam===f.k)}))
              : groupMode==='tipo' ? DL.TIPOS.map((f,i)=>({k:f.k, n:'Tipo '+(i+1), t:f.t, items:ORDER.filter(x=>x.tipo===f.k)}))
              : DL.APPS.map((f,i)=>({k:f.k, n:'Aplicação '+(i+1), t:f.t, items:ORDER.filter(x=>(x.apps||[])[0]===f.k)}));
  $('#tocMode').textContent = 'por '+({fam:'família', tipo:'tipo', app:'aplicação'})[groupMode];
  groups.forEach(g=>{
    const items = g.items.filter(x=>!q || [x.name,x.full,x.authors,String(x.year),x.summary].join(' ').toLowerCase().includes(q));
    if (!items.length) return;
    const s = document.createElement('div'); s.className = 'menuSection';
    s.innerHTML = `${g.c?`<i style="--fc:${g.c}"></i>`:''}<div><span>${esc(g.n)}</span>${esc(g.t)}</div>`;
    m.appendChild(s);
    items.forEach(x=>{
      const b = document.createElement('button'); b.type = 'button';
      b.className = 'mBtn'+(cur&&cur.id===x.id?' active':''); b.dataset.id = x.id;
      const extra = groupMode==='fam' ? `${tipoOf(x.tipo).t.split(' (')[0]} · ${appOf((x.apps||[])[0]).t.split(' e ')[0]}` : famOf(x.fam).t;
      b.innerHTML = `<span class="num">${String(ORDER.indexOf(x)+1).padStart(2,'0')}</span><strong>${esc(x.name)}</strong><span class="yr">${x.year}</span><small>${esc(x.full||'')}${x.full?' · ':''}${esc(extra)}</small>`;
      b.onclick = ()=>go(x.id);
      m.appendChild(b);
    });
  });
  if (!m.children.length) m.innerHTML = '<p class="intro">Nenhum modelo encontrado.</p>';
}
function markActive(){ $$('.mBtn').forEach(b=>b.classList.toggle('active', cur&&b.dataset.id===cur.id)); const a = $('.mBtn.active'); if (a && a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false); }

function go(id){ if (location.hash.slice(1)!==id) location.hash = id; else load(id); }

function katexHtml(tex, display){
  if (window.katex) try { return katex.renderToString(tex, {throwOnError:false, displayMode:!!display, trust:true, strict:false, output:'html'}); } catch(e){}
  return `<code>${esc(tex)}</code>`;
}
DL.tex = katexHtml;

function load(id){
  const m = DL.byId[id] || ORDER[0]; if (!m) return;
  stop(); cur = m; STEP.k = 0; chartIdx = 0;
  const fam = famOf(m.fam);
  document.title = `${m.name} — Deep Learning Models Atlas · Gabriel Groehs`;
  $('#paper').style.setProperty('--fc', fam.c);
  $('#metaRow').innerHTML = `<span class="meta fam" style="--fc:${fam.c}">Parte ${fam.n} · ${esc(fam.t)}</span><span class="meta">${esc(tipoOf(m.tipo).t)}</span><span class="meta yr">${m.year}</span>`;
  $('#title').textContent = m.name;
  $('#full').textContent = m.full||'';
  const p0 = (m.refs||[]).find(r=>r.k==='paper');
  $('#byline').innerHTML = `<b>${esc(m.authors)}</b> · ${m.year}${m.venue?' · <i>'+esc(m.venue)+'</i>':''}${p0&&p0.u?` · <a href="${esc(p0.u)}" target="_blank" rel="noopener">artigo original ↗</a>`:''}`;
  $('#summary').textContent = m.summary||'';
  // trilha
  $('#track').innerHTML = m.steps.map((s,i)=>`${i?'<span class="tArrow" aria-hidden="true"><svg viewBox="0 0 16 12"><path d="M1 6h12M9 2l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>':''}<button type="button" class="tStep" data-k="${i}" style="--bc:${hue(i)}"><span class="n">${i+1}</span><span class="t">${esc(s.t)}</span><span class="d">${s.d?katexInline(s.d):''}</span></button>`).join('');
  $$('.tStep').forEach(b=>b.onclick=()=>{ stop(); apply(+b.dataset.k); });
  // diagrama
  const D = mkD();
  const svg = $('#dsvg');
  svg.setAttribute('viewBox', m.vb||'0 0 960 440');
  { const vb = (m.vb||'0 0 960 440').split(/\s+/).map(Number); svg.style.setProperty('--ar', vb[2]+'/'+vb[3]); }
  let inner = '';
  try { inner = m.diagram(D); } catch(e){ console.error(e); inner = `<text x="20" y="30" fill="#b0413e">Erro no diagrama: ${esc(e.message)}</text>`; }
  svg.innerHTML = SVG_DEFS + inner;
  svg.setAttribute('aria-label', `Diagrama técnico de ${m.name}`);
  $('#diaKick').textContent = 'Diagrama técnico · '+(m.diaTitle||m.name);
  const LG = {box:['','Bloco / camada'], op:['o','Operação'], ten:['t','Tensor (forma)'], edge:['e','Fluxo de dados'], grad:['g','Gradiente / perda'], neu:['o','Neurônio']};
  $('#legendRow').innerHTML = (m.legend||['box','op','edge']).map(k=>LG[k]?`<span><i class="${LG[k][0]}"></i>${LG[k][1]}</span>`:'').join('') + '<span style="margin-left:auto">números e cores = passos da trilha</span>';
  // fórmula
  $('#fmBody').innerHTML = (m.fm||[]).map(f=>{ const hot = f.hot || [f.n]; return `<div class="fmLine" data-h="${hot.join(' ')}" style="--bc:${hue(f.n)}"><span class="nb">${f.n+1}</span><span class="eq">${katexHtml(f.tex)}</span>${f.lbl?`<span class="lbl">${f.lbl}</span>`:''}</div>`; }).join('');
  fitEq(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitEq); setTimeout(fitEq, 400); setTimeout(fitEq, 1500); setTimeout(fitEq, 3500);
  // resultado
  const charts = m.charts||[];
  $('#resTabs').innerHTML = charts.length>1 ? charts.map((c,i)=>`<button type="button" class="mini${i===0?' on':''}" data-i="${i}">${esc(c.name)}</button>`).join('') : '';
  $$('#resTabs .mini').forEach(b=>b.onclick=()=>{ chartIdx = +b.dataset.i; $$('#resTabs .mini').forEach(x=>x.classList.toggle('on', x===b)); mountChart(charts[chartIdx]); });
  // fichas
  const C = m.cards||{};
  const cardDefs = [['O que é', C.oque, '#1c4a77'], ['Intuição', C.intuicao, '#8a6a1c'], ['Quando usar', C.quando, '#0f7d6e'], ['Limitações', C.limite, '#b0413e'], ['Custo e escala', C.custo, '#5f6b78']];
  $('#cards').innerHTML = cardDefs.filter(c=>c[1]).map((c,i)=>`<div class="card" style="--i:${i};--cc:${c[2]}"><h4>${c[0]}</h4><p>${c[1]}</p></div>`).join('');
  $('#tags').innerHTML = `<button class="tag" data-g="fam"><b>Família</b>${esc(fam.t)}</button><button class="tag" data-g="tipo"><b>Tipo</b>${esc(tipoOf(m.tipo).t)}</button>` + (m.apps||[]).map(a=>`<button class="tag" data-g="app"><b>Aplicação</b>${esc(appOf(a).t)}</button>`).join('') + (m.parent&&DL.byId[m.parent]?`<button class="tag" data-go="${m.parent}"><b>Estende</b>${esc(DL.byId[m.parent].name)}</button>`:'') + ORDER.filter(x=>x.parent===m.id).map(x=>`<button class="tag" data-go="${x.id}"><b>Inspirou</b>${esc(x.name)}</button>`).join('');
  $$('#tags .tag').forEach(t=>t.onclick=()=>{ if (t.dataset.go) return go(t.dataset.go); setGroup(t.dataset.g); });
  // referências
  const KL = {paper:['Artigo',''], read:['Leitura','b'], soft:['Código','s']};
  $('#refList').innerHTML = (m.refs||[]).map(r=>{ const k = KL[r.k]||KL.read; return `<li><span class="k ${k[1]}">${k[0]}</span>${r.u?`<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>`:esc(r.t)}</li>`; }).join('');
  $('#bookRow').innerHTML = (m.books||[]).filter(b=>DL.books[b[0]]).map(b=>{ const B = DL.books[b[0]]; return `<button type="button" class="bookItem" data-book="${b[0]}">${bookCover(b[0],46)}<span><b>${esc(B.t)}</b><small>${esc(B.a)} · ${B.y}</small>${b[1]?`<em>${esc(b[1])}</em>`:''}</span></button>`; }).join('');
  $$('#bookRow .bookItem').forEach(b=>b.onclick=()=>openShelf(b.dataset.book));
  $('#figCaption').innerHTML = `<b>Figura ${ORDER.indexOf(m)+1}.</b><i>${esc(m.name)}${m.full?' ('+esc(m.full)+')':''}</i> — ${esc(m.authors)}, ${m.year}. Diagrama técnico redesenhado para fins didáticos.`;
  markActive();
  $('#stage').scrollTop = 0;
  apply(0, true);
  requestAnimationFrame(()=>{ if (charts.length) mountChart(charts[chartIdx]); else { disposeChart(); CH.api = chartApi(); CH.api.clear(); $('#resNote').innerHTML=''; } });
  const QS = new URLSearchParams(location.search);   /* ?k=N fixa o passo; ?tab=N escolhe o gráfico (QA e links diretos) */
  if (QS.has('tab')){ chartIdx = Math.min(charts.length-1, +QS.get('tab')||0); $$('#resTabs .mini').forEach((x,i)=>x.classList.toggle('on', i===chartIdx)); }
  if (QS.has('k')) apply(QS.get('k')==='last' ? m.steps.length-1 : +QS.get('k'));
  else if (!STILL) setTimeout(()=>{ if (cur===m && STEP.k===0) play(); }, 900);
  else apply(m.steps.length-1);
  if (DL.onModel) try { DL.onModel(m); } catch(e){ console.error(e); }   /* gancho opcional de cada atlas (ex.: fluxograma do LLM Atlas) */
}
/* texto da trilha: trechos entre $…$ viram KaTeX, o resto é texto simples */
function katexInline(s){ return String(s).split(/(\$[^$]+\$)/).map(p=>p.length>2&&p[0]==='$'&&p[p.length-1]==='$' ? katexHtml(p.slice(1,-1)) : esc(p)).join(''); }

function apply(k, first){
  if (!cur) return;
  const n = cur.steps.length; k = Math.max(0, Math.min(n-1, k)); STEP.k = k;
  const s = cur.steps[k] || {};
  const root = $('#paper'); root.style.setProperty('--accent', hue(k));
  const svg = $('#dsvg');
  $$('[data-s]', svg).forEach(e=>e.classList.toggle('in', +e.dataset.s <= k));
  $$('[data-h]', svg).forEach(e=>{
    const h = e.getAttribute('data-h').trim(); const Lh = h ? h.split(/\s+/).map(Number) : [];
    const on = Lh.includes(k);
    e.classList.toggle('hot', on);
    e.classList.toggle('past', !on && Lh.length>0 && Math.max(...Lh) < k);
  });
  $$('.fmLine').forEach(e=>{
    const Lh = e.dataset.h.split(/\s+/).map(Number); const on = Lh.includes(k), was = e.classList.contains('hot');
    e.classList.toggle('hot', on); e.classList.toggle('past', !on && Math.min(...Lh) < k);
    if (!on) e.classList.remove('write');
    if (on && !was && !STILL){ e.classList.remove('write'); void e.offsetWidth; e.classList.add('write'); }
  });
  $$('.tStep').forEach(b=>{ const i = +b.dataset.k; b.classList.toggle('on', i===k); b.classList.toggle('past', i<k); });
  const on = $('.tStep.on'); if (on && on.scrollIntoView && !first){ const tr = $('#track'); const r = on.getBoundingClientRect(), R = tr.getBoundingClientRect(); if (r.left<R.left || r.right>R.right) tr.scrollLeft += (r.left - R.left) - 40; }
  $('#stepPill').textContent = `passo ${k+1} / ${n}`;
  $('#capT').textContent = `${k+1} · ${s.t||''}`;
  $('#capB').innerHTML = `<span>${s.cap||''}</span>`;
  $('#symRow').innerHTML = (s.sym||[]).map((y,i)=>`<span class="sym" style="--bc:${hue(k)};animation-delay:${i*90}ms"><span class="s">${katexHtml(y[0])}</span>${y[1]}</span>`).join('');
  const ex = $('#exRow'); if (s.ex){ ex.innerHTML = `<b>Exemplo</b>${katexHtml(s.ex)}`; ex.classList.remove('on'); void ex.offsetWidth; ex.classList.add('on'); } else ex.classList.remove('on');
  if (cur.onStep) try{ cur.onStep(k, svg); }catch(e){ console.error(e); }
  if (CH.ctrl && CH.ctrl.step) try{ CH.ctrl.step(k); }catch(e){ console.error(e); }
}
function updPlay(){ const b = $('#play'); b.textContent = playing ? '❚❚ Pausar' : '▶ Animar'; b.classList.toggle('playing', playing); }
function stop(){ playing = false; clearTimeout(timer); timer = null; updPlay(); }
function play(){
  if (!cur) return;
  if (STEP.k >= cur.steps.length-1) apply(0);
  playing = true; updPlay();
  const tick = ()=>{ if (!playing) return; const s = cur.steps[STEP.k]||{}; timer = setTimeout(()=>{ if (!playing) return; if (STEP.k >= cur.steps.length-1){ stop(); return; } apply(STEP.k+1); tick(); }, s.ms || 4200); };
  tick();
}
function setGroup(g){ groupMode = g; $$('.groupBy button').forEach(b=>b.classList.toggle('on', b.dataset.g===g)); renderMenu(); }

/* ---------- estante ---------- */
function openShelf(focus){
  const grid = $('#shelfGrid');
  const keys = Object.keys(DL.books);
  grid.innerHTML = keys.map(k=>{ const b = DL.books[k]; const uses = ORDER.filter(m=>(m.books||[]).some(x=>x[0]===k));
    return `<div class="bookCard${k===focus?' focus':''}" id="bk-${k}">${bookCover(k,86)}<div><h3>${esc(b.t)}</h3><div class="ba">${esc(b.a)} · ${esc(b.p||'')} · ${b.y}</div><p class="why">${b.why||''}</p><div class="uses">${uses.map(m=>`<button type="button" data-go="${m.id}">${esc(m.name)}</button>`).join('')}</div></div></div>`; }).join('');
  $$('#shelfGrid [data-go]').forEach(b=>b.onclick=()=>{ closeOv(); go(b.dataset.go); });
  openOv('#shelf');
  if (focus){ const el = $('#bk-'+focus); if (el) setTimeout(()=>el.scrollIntoView({block:'center'}), 60); }
}
function openOv(sel){ $(sel).classList.add('on'); }
function closeOv(){ $$('.overlay').forEach(o=>o.classList.remove('on')); }

/* ---------- linha do tempo ---------- */
function openTimeline(){
  const svg = $('#tlSvg'); const W = 1180, lane = 46, top = 34, Hh = top + DL.FAMS.length*lane + 30;
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  const lx = 210, rx = W-30;
  const brk = 2005, a0 = 1955, a1 = 2025;
  const X = y => y<=brk ? lx + (y-a0)/(brk-a0)*(rx-lx)*.26 : lx + (rx-lx)*.26 + (y-brk)/(a1-brk)*(rx-lx)*.74;
  let s = '';
  DL.FAMS.forEach((f,i)=>{ const y = top+i*lane; s += `<rect class="lane" x="0" y="${y}" width="${W}" height="${lane-6}" rx="4"/><circle cx="14" cy="${y+lane/2-3}" r="5" fill="${f.c}"/><text class="laneT" x="26" y="${y+lane/2+1}">${f.n} · ${esc(f.t.length>26?f.t.slice(0,25)+'…':f.t)}</text>`; });
  [1960,1970,1980,1990,2000,2006,2008,2010,2012,2014,2016,2018,2020,2022,2024].forEach(y=>{ s += `<line class="yl" x1="${X(y)}" y1="${top-6}" x2="${X(y)}" y2="${Hh-24}"/><text class="yr" x="${X(y)}" y="${Hh-8}" text-anchor="middle">${y}</text>`; });
  s += `<text class="yr" x="${X(brk)+2}" y="${top-12}" text-anchor="middle">≈ escala comprimida antes de 2005</text>`;
  const pos = {}; const used = {};
  ORDER.forEach(m=>{ const fi = DL.FAMS.findIndex(f=>f.k===m.fam); const key = fi+':'+m.year; used[key] = (used[key]||0)+1; pos[m.id] = [X(m.year)+(used[key]-1)*16, top+fi*lane+lane/2-3]; });
  const sorted = [...ORDER].sort((a,b)=>a.year-b.year);
  sorted.forEach((m,i)=>{ if (m.parent && pos[m.parent]){ const [x1,y1] = pos[m.parent], [x2,y2] = pos[m.id]; s += `<path class="lk" style="animation-delay:${i*60+200}ms" d="M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2} ${y2}"/>`; } });
  sorted.forEach((m,i)=>{ const [x,y] = pos[m.id], c = famOf(m.fam).c; s += `<g class="node" data-go="${m.id}" style="animation-delay:${i*60}ms"><circle cx="${x}" cy="${y}" r="7" fill="${c}"/><text x="${x}" y="${y-11}" text-anchor="middle">${esc(m.name)}</text><title>${esc(m.name)} (${m.year}) — ${esc(m.authors)}</title></g>`; });
  svg.innerHTML = s;
  $$('#tlSvg .node').forEach(g=>g.onclick=()=>{ closeOv(); go(g.dataset.go); });
  openOv('#timeline');
}

/* ---------- capa animada ---------- */
function coverArt(){
  const svg = $('#coverArt'); const cols = [[40,[26,46,66]],[100,[16,36,56,76]],[160,[16,36,56,76]],[220,[36,56]]];
  let s = '';
  for (let c=0;c<cols.length-1;c++) cols[c][1].forEach((y1,i)=>cols[c+1][1].forEach((y2,j)=>{ const on = (i+j+c)%3===0; s += `<line class="ca-l${on?' on':''}" x1="${cols[c][0]}" y1="${y1}" x2="${cols[c+1][0]}" y2="${y2}" style="animation-delay:${(i+j)*120}ms"/>`; }));
  cols.forEach(([x,ys],c)=>ys.forEach((y,i)=>{ s += `<circle class="ca-n${c===3?' g':(c===0?' b':'')}" cx="${x}" cy="${y}" r="${c===3?7:6}"/>`; }));
  svg.innerHTML = s;
}

/* ---------- laço de animação (partículas, varreduras, ticks próprios, gráficos) ---------- */
function frame(t){
  const svg = $('#dsvg');
  if (!STILL && cur){
    $$('.ed.hot', svg).forEach((g,i)=>{
      const p = g.querySelector('path.ln'); const cs = g.querySelectorAll('.pt'); if (!p || !cs.length) return;
      const L = p.__len || (p.__len = p.getTotalLength());
      const rev = g.dataset.rev==='1';
      cs.forEach((c,j)=>{ let u = ((t/1800) + i*.137 + j/cs.length) % 1; if (rev) u = 1-u; const q = p.getPointAtLength(L*u); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); c.style.opacity = Math.sin(u*Math.PI).toFixed(2); });
    });
    $$('.ed:not(.hot) .pt', svg).forEach(c=>{ if (c.style.opacity!=='0') c.style.opacity = 0; });
    $$('rect.scan.hot', svg).forEach(r=>{
      const [x0,y0,dx,dy,nx,ny,ms] = r.dataset.scan.split(' ').map(Number);
      const idx = Math.floor(t/ms) % (nx*ny); r.setAttribute('x', f1(x0+(idx%nx)*dx)); r.setAttribute('y', f1(y0+Math.floor(idx/nx)*dy));
    });
    if (cur.tick) try{ cur.tick(t, STEP.k, svg); }catch(e){ console.error(e); cur.tick = null; }
  }
  if (CH.loops.length){ CH.loops = CH.loops.filter(fn=>{ try { return fn(t) !== false; } catch(e){ console.error(e); return false; } }); }
  requestAnimationFrame(frame);
}

/* ---------- inicialização ---------- */
function init(){
  if (/[?&]qa\b/.test(location.search)){ const st = document.createElement('style'); st.textContent = '*,*::before,*::after{transition:none!important;animation:none!important}'; document.head.appendChild(st); }
  ORDER = ordered();
  $('#modelCount').textContent = ORDER.length+' modelos';
  const bk = Object.keys(DL.books);
  $('#shelfCount').textContent = `${bk.length} livros · capas e onde ler`;
  $('#shelfStack').innerHTML = bk.slice(0,4).map(k=>bookCover(k,30)).join('');
  coverArt();
  renderMenu();
  $$('.groupBy button').forEach(b=>b.onclick=()=>setGroup(b.dataset.g));
  $('#search').oninput = renderMenu;
  $('#play').onclick = ()=>playing ? stop() : play();
  $('#replay').onclick = ()=>{ stop(); apply(0); if (CH.ctrl && cur && cur.charts && cur.charts[chartIdx]) mountChart(cur.charts[chartIdx]); setTimeout(play, 500); };
  $('#prev').onclick = ()=>{ stop(); apply(STEP.k-1); };
  $('#next').onclick = ()=>{ stop(); apply(STEP.k+1); };
  $('#shelfBtn').onclick = ()=>openShelf();
  $('#tlBtn').onclick = openTimeline;
  $('#randBtn').onclick = ()=>{ const o = ORDER.filter(m=>m!==cur); go(o[Math.floor(Math.random()*o.length)].id); };
  $$('.overlay').forEach(o=>o.addEventListener('click', e=>{ if (e.target===o || e.target.hasAttribute('data-close')) closeOv(); }));
  $('#tblBtn').onclick = ()=>{ const w = $('#tblWrap'), on = !w.classList.contains('on'); if (on && CH.table){ w.innerHTML = `<table><thead><tr>${CH.table.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${CH.table.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`; } w.classList.toggle('on', on); $('#tblBtn').classList.toggle('on', on); };
  $('#fullBtn').onclick = ()=>{ const d = $('#diaPanel'), on = !d.classList.contains('full'); d.classList.toggle('full', on); document.body.classList.toggle('fullOn', on); $('#fullBtn').textContent = on ? '× fechar' : '⤢ ampliar'; };
  $('#sbToggle').onclick = ()=>{ document.body.classList.toggle('nosb'); $('#sbToggle').textContent = document.body.classList.contains('nosb') ? '›' : '‹'; setTimeout(remount, 380); };
  document.addEventListener('keydown', e=>{
    if (e.target.matches('input,textarea')) return;
    if (e.key==='Escape'){ if ($('#diaPanel').classList.contains('full')) $('#fullBtn').click(); return closeOv(); }
    if ($('.overlay.on')) return;
    if (e.key==='ArrowRight'){ e.preventDefault(); stop(); apply(STEP.k+1); }
    else if (e.key==='ArrowLeft'){ e.preventDefault(); stop(); apply(STEP.k-1); }
    else if (e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); const i = ORDER.indexOf(cur)+(e.key==='ArrowDown'?1:-1); if (ORDER[i]) go(ORDER[i].id); }
    else if (e.key===' '){ e.preventDefault(); playing ? stop() : play(); }
  });
  let rt = null; window.addEventListener('resize', ()=>{ clearTimeout(rt); rt = setTimeout(remount, 220); });
  window.addEventListener('hashchange', ()=>load(location.hash.slice(1)));
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', ()=>fitEq());
  load(location.hash.slice(1) || (ORDER[0]&&ORDER[0].id));
  requestAnimationFrame(frame);
}
/* cada equação cabe na largura: reduz a fonte até 12,5 px; se ainda não couber, quebra nos operadores (KaTeX) */
function fitEq(){ $$('.fmLine .eq').forEach(e=>{ e.classList.remove('wrap'); e.style.fontSize = ''; let fs = 15.5; while (e.scrollWidth > e.clientWidth+1 && fs > 12.5){ fs -= .5; e.style.fontSize = fs+'px'; } if (e.scrollWidth > e.clientWidth+1) e.classList.add('wrap'); }); }
function remount(){ fitEq(); if (cur && cur.charts && cur.charts[chartIdx]) mountChart(cur.charts[chartIdx]); }
DL.init = init;
DL.apply = k=>apply(k);
DL.load = id=>load(id);
DL.state = ()=>({id:cur&&cur.id, k:STEP.k, playing});
})();
