/* YOLO v1 — Redmon, Divvala, Girshick & Farhadi (2015/2016), CVPR 2016. Diagrama: cena 448×448 com a grade 7×7,
   a rede da Fig. 3 (24 convoluções + 2 densas → 7×7×30), o vetor de 30 números de uma célula, IoU/confiança,
   mapa de classes por célula, supressão de não máximos (NMS) animada e os pesos da perda.
   Gráficos: velocidade × precisão (Tabela 1, PASCAL VOC 2007) e IoU + NMS ao vivo numa cena sintética. */
(function(){
const f1 = v => Math.round(v*10)/10, f2 = v => Math.round(v*100)/100;
const GX0 = 42, GY0 = 58, CELL = 36;                       /* cena: 7×7 células de 36 px (= 64 px reais) */
const gx = u => f1(GX0 + u*CELL), gy = v => f1(GY0 + v*CELL);
const CLS = {cao:{t:'cão', c:'#c2416b'}, bic:{t:'bicicleta', c:'#2f6db5'}, car:{t:'carro', c:'#0f9d8a'}};
/* caixas em unidades de célula: [u0, v0, u1, v1] */
const GT = [{k:'cao', b:[0.9,3.2,3.4,6.6]},{k:'bic', b:[2.6,2.6,6.0,5.4]},{k:'car', b:[4.3,0.6,6.6,2.2]}];
const iou = (a, b) => { const iw = Math.max(0, Math.min(a[2],b[2])-Math.max(a[0],b[0])), ih = Math.max(0, Math.min(a[3],b[3])-Math.max(a[1],b[1])), I = iw*ih;
  const A = (a[2]-a[0])*(a[3]-a[1]), B = (b[2]-b[0])*(b[3]-b[1]); return I/(A+B-I); };
const ctr = b => [(b[0]+b[2])/2, (b[1]+b[3])/2];
/* as duas caixas previstas pela célula do cão (passo 4) */
const PB = [{b:[0.8,3.4,3.3,6.5]},{b:[1.5,4.2,2.9,6.2]}];
PB.forEach(p=>{ p.iou = iou(p.b, GT[0].b); });
/* candidatas para o NMS (passo 6): fase = ordem da classe na animação */
const CAND = [
  {k:'car', b:[4.3,0.6,6.6,2.3], s:.88},{k:'cao', b:[0.8,3.4,3.3,6.5], s:.81},{k:'bic', b:[2.7,2.7,6.0,5.5], s:.77},
  {k:'cao', b:[1.1,3.0,3.6,6.3], s:.64},{k:'cao', b:[1.0,3.6,3.0,6.6], s:.58},{k:'bic', b:[2.4,2.9,5.7,5.6], s:.52},{k:'car', b:[4.6,0.8,6.9,2.4], s:.45}];
(function nms(){ const PH = {car:1, cao:2, bic:3};
  const kept = []; [...CAND].sort((a,b)=>b.s-a.s).forEach(c=>{ const k = kept.find(q=>q.k===c.k && iou(q.b,c.b)>.5); c.ph = PH[c.k]; if (k){ c.keep = false; c.vs = k; c.io = iou(k.b,c.b); } else { c.keep = true; kept.push(c); } }); })();
/* mapa de classes: cada célula recebe a classe da caixa verdadeira que contém seu centro (a de centro mais próximo) */
const CMAP = [];
for (let r=0;r<7;r++) for (let c=0;c<7;c++){ const u = c+.5, v = r+.5; let best = null, bd = 1e9;
  GT.forEach(g=>{ const b = g.b; if (u>b[0]&&u<b[2]&&v>b[1]&&v<b[3]){ const m = ctr(b), d = Math.hypot(m[0]-u, m[1]-v); if (d<bd){ bd = d; best = g.k; } } });
  if (best) CMAP.push([c, r, best]); }
let PHASE = -1;

DL.model({
  id:'yolo', name:'YOLO', full:'You Only Look Once: Unified, Real-Time Object Detection', year:2015,
  authors:'Joseph Redmon, Santosh Divvala, Ross Girshick & Ali Farhadi', venue:'CVPR 2016 (arXiv:1506.02640)',
  fam:'cnn', tipo:'sup', apps:['vis'], parent:'alexnet',
  summary:'Detecção de objetos como uma única regressão: uma rede convolucional olha a imagem inteira uma vez e devolve, para cada célula de uma grade 7×7, duas caixas com confiança e as probabilidades de 20 classes. Roda a 45 quadros por segundo (155 na versão rápida), em tempo real, com 63,4% de mAP no PASCAL VOC 2007.',
  diaTitle:'grade S×S, rede da Fig. 3 e tensor 7×7×30',
  vb:'0 0 960 480',
  legend:['ten','box','edge'],
  diagram: D => {
    const R = (b, o) => `<rect x="${gx(b[0])}" y="${gy(b[1])}" width="${f1((b[2]-b[0])*CELL)}" height="${f1((b[3]-b[1])*CELL)}" rx="2" fill="${o.fill||'none'}" ${o.fo?`fill-opacity="${o.fo}"`:''} stroke="${o.col}" stroke-width="${o.w||1.6}" ${o.dash?`stroke-dasharray="${o.dash}"`:''} ${D.dat(o.d)}/>`;
    /* ---------- cena ---------- */
    let grid = '';
    for (let i=1;i<7;i++) grid += `<line x1="${GX0+i*CELL}" y1="${GY0}" x2="${GX0+i*CELL}" y2="${GY0+7*CELL}" stroke="#7d8b99" stroke-opacity=".55" stroke-width=".8" ${D.dat({s:0,n:0,hot:[]})}/><line x1="${GX0}" y1="${GY0+i*CELL}" x2="${GX0+7*CELL}" y2="${GY0+i*CELL}" stroke="#7d8b99" stroke-opacity=".55" stroke-width=".8" ${D.dat({s:0,n:0,hot:[]})}/>`;
    const sil = `
      <g fill="#c9d2dc" stroke="#8795a4" stroke-width="1">
        <ellipse cx="${gx(2.3)}" cy="${gy(5.2)}" rx="${1.05*CELL}" ry="${.62*CELL}"/>
        <circle cx="${gx(1.25)}" cy="${gy(4.15)}" r="${.48*CELL}"/>
        <path d="M${gx(1.0)} ${gy(3.75)} l-6 -12 l12 6 z"/>
        ${[1.6,2.1,2.7,3.1].map(u=>`<rect x="${gx(u)}" y="${gy(5.6)}" width="6" height="${f1(.95*CELL)}" rx="2"/>`).join('')}
        <path d="M${gx(3.3)} ${gy(4.9)} q 14 -10 18 -22" fill="none" stroke-width="5" stroke="#b8c2cd" stroke-linecap="round"/>
      </g>
      <g fill="none" stroke="#6b7a8a" stroke-width="2.2">
        <circle cx="${gx(3.4)}" cy="${gy(4.6)}" r="${.78*CELL}"/><circle cx="${gx(5.2)}" cy="${gy(4.6)}" r="${.78*CELL}"/>
        <path d="M${gx(3.4)} ${gy(4.6)} L${gx(4.1)} ${gy(3.4)} L${gx(5.0)} ${gy(3.4)} L${gx(5.2)} ${gy(4.6)} M${gx(4.1)} ${gy(3.4)} L${gx(4.3)} ${gy(4.6)} L${gx(5.0)} ${gy(3.4)} M${gx(4.0)} ${gy(3.0)} L${gx(4.1)} ${gy(3.4)} M${gx(3.8)} ${gy(3.0)} L${gx(4.3)} ${gy(3.0)} M${gx(5.0)} ${gy(3.4)} L${gx(5.3)} ${gy(2.8)}"/>
      </g>
      <g fill="#aebac7" stroke="#6b7a8a" stroke-width="1">
        <path d="M${gx(4.4)} ${gy(2.0)} L${gx(4.4)} ${gy(1.35)} L${gx(4.95)} ${gy(1.25)} L${gx(5.3)} ${gy(0.75)} L${gx(6.1)} ${gy(0.75)} L${gx(6.5)} ${gy(1.3)} L${gx(6.5)} ${gy(2.0)} Z"/>
        <circle cx="${gx(4.9)}" cy="${gy(2.0)}" r="7" fill="#5d6b79"/><circle cx="${gx(6.0)}" cy="${gy(2.0)}" r="7" fill="#5d6b79"/>
      </g>`;
    const scene = `
    ${D.plate({x:20,y:34,w:300,h:300,label:'ENTRADA 448×448 · GRADE S = 7',s:0,n:0,hot:[0]})}
    <rect x="${GX0}" y="${GY0}" width="${7*CELL}" height="${7*CELL}" fill="#eef2f6" stroke="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>
    <g ${D.dat({s:0,n:0,hot:[]})}>${sil}</g>
    ${GT.map(g=>R(g.b,{col:CLS[g.k].c, dash:'4 3', w:1.3, d:{s:0,n:0,hot:[]}})).join('')}
    ${grid}
    ${GT.map(g=>{ const m = ctr(g.b), c = Math.floor(m[0]), r = Math.floor(m[1]);
      return `<rect x="${GX0+c*CELL}" y="${GY0+r*CELL}" width="${CELL}" height="${CELL}" fill="${CLS[g.k].c}" fill-opacity=".28" stroke="${CLS[g.k].c}" stroke-width="2" ${D.dat({s:0,n:0,hot:[]})}/><circle cx="${gx(m[0])}" cy="${gy(m[1])}" r="4" fill="${CLS[g.k].c}" stroke="#fff" stroke-width="1.5" ${D.dat({s:0,n:0,hot:[]})}/>`; }).join('')}
    ${D.scan({x0:GX0,y0:GY0,w:CELL,h:CELL,dx:CELL,dy:CELL,nx:7,ny:7,ms:260,s:0,n:0})}
    ${GT.map(g=>D.txt(gx(g.b[0])+3, gy(g.b[1])-4, CLS[g.k].t, {a:'start', size:10, fill:CLS[g.k].c, w:700, s:0, n:0})).join('')}
    ${D.txt(170,326,'a célula que contém o centro do objeto é a responsável',{c:'t2',s:0,n:0,size:10})}
    <!-- passo 4: duas caixas da célula do cão -->
    <g class="ypb">${R(PB[0].b,{col:'#c2416b', w:2.6, d:{s:3,n:3,hot:[3]}})}${R(PB[1].b,{col:'#c2416b', w:1.6, dash:'5 3', d:{s:3,n:3,hot:[3]}})}
    ${D.txt(gx(PB[0].b[0])+2, gy(PB[0].b[3])+12, 'caixa 1 · conf ' + String(f2(PB[0].iou)).replace('.',','), {a:'start', size:10, w:700, fill:'#8e2149', s:3, n:3})}
    ${D.txt(gx(PB[0].b[0])+104, gy(PB[0].b[3])+12, 'caixa 2 (tracejada) · conf ' + String(f2(PB[1].iou)).replace('.',','), {a:'start', size:9.5, fill:'#8e2149', s:3, n:3})}</g>
    <!-- passo 5: mapa de classes -->
    ${CMAP.map(([c,r,k])=>`<rect class="ycm" x="${GX0+c*CELL+1}" y="${GY0+r*CELL+1}" width="${CELL-2}" height="${CELL-2}" fill="${CLS[k].c}" fill-opacity=".34" ${D.dat({s:4,n:4,hot:[]})}/>`).join('')}
    <!-- passo 6: candidatas do NMS -->
    ${CAND.map(c=>`<g class="yph" data-ph="${c.ph}" data-keep="${c.keep?1:0}">${R(c.b,{col:CLS[c.k].c, w:c.keep?2.4:1.5, d:{s:5,n:5,hot:[]}})}</g>`).join('')}`;
    /* ---------- rede (Fig. 3) ---------- */
    const CY = 132, BASE = 200;
    const NT = [{x:356,w:70,d:8,dims:'448×448×3',a:'',b:''},{x:452,w:50,d:14,dims:'112×112×192',a:'1 conv',b:'7×7 /2'},{x:536,w:40,d:16,dims:'56×56×256',a:'1 conv',b:'3×3'},
      {x:610,w:30,d:20,dims:'28×28×512',a:'4 conv',b:'1×1, 3×3'},{x:676,w:22,d:26,dims:'14×14×1024',a:'10 conv',b:'1×1, 3×3'},{x:738,w:14,d:30,dims:'7×7×1024',a:'6 conv',b:'3×3, /2'},{x:796,w:14,d:30,dims:'7×7',a:'2 conv',b:'3×3'}];
    let net = D.plate({x:340,y:34,w:604,h:204,label:'REDE · FIG. 3: 24 CONVOLUÇÕES + 2 DENSAS',s:1,n:1,hot:[1]});
    NT.forEach((T,i)=>{
      const y = CY - T.w/2;
      net += D.tensor({x:T.x, y, w:T.w, h:T.w, d:T.d, slices:i?3:0, s:i?1:0, n:i?1:0, badge:i===1?undefined:false, label:'', dims:T.dims, ly:BASE-(y+T.w), hot:i?[1]:[0,1],
        inner: i===0 ? `<rect x="${T.x+3}" y="${y+3}" width="${T.w-6}" height="${T.w-6}" fill="url(#hatch)" opacity=".4"/>` : ''});
      if (i){ const P = NT[i-1]; net += D.edge([[P.x+P.w+P.d+2, CY-P.d*.31],[T.x-2, CY-T.d*.31]], {s:1, n:1, r:0, flow:i===1?2:1});
        net += D.txt(T.x+(T.w+T.d)/2, 64, T.a, {c:'tmb', s:1, n:1, hot:[1], size:10}) + D.txt(T.x+(T.w+T.d)/2, 77, T.b, {c:'tm', s:1, n:1, size:9.5}); }
    });
    net += `
    ${D.scan({x0:356,y0:CY-35,w:12,h:12,dx:9.67,dy:9.67,nx:7,ny:7,ms:260,s:1,n:1})}
    ${D.txt(391,64,'leaky ReLU',{c:'tmb',s:1,n:1,hot:[1],size:10})}${D.txt(391,77,'0,1·x se x < 0',{c:'tm',s:1,n:1,size:9.5})}
    ${D.edge([[842,CY-9],[854,CY]],{s:2,n:2,flow:false})}
    ${D.box({x:856,y:CY-36,w:12,h:72,t:'',rx:3,s:2,hot:[2]})}
    ${D.txt(862,64,'2 FC',{c:'tmb',s:2,n:2,hot:[2],size:10})}${D.txt(862,BASE+13,'4096',{c:'tm',s:2,n:2,size:9.5})}
    ${D.edge([[870,CY],[882,CY]],{s:2,n:2,flow:false})}
    ${D.tensor({x:884,y:CY-17,w:34,h:34,d:12,s:2,n:2,slices:3,label:'',dims:'7×7×30',ly:BASE-(CY+17),
      inner:[1,2,3,4,5,6].map(i=>`<path d="M${f1(884+i*34/7)} ${CY-17} V${CY+17} M884 ${f1(CY-17+i*34/7)} H918" stroke="#fff" stroke-width=".7" opacity=".8"/>`).join('')+`<rect x="${f1(884+2*34/7)}" y="${f1(CY-17+4*34/7)}" width="${f1(34/7)}" height="${f1(34/7)}" fill="#1d2836"/>`})}
    ${D.txt(356,226,'pré-treino: 20 primeiras convoluções no ImageNet a 224×224 (88% top-5)',{c:'t2',a:'start',s:1,n:1,size:10})}`;
    /* ---------- vetor de uma célula ---------- */
    const VX = 352, VW = 9.3;
    let vec = D.plate({x:340,y:254,w:300,h:100,label:'UMA CÉLULA DA SAÍDA · 30 NÚMEROS',s:2,n:2,hot:[2,3,4]});
    for (let i=0;i<30;i++){ const g = i<5?0:i<10?1:2, hot = g<2?[2,3]:[2,4];
      vec += `<rect x="${f1(VX+i*VW)}" y="292" width="${f1(VW-1.2)}" height="22" rx="1.5" fill="${g===2?'#7a5bd6':'#c2416b'}" fill-opacity="${g===2?.2+.6*Math.exp(-Math.pow(i-21,2)/6):(g===0?.75:.4)}" stroke="var(--bc)" stroke-width=".6" ${D.dat({s:2,n:2,hot,style:`transition-delay:${i*18}ms`})}/>`; }
    vec += ['x','y','w','h','C','x','y','w','h','C'].map((t,i)=>D.txt(f1(VX+i*VW+VW/2-.6), 286, t, {c:'tm', s:2, n:2, size:9})).join('');
    vec += D.brace({x1:VX, x2:VX+5*VW-1.5, y:318, label:'caixa 1', s:2, n:2}) + D.brace({x1:VX+5*VW, x2:VX+10*VW-1.5, y:318, label:'caixa 2', s:2, n:2}) + D.brace({x1:VX+10*VW, x2:VX+30*VW-1.5, y:318, label:'Pr(classe | objeto), 20 classes VOC', s:2, n:2});
    vec += `<path d="M${f1(884+2.5*34/7)} ${f1(CY-17+4.5*34/7)} C ${f1(884+2.5*34/7)} 250, 640 240, 600 262" fill="none" stroke="#1d2836" stroke-width="1" stroke-dasharray="3 3" ${D.dat({s:2,n:2,hot:[]})}/>`;
    /* ---------- perda ---------- */
    const loss = `
    ${D.plate({x:340,y:370,w:300,h:96,label:'PERDA · PESOS DA SOMA DE QUADRADOS',s:6,n:6,hot:[6]})}
    ${[['λcoord = 5','erros de x, y, √w, √h pesam 5×'],['λnoobj = 0,5','confiança em células vazias pesa metade'],['√w, √h','mesmo desvio pesa mais em caixa pequena'],['𝟙obj ij','só o preditor “responsável” (maior IoU)']].map((r,j)=>
      D.txt(354,396+j*18,r[0],{c:'tmb',a:'start',s:6,n:6,hot:j<2?[6]:[],size:10.5}) + D.txt(446,396+j*18,r[1],{c:'t2',a:'start',s:6,n:6,size:10.5})).join('')}`;
    /* ---------- IoU ---------- */
    const S = 22, ox = 34 - GT[0].b[0]*S + .6*S, oy = 376 - GT[0].b[1]*S - .2*S;
    const rr = (b, st) => `<rect x="${f1(ox+b[0]*S)}" y="${f1(oy+b[1]*S)}" width="${f1((b[2]-b[0])*S)}" height="${f1((b[3]-b[1])*S)}" ${st}/>`;
    const I = [Math.max(GT[0].b[0],PB[0].b[0]), Math.max(GT[0].b[1],PB[0].b[1]), Math.min(GT[0].b[2],PB[0].b[2]), Math.min(GT[0].b[3],PB[0].b[3])];
    const aI = (I[2]-I[0])*(I[3]-I[1]), aA = (GT[0].b[2]-GT[0].b[0])*(GT[0].b[3]-GT[0].b[1]), aB = (PB[0].b[2]-PB[0].b[0])*(PB[0].b[3]-PB[0].b[1]);
    const nf2 = v => String(f2(v)).replace('.',',');
    const iouI = `
    ${D.plate({x:20,y:350,w:300,h:116,label:'IoU · CONFIANÇA',s:3,n:3,hot:[3]})}
    <g ${D.dat({s:3,n:3,hot:[3]})}>${rr(I,'fill="var(--bc)" fill-opacity=".3"')}${rr(GT[0].b,'fill="none" stroke="#c2416b" stroke-width="1.4" stroke-dasharray="4 3"')}${rr(PB[0].b,'fill="none" stroke="#c2416b" stroke-width="2.4"')}</g>
    ${D.txt(118,382,'verdade (tracejada)',{c:'t2',a:'start',s:3,n:3,size:9.5})}
    ${D.txt(118,394,'× caixa 1 (cheia)',{c:'t2',a:'start',s:3,n:3,size:9.5})}
    ${D.txt(200,414,'|A ∩ B| = '+nf2(aI)+' células²',{c:'t1',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(200,430,'|A ∪ B| = '+nf2(aA+aB-aI),{c:'t1',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(200,450,'IoU = '+nf2(aI/(aA+aB-aI)),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}`;
    /* ---------- NMS ---------- */
    const order = [...CAND].sort((a,b)=>b.s-a.s);
    const nms = `
    ${D.plate({x:656,y:254,w:288,h:212,label:'SUPRESSÃO DE NÃO MÁXIMOS',s:5,n:5,hot:[5]})}
    ${D.txt(670,280,'escore da classe, em ordem; limiar IoU 0,5 por classe',{c:'t2',a:'start',s:5,n:5,size:10})}
    ${order.map((c,j)=>{ const y = 296+j*21;
      return `<rect x="670" y="${y}" width="8" height="12" rx="2" fill="${CLS[c.k].c}" ${D.dat({s:5,n:5,hot:[]})}/>` + D.txt(684,y+10,CLS[c.k].t,{c:'t1',a:'start',s:5,n:5,size:10.5}) +
        `<rect class="grx" x="748" y="${y+1}" width="${f1(c.s*90)}" height="10" rx="2" fill="${CLS[c.k].c}" fill-opacity=".75" ${D.dat({s:5,n:5,hot:[],style:`transition-delay:${j*60}ms`})}/>` +
        D.txt(f1(752+c.s*90),y+10,String(c.s).replace('.',','),{c:'tm',a:'start',s:5,n:5,size:9.5}) +
        `<g class="yph mk" data-ph="${c.ph}" data-keep="${c.keep?1:0}">${D.txt(938,y+10,c.keep?'✓ fica':'✗ IoU '+nf2(c.io),{a:'end',size:10,w:700,fill:c.keep?'#2e7d4f':'#b0413e',s:5,n:5})}</g>`; }).join('')}
    ${D.txt(670,456,'exemplo ilustrativo (escores e caixas sintéticos)',{c:'t2',a:'start',s:5,n:5,size:9.5})}`;
    return scene + net + vec + loss + iouI + nms + D.edge([[322,CY],[352,CY]],{s:1,n:1});
  },
  onStep:(k,svg)=>{
    svg.querySelectorAll('rect.scan').forEach(r=>{ r.style.opacity = r.classList.contains('hot') ? '' : '0'; });
    svg.querySelectorAll('path.cv[data-s], g.ed[data-s]').forEach(e=>{ e.style.opacity = +e.dataset.s <= k ? '' : '0'; });
    svg.querySelectorAll('.ycm').forEach(e=>{ e.style.opacity = k===4 ? '' : '0'; });
    svg.querySelectorAll('.ypb').forEach(e=>{ e.style.opacity = k===3 || k===4 ? '' : '0'; });
    PHASE = -1;
    svg.querySelectorAll('.yph').forEach(g=>{ g.style.opacity = k>=6 ? (g.classList.contains('mk') || g.dataset.keep==='1' ? '' : '.1') : (g.classList.contains('mk') ? '0' : ''); });
  },
  tick:(t,k,svg)=>{
    if (k!==5) return;
    const ph = Math.floor(t/1100) % 5; if (ph===PHASE) return; PHASE = ph;
    svg.querySelectorAll('.yph').forEach(g=>{ const done = +g.dataset.ph <= ph, mk = g.classList.contains('mk');
      g.style.transition = 'opacity .45s'; g.style.opacity = mk ? (done ? '1' : '0') : (done && g.dataset.keep!=='1' ? '.1' : ''); });
  },
  steps:[
    {t:'Grade S × S', d:'$S=7$', cap:'A imagem (redimensionada para 448×448) é dividida numa <b>grade 7×7</b>. Se o centro de um objeto cai numa célula, <b>aquela célula é a responsável</b> por detectá-lo. Na cena, o cão, a bicicleta e o carro têm o centro em três células diferentes. Cada célula vê, através da rede, a imagem inteira: por isso o YOLO erra menos o fundo que métodos baseados em regiões.',
      sym:[['S','células por lado da grade'],['\\text{responsável}','célula que contém o centro do objeto']], ex:'448/7=64\\text{ pixels por célula}'},
    {t:'Rede: 24 conv + 2 FC', d:'inspirada na GoogLeNet', cap:'Uma única rede convolucional faz tudo: <b>24 camadas convolucionais</b> (reduções 1×1 seguidas de 3×3, no lugar dos módulos inception) e <b>2 densas</b>. A resolução cai de 448 para 7 por convoluções e max-pools com passo 2. A ativação é a <b>leaky ReLU</b> (0,1·x para x negativo), menos a última camada, que é linear. As 20 primeiras convoluções foram pré-treinadas na classificação do ImageNet.',
      sym:[['1\\times1','reduz canais antes da 3×3'],['\\phi(x)','leaky ReLU, inclinação 0,1']], ex:'448\\xrightarrow{/2}224\\xrightarrow{\\text{pool}}112\\to56\\to28\\to14\\to7'},
    {t:'Saída 7×7×30', d:'$S\\times S\\times(5B+C)$', cap:'A última camada devolve um tensor <b>7×7×30</b>: um vetor de 30 números por célula. São <b>B = 2 caixas</b>, cada uma com 5 números (centro x, y relativo à célula, largura e altura relativas à imagem, e a confiança C), mais <b>20 probabilidades de classe</b> (as classes do PASCAL VOC), uma vez por célula, compartilhadas pelas duas caixas.',
      sym:[['B','caixas por célula (2)'],['C','classes (20)']], ex:'7\\times7\\times(5\\cdot2+20)=1\\,470\\text{ saídas}'},
    {t:'Caixas e confiança', d:'$\\Pr(\\text{Obj})\\cdot\\text{IoU}$', cap:'A <b>confiança</b> de uma caixa deve valer Pr(objeto) × IoU entre a caixa prevista e a verdadeira: zero se não há objeto, e a qualidade do encaixe se há. O <b>IoU</b> (interseção sobre união) mede o quanto as duas se sobrepõem. A célula do cão propõe duas caixas; no treino, a de maior IoU vira a “responsável” e só ela é corrigida, o que especializa os dois preditores.',
      sym:[['\\text{IoU}','área da interseção ÷ área da união'],['\\Pr(\\text{Obj})','1 se há objeto na célula, 0 se não']], ex:'\\text{IoU}=\\frac{|A\\cap B|}{|A\\cup B|}\\in[0,1]'},
    {t:'Escore por classe', d:'$\\Pr(\\text{Classe}_i)\\cdot\\text{IoU}$', cap:'No teste, multiplicam-se as probabilidades condicionais de classe da célula pela confiança de cada caixa. O resultado é um <b>escore específico por classe</b>, que mede ao mesmo tempo a chance de a classe estar na caixa e o quão bem a caixa se ajusta ao objeto. O mapa colorido mostra a classe dominante prevista em cada célula.',
      sym:[['\\Pr(\\text{Classe}_i\\mid\\text{Obj})','probabilidade condicional, por célula'],['\\text{escore}','classe × confiança']], ex:'0{,}9\\times0{,}8=0{,}72'},
    {t:'Supressão de não máximos', d:'NMS', cap:'Objetos grandes ou na fronteira entre células são detectados por várias caixas. A <b>supressão de não máximos</b> resolve: ordena as caixas pelo escore, fica com a melhor e descarta as da mesma classe que a sobrepõem com IoU acima de um limiar. Os autores notam que o NMS acrescenta 2 a 3 pontos de mAP ao YOLO; em métodos como R-CNN ele é ainda mais crítico.',
      sym:[['b^{*}','caixa de maior escore'],['\\tau','limiar de IoU (0,5 no exemplo)']], ex:'\\text{IoU}(b,b^{*})>\\tau\\;\\Rightarrow\\;b\\text{ é descartada}', ms:6200},
    {t:'Função de perda', d:'soma de quadrados ponderada', cap:'O treino minimiza uma <b>soma de erros quadráticos</b> sobre as 1 470 saídas. Dois pesos corrigem desequilíbrios: <b>λcoord = 5</b> aumenta o peso da localização e <b>λnoobj = 0,5</b> reduz o das muitas células sem objeto, que dominariam o gradiente. Prever <b>√w e √h</b> faz o mesmo desvio pesar mais numa caixa pequena. Treino: cerca de 135 épocas no VOC 2007 + 2012, com dropout 0,5 e aumento de dados.',
      sym:[['\\lambda_{\\text{coord}},\\lambda_{\\text{noobj}}','5 e 0,5'],['\\mathbf{1}^{\\text{obj}}_{ij}','1 se o preditor j da célula i é o responsável']], ex:'(\\sqrt{0{,}09}-\\sqrt{0{,}04})^{2}=0{,}01\\;>\\;(\\sqrt{0{,}64}-\\sqrt{0{,}59})^{2}\\approx0{,}001'}
  ],
  fm:[
    {n:0, tex:'\\text{célula responsável}=\\big(\\lfloor S\\,x_c\\rfloor,\\;\\lfloor S\\,y_c\\rfloor\\big),\\qquad S=7', lbl:'o centro (x_c, y_c), normalizado em [0, 1], escolhe a célula'},
    {n:1, tex:'\\phi(x)=\\begin{cases}x,&x>0\\\\0{,}1\\,x,&\\text{caso contrário}\\end{cases}', lbl:'leaky ReLU em todas as camadas, menos a última (linear)'},
    {n:2, tex:'S\\times S\\times(B\\cdot5+C)=7\\times7\\times(2\\cdot5+20)=7\\times7\\times30', lbl:'formato do tensor de saída'},
    {n:3, tex:'C=\\Pr(\\text{Obj})\\cdot\\text{IoU}^{\\text{verdade}}_{\\text{prev}},\\qquad \\text{IoU}=\\frac{|A\\cap B|}{|A\\cup B|}', lbl:'confiança de cada caixa'},
    {n:4, tex:'\\Pr(\\text{Classe}_i\\mid\\text{Obj})\\cdot\\Pr(\\text{Obj})\\cdot\\text{IoU}=\\Pr(\\text{Classe}_i)\\cdot\\text{IoU}', lbl:'escore específico por classe, no teste'},
    {n:5, tex:'b^{*}=\\arg\\max_b s_b;\\quad \\text{descarta } b\\;\\text{ se }\\;\\text{IoU}(b,b^{*})>\\tau', lbl:'supressão de não máximos, repetida por classe'},
    {n:6, tex:'\\lambda_{\\text{coord}}\\sum_{i=0}^{S^2}\\sum_{j=0}^{B}\\mathbf{1}^{\\text{obj}}_{ij}\\Big[(x_i-\\hat x_i)^2+(y_i-\\hat y_i)^2+\\big(\\sqrt{w_i}-\\sqrt{\\hat w_i}\\big)^2+\\big(\\sqrt{h_i}-\\sqrt{\\hat h_i}\\big)^2\\Big]', lbl:'localização, com raízes nas dimensões'},
    {n:6, tex:'+\\sum_{i,j}\\mathbf{1}^{\\text{obj}}_{ij}\\big(C_i-\\hat C_i\\big)^2+\\lambda_{\\text{noobj}}\\sum_{i,j}\\mathbf{1}^{\\text{noobj}}_{ij}\\big(C_i-\\hat C_i\\big)^2+\\sum_{i}\\mathbf{1}^{\\text{obj}}_{i}\\sum_{c}\\big(p_i(c)-\\hat p_i(c)\\big)^2', lbl:'confiança (com e sem objeto) e classes; λcoord = 5, λnoobj = 0,5'}
  ],
  charts:[
    {name:'Velocidade × precisão', prov:'paper', note:'Tabela 1 do artigo: mAP no PASCAL VOC 2007 (teste) contra quadros por segundo numa GPU Titan X, em escala log. À direita da linha tracejada (30 FPS) está o tempo real. O YOLO é o único detector de alta precisão nessa região; o Fast YOLO é o mais rápido de todos. Fast e Faster R-CNN são mais precisos, mas lentos.',
      fn: api => {
        const {ctx, TOK, SER, nf} = api;
        const G = {y:{t:'YOLO', c:SER[0]}, r:{t:'família R-CNN', c:SER[1]}, d:{t:'DPM', c:'#8a96a3'}};
        const P = [
          {t:'100Hz DPM', g:'d', f:100, m:16.0, dx:-8, dy:4, a:'right'},{t:'30Hz DPM', g:'d', f:30, m:26.1, dx:8, dy:10, a:'left'},
          {t:'Fast YOLO', g:'y', f:155, m:52.7, dx:-8, dy:16, a:'right'},{t:'YOLO', g:'y', f:45, m:63.4, dx:8, dy:4, a:'left'},
          {t:'Fastest DPM', g:'d', f:15, m:30.4, dx:-8, dy:-4, a:'right'},{t:'R-CNN Minus R', g:'r', f:6, m:53.5, dx:-8, dy:4, a:'right'},
          {t:'Fast R-CNN', g:'r', f:.5, m:70.0, dx:8, dy:4, a:'left'},{t:'Faster R-CNN VGG-16', g:'r', f:7, m:73.2, dx:0, dy:-10, a:'center'},
          {t:'Faster R-CNN ZF', g:'r', f:18, m:62.1, dx:-8, dy:12, a:'right'},{t:'YOLO VGG-16', g:'y', f:21, m:66.4, dx:-2, dy:-10, a:'right'}];
        const F = api.frame({l:40, r:14, t:14, b:38, xmin:.3, xmax:300, ymin:10, ymax:80, xlog:true, xt:[1,10,100], xf:v=>String(v), yt:[20,40,60,80], yf:v=>v+'%', xl:'quadros por segundo (escala log)', yl:'mAP', xgrid:true});
        api.legend(Object.values(G).map(g=>({name:g.t, col:g.c, type:'dt'})));
        api.table(['Detector','mAP (%)','FPS'], P.map(p=>[p.t, nf(p.m,1), nf(p.f, p.f<1?1:0)]));
        const t0 = api.now(); let hv = -1;
        function draw(){
          const t = (api.now()-t0)/1800; api.clear(); F.draw();
          const xr = F.X(30); ctx.save(); ctx.fillStyle = SER[0]; ctx.globalAlpha = .06; ctx.fillRect(xr, F.y0, F.x1-xr, F.y1-F.y0); ctx.globalAlpha = 1;
          ctx.strokeStyle = TOK.t2; ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(xr, F.y0); ctx.lineTo(xr, F.y1); ctx.stroke(); ctx.restore();
          api.text('tempo real (30 FPS)', xr+4, F.y0+10, {size:10, col:TOK.t2, weight:600});
          P.forEach((p,i)=>{ const q = api.ease((t-i*.06)*2.2); if (q<=0) return; const x = F.X(p.f), y = F.Y(p.m);
            ctx.globalAlpha = q*(hv>=0 && hv!==i ? .35 : 1); api.dot(x, y, hv===i ? 6 : 4.5, G[p.g].c);
            api.text(p.t, x+p.dx, y+p.dy, {align:p.a, size:p.g==='y'?10.5:9.5, weight:p.g==='y'?700:500, col:p.g==='y'?TOK.t1:TOK.t2}); ctx.globalAlpha = 1; });
          return t < 1.6;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv=-1; api.untip(); draw(); return; } let b=-1, bd=1e9; P.forEach((p,i)=>{ const d = Math.hypot(F.X(p.f)-x, F.Y(p.m)-y); if (d<bd){ bd=d; b=i; } });
          if (bd>22){ hv=-1; api.untip(); draw(); return; } hv=b; draw(); const p = P[b];
          api.tip(`<b>${p.t}</b><br>mAP: ${nf(p.m,1)}%<br>${nf(p.f, p.f<1?1:0)} FPS${p.f>=30?' · tempo real':''}`, x, y); });
        return {};
      }},
    {name:'IoU e NMS ao vivo', prov:'calc', note:'Cálculo exato sobre uma cena sintética: caixas candidatas com escores sorteados (semente fixa) em volta de três objetos. O NMS percorre as caixas em ordem de escore; para cada uma, compara o IoU com as caixas já aceitas da mesma classe e descarta se passar de 0,5. Passe o mouse sobre uma caixa para ver o escore e o IoU com a caixa verdadeira.',
      fn: api => {
        const {ctx, TOK, nf, W, H} = api, rnd = api.rng(11);
        const SS = Math.min(H-24, 206), X0 = 10, Y0 = 12, u = SS/7;
        const T = [{k:'cao', b:[0.6,3.4,3.4,6.7]},{k:'bic', b:[2.9,2.4,6.3,5.3]},{k:'car', b:[4.1,0.4,6.7,2.1]}];
        const C = []; T.forEach(g=>{ const n = g.k==='bic'?4:3; for (let i=0;i<n;i++){ const j = .35*(i?1:.3), b = g.b.map((v,q)=>v + (rnd()-.5)*2*j*(q%2?1:1.2)); C.push({k:g.k, b, s:Math.round((i? .3+.5*rnd() : .75+.2*rnd())*100)/100, gt:g.b}); } });
        C.sort((a,b)=>b.s-a.s); C.forEach((c,i)=>{ c.id = i; c.ig = iou(c.b, c.gt); });
        const EV = []; const acc = []; C.forEach(c=>{ const peers = acc.filter(a=>a.k===c.k); let sup = null; for (const a of peers){ const v = iou(a.b, c.b); EV.push({c, a, v, sup:v>.5}); if (v>.5){ sup = a; break; } } if (!peers.length) EV.push({c, a:null}); c.keep = !sup; c.by = sup; if (!sup) acc.push(c); });
        api.legend(Object.values(CLS).map(c=>({name:c.t, col:c.c})));
        api.table(['Caixa','Classe','Escore','IoU com a verdade','Decisão'], C.map(c=>[`#${c.id+1}`, CLS[c.k].t, nf(c.s,2), nf(c.ig,2), c.keep?'fica':`descartada (IoU ${nf(iou(c.by.b,c.b),2)} com #${c.by.id+1})`]));
        const t0 = api.now(), DT = 700; let hv = -1;
        const BX = b => [X0+b[0]*u, Y0+b[1]*u, (b[2]-b[0])*u, (b[3]-b[1])*u];
        function draw(){
          const e = api.STILL ? EV.length : Math.floor((api.now()-t0)/DT); api.clear();
          ctx.fillStyle = '#eef2f6'; ctx.fillRect(X0, Y0, SS, SS); ctx.strokeStyle = 'rgba(125,139,153,.35)'; ctx.lineWidth = .7;
          for (let i=1;i<7;i++){ ctx.beginPath(); ctx.moveTo(X0+i*u, Y0); ctx.lineTo(X0+i*u, Y0+SS); ctx.moveTo(X0, Y0+i*u); ctx.lineTo(X0+SS, Y0+i*u); ctx.stroke(); }
          T.forEach(g=>{ const [x,y,w,h] = BX(g.b); ctx.save(); ctx.setLineDash([4,3]); ctx.strokeStyle = '#5f6b78'; ctx.lineWidth = 1.2; ctx.strokeRect(x,y,w,h); ctx.restore(); });
          const st = new Map(); const cur = EV[Math.min(e, EV.length-1)];
          EV.slice(0, e).forEach(ev=>{ if (ev.sup) st.set(ev.c.id, 'x'); else if (!st.has(ev.c.id) && ev.c.keep && (ev.a===null || EV.filter(q=>q.c===ev.c).pop()===ev)) st.set(ev.c.id, 'ok'); });
          C.forEach(c=>{ const s = st.get(c.id), [x,y,w,h] = BX(c.b); ctx.save(); ctx.strokeStyle = CLS[c.k].c; ctx.globalAlpha = s==='x' ? .15 : (hv>=0 && hv!==c.id ? .35 : 1); ctx.lineWidth = s==='ok' ? 2.6 : 1.3; if (!s) ctx.setLineDash([3,2]); ctx.strokeRect(x,y,w,h); ctx.restore(); });
          if (e < EV.length && cur){ const [x,y,w,h] = BX(cur.c.b); ctx.save(); ctx.strokeStyle = TOK.t1; ctx.lineWidth = 2.4; ctx.strokeRect(x,y,w,h); if (cur.a){ const [a,b,c2,d] = BX(cur.a.b); ctx.setLineDash([2,2]); ctx.strokeRect(a,b,c2,d); } ctx.restore(); }
          /* lista à direita */
          const LX = X0+SS+14, rh = Math.min(17, (H-40)/C.length);
          api.text('caixa · escore · decisão', LX, Y0+6, {size:10, weight:700, col:TOK.t1});
          C.forEach((c,i)=>{ const y = Y0+16+i*rh, s = st.get(c.id); ctx.fillStyle = CLS[c.k].c; ctx.globalAlpha = s==='x' ? .3 : 1; ctx.fillRect(LX, y+3, 7, 9); ctx.globalAlpha = 1;
            api.text(`#${c.id+1} ${nf(c.s,2)}`, LX+11, y+11, {size:10, col:s==='x'?TOK.t2:TOK.t1, weight:cur&&cur.c===c&&e<EV.length?700:500});
            if (s) api.text(s==='ok'?'✓':'✗', W-10, y+11, {align:'right', size:11, weight:700, col:s==='ok'?'#2e7d4f':'#b0413e'}); });
          const msg = e >= EV.length ? `${C.filter(c=>c.keep).length} de ${C.length} caixas ficam` : cur.a ? `IoU(#${cur.c.id+1}, #${cur.a.id+1}) = ${nf(cur.v,2)} ${cur.sup?'> 0,5 → descarta':'≤ 0,5 → segue'}` : `#${cur.c.id+1}: primeira ${CLS[cur.c.k].t} → fica`;
          api.text(msg, X0, H-2, {size:10.5, weight:700, col:TOK.t1});
          return e < EV.length + 1;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv=-1; api.untip(); draw(); return; } let b=-1, ba=1e9; C.forEach(c=>{ const [bx,by,w,h] = BX(c.b); if (x>=bx&&x<=bx+w&&y>=by&&y<=by+h&&w*h<ba){ ba=w*h; b=c.id; } });
          if (b<0){ hv=-1; api.untip(); draw(); return; } hv=b; draw(); const c = C[b]; api.tip(`<b>#${c.id+1} · ${CLS[c.k].t}</b><br>escore: ${nf(c.s,2)}<br>IoU com a verdade: ${nf(c.ig,2)}<br>${c.keep?'fica':'descartada pelo NMS'}`, x, y); });
        return {};
      }}
  ],
  cards:{
    oque:'Detector de objetos de um estágio: uma rede convolucional prevê, numa só passada, caixas e classes para todas as células de uma grade 7×7. Nada de propostas de região nem de classificador separado.',
    intuicao:'Em vez de “onde pode haver objeto?” e depois “o que é?”, a rede responde as duas perguntas juntas para cada célula. Por ver a imagem inteira, usa o contexto e confunde menos fundo com objeto (4,75% dos erros contra 13,6% no Fast R-CNN, Fig. 4 do artigo).',
    quando:'Quando a velocidade importa: vídeo, robótica, câmeras e dispositivos embarcados. As versões seguintes (YOLO9000, YOLOv3 e sucessoras) viraram padrão em detecção em tempo real.',
    limite:'Cada célula prevê só 2 caixas e 1 classe: objetos pequenos em grupo (bandos de pássaros) escapam. Localiza pior que Faster R-CNN, a perda trata erros em caixas grandes e pequenas de forma parecida, e formatos incomuns generalizam mal.',
    custo:'45 FPS (YOLO) e 155 FPS (Fast YOLO, 9 convoluções) numa Titan X, com 63,4% e 52,7% de mAP no VOC 2007. Saída de só 1 470 números por imagem.'
  },
  refs:[
    {k:'paper', t:'Redmon, J.; Divvala, S.; Girshick, R.; Farhadi, A. (2016). You only look once: unified, real-time object detection. CVPR 2016, 779–788. arXiv:1506.02640.', u:'https://doi.org/10.1109/CVPR.2016.91'},
    {k:'paper', t:'Everingham, M.; Van Gool, L.; Williams, C. K. I.; Winn, J.; Zisserman, A. (2010). The PASCAL Visual Object Classes (VOC) challenge. International Journal of Computer Vision, 88(2), 303–338.', u:'https://doi.org/10.1007/s11263-009-0275-4'},
    {k:'paper', t:'Ren, S.; He, K.; Girshick, R.; Sun, J. (2015). Faster R-CNN: towards real-time object detection with region proposal networks. NeurIPS 2015. arXiv:1506.01497.', u:'https://arxiv.org/abs/1506.01497'},
    {k:'paper', t:'Girshick, R. (2015). Fast R-CNN. ICCV 2015. arXiv:1504.08083.', u:'https://arxiv.org/abs/1504.08083'},
    {k:'read', t:'Redmon, J.; Farhadi, A. (2017). YOLO9000: better, faster, stronger. CVPR 2017. arXiv:1612.08242.', u:'https://arxiv.org/abs/1612.08242'},
    {k:'read', t:'Redmon, J.; Farhadi, A. (2018). YOLOv3: an incremental improvement. arXiv:1804.02767.', u:'https://arxiv.org/abs/1804.02767'}
  ],
  books:[['d2l','Computer Vision — Object Detection and Bounding Boxes; Anchor Boxes (IoU, NMS)'],['geron','Cap. 14 — Object Detection (YOLO, NMS)'],['szeliski','Cap. 6 — Recognition (object detection)'],['prince','Cap. 10 — Convolutional networks (object detection)'],['bishop','Cap. 10 — Convolutional Networks (object detection)']]
});
})();
