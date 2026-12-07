/* U-Net — Ronneberger, Fischer & Brox (2015), U-Net: Convolutional Networks for Biomedical Image Segmentation (MICCAI 2015).
   Diagrama: o "U" da Fig. 1 com as formas reais (572² → 388², 64 a 1024 canais), max-pool, up-conv 2×2, copiar e recortar,
   conv 1×1; insets do mapa de pesos (Eq. 2) e da estratégia overlap-tile (Fig. 2).
   Gráficos: IoU do ISBI 2015 (Tabela 2, artigo), mapa de pesos da Eq. 2 (cálculo) e tamanhos ao longo do U (cálculo). */
(function(){
/* ---------- geometria do U ---------- */
const WC = {1:3, 2:3, 64:8, 128:11, 256:14, 512:17, 1024:21};
const HS = s => 130*Math.pow(s/572, .6);
const YC = [110, 238, 340, 418, 490];
const G = 26;
const L = [], R = [];          // mapas do caminho contrativo e do expansivo
(function(){
  let x = 120;
  L.push({x, l:0, c:1, s:572, k:'in'}); x += WC[1]+G;
  L.push({x, l:0, c:64, s:570, k:'c'}); x += WC[64]+G;
  L.push({x, l:0, c:64, s:568, k:'c'});
  const SZ = [[284,282,280],[140,138,136],[68,66,64],[32,30,28]];
  for (let l=1;l<=4;l++){
    const prev = L[L.length-1], c = 64*Math.pow(2,l), sz = SZ[l-1];
    let xx = prev.x;
    L.push({x:xx, l, c:prev.c, s:sz[0], k:'pool'}); xx += WC[prev.c]+G;
    L.push({x:xx, l, c, s:sz[1], k:'c'}); xx += WC[c]+G;
    L.push({x:xx, l, c, s:sz[2], k:'c'});
  }
  const UP = [[56,54,52],[104,102,100],[200,198,196],[392,390,388]];
  let low = L[L.length-1];
  for (let l=3;l>=0;l--){
    const c = 64*Math.pow(2,l), sz = UP[3-l];
    const up = {x:low.x, l, c, s:sz[0], k:'up'};
    R.push({x:up.x-WC[c], l, c, s:sz[0], k:'copy'}); R.push(up);
    let xx = up.x+WC[c]+G;
    R.push({x:xx, l, c, s:sz[1], k:'c'}); xx += WC[c]+G;
    R.push({x:xx, l, c, s:sz[2], k:'c'});
    low = R[R.length-1];
  }
  R.push({x:low.x+WC[64]+G, l:0, c:2, s:388, k:'out'});
})();
const ENC = {0:568, 1:280, 2:136, 3:64}, DEC = {0:392, 1:200, 2:104, 3:56};

/* ---------- células sintéticas (miniaturas e mapa de pesos) ---------- */
const CELLS = [[34,36,18],[70,30,17],[62,68,20],[102,62,16],[100,20,12],[22,80,12]];   // (cx, cy, r) em pixels, imagem 128 × 96
const IW = 128, IH = 96, W0 = 10, SIG = 5;
function cellInfo(px, py){
  const d = CELLS.map(c=>Math.hypot(px-c[0], py-c[1])-c[2]);
  const inside = d.findIndex(v=>v<=0);
  const s = d.map(v=>Math.max(0,v)).sort((a,b)=>a-b);
  return {inside, d1:s[0], d2:s[1]};
}
const FG = (()=>{ let n = 0; for (let y=0;y<IH;y++) for (let x=0;x<IW;x++) if (cellInfo(x+.5,y+.5).inside>=0) n++; return n/(IW*IH); })();
const WCF = .5/FG, WCB = .5/(1-FG);         // w_c: inverso da frequência da classe, média 1
function weight(px, py){
  const c = cellInfo(px, py);
  if (c.inside>=0) return {w:WCF, d1:0, d2:0, fg:true, cell:c.inside};
  return {w:WCB + W0*Math.exp(-((c.d1+c.d2)**2)/(2*SIG*SIG)), d1:c.d1, d2:c.d2, fg:false};
}
const WMAX = W0 + WCB;
/* miniatura de entrada (microscopia sintética) e máscara de saída */
const thumb = (i, j, n) => { const px = (j+.5)/n*IW, py = (i+.5)/n*IH*1; const c = cellInfo(px, py*IH/IH); const ring = CELLS.reduce((m,q)=>Math.max(m, Math.exp(-((Math.hypot(px-q[0],py-q[1])-q[2])**2)/18)),0); return Math.min(1, .12 + (c.inside>=0?.38:0) + .55*ring); };
const mask = (i, j, n) => { const px = (j+.5)/n*IW, py = (i+.5)/n*IH; const c = cellInfo(px, py); if (c.inside<0) return 0; const q = CELLS[c.inside]; return Math.hypot(px-q[0],py-q[1]) < q[2]-4 ? 1 : .35; };

DL.model({
  id:'unet', name:'U-Net', full:'U-Net: Convolutional Networks for Biomedical Image Segmentation', year:2015,
  authors:'Olaf Ronneberger, Philipp Fischer & Thomas Brox', venue:'MICCAI 2015 (LNCS 9351)',
  fam:'cnn', tipo:'sup', apps:['vis'], parent:'alexnet',
  summary:'Segmentação pixel a pixel com poucas imagens anotadas: um caminho contrativo captura o contexto, um caminho expansivo simétrico recupera a resolução, e cópias dos mapas de alta resolução atravessam o "U" para localizar bordas com precisão. Venceu o desafio de rastreamento de células do ISBI 2015 por larga margem.',
  diaTitle:'o U da Fig. 1 com as formas reais',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb;
    const bd = (x, y, n, st) => `<g ${D.dat({s:st,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const top = m => YC[m.l]-HS(m.s)/2, bot = m => YC[m.l]+HS(m.s)/2;
    let s = '';
    /* miniatura de entrada + varredura */
    s += D.grid({x:18,y:72,rows:14,cols:14,cell:5,gap:.4,neutral:true,vals:(i,j)=>thumb(i,j,14),s:0,n:0,badge:false,id:'unIn'});
    s += `<rect x="${18+75.6*.161}" y="${72+75.6*.161}" width="${75.6*.678}" height="${75.6*.678}" rx="1.5" fill="none" stroke="var(--bc)" stroke-width="1.4" stroke-dasharray="4 3" ${D.dat({s:0,n:5,hot:[0,6]})}/>`;
    s += D.txt(56,166,'bloco 572 × 572',{c:'tm',s:0,n:0,size:10}) + D.txt(56,179,'saída: centro 388²',{c:'tm',s:0,n:5,size:10});
    s += D.scan({x0:18,y0:72,w:16.2,h:16.2,dx:5.4,dy:5.4,nx:12,ny:12,s:0,n:0,ms:160});
    s += bd(14,68,0,0);
    s += D.edge([[98,110],[118,110]],{s:0,n:0,flow:1});
    /* caminho contrativo */
    L.forEach((m,i)=>{
      const st = m.k==='in' ? 0 : (m.l===4 ? 2 : 1), hot = m.k==='in' ? [0,1] : (m.l===4 ? [2] : [1]);
      s += D.box({x:m.x,y:top(m),w:WC[m.c],h:HS(m.s),t:'',rx:1.5,s:st,n:st,hot,badge:false,c:m.k==='pool'?'soft':(m.l===4?'dark':'')});
      if (m.k!=='pool') s += D.txt(m.x+WC[m.c]/2, top(m)-5, String(m.c), {c:'tm',s:st,n:st,size:10});
      s += D.txt(m.x+WC[m.c]/2, bot(m)+12, m.s+'²', {c:'tm',s:st,n:st,size:10});
      const nx = L[i+1];
      if (nx && nx.l===m.l) s += D.edge([[m.x+WC[m.c]+2, YC[m.l]],[nx.x-2, YC[m.l]]],{s:Math.max(st,1),n:1,hot,flow:1});
      if (nx && nx.l===m.l+1){ const xc = m.x+WC[m.c]/2; s += D.edge([[xc, bot(m)+15],[xc, top(nx)-14]],{s:nx.l===4?2:1,n:6,hot:nx.l===4?[2]:[1],flow:1}); }
    });
    s += bd(L[3].x-12, top(L[3])+6, 1, 1);
    s += bd(L[L.length-3].x-12, top(L[L.length-3])+4, 2, 2);
    s += D.txt(L[L.length-2].x+10, 527, 'dropout no fim do caminho contrativo',{c:'tm',s:2,n:2,size:10});
    /* caminho expansivo */
    R.forEach((m,i)=>{
      const st = m.k==='copy' ? 4 : m.k==='out' ? 5 : 3, hot = m.k==='copy' ? [4] : m.k==='out' ? [5] : [3];
      s += D.box({x:m.x,y:top(m),w:WC[m.c],h:HS(m.s),t:'',rx:1.5,s:st,n:st,hot,badge:false,c:m.k==='copy'?'ghost':''});
      if (m.k==='c' || m.k==='out') s += D.txt(m.x+WC[m.c]/2, top(m)-5, String(m.c), {c:'tm',s:st,n:st,size:10});
      if (m.k!=='copy') s += D.txt(m.x+WC[m.c]/2+(m.k==='up'?-WC[m.c]/2:0), bot(m)+12, m.s+'²', {c:'tm',s:st,n:st,size:10});
      if (m.k==='up'){ s += D.txt(m.x-WC[m.c]/2, top(m)-5, String(2*m.c), {c:'tm',s:4,n:4,size:10});
        const lo = i===1 ? L[L.length-1] : R[i-2], xc = m.x+WC[m.c]/2;
        s += D.edge([[xc, top(lo)-14],[xc, bot(m)+15]],{s:3,n:3,hot:[3],flow:1}); }
      const nx = R[i+1];
      if (nx && nx.l===m.l && m.k!=='copy') s += D.edge([[m.x+WC[m.c]+2, YC[m.l]],[nx.x-2, YC[m.l]]],{s:nx.k==='out'?5:3,n:nx.k==='out'?5:1,hot:nx.k==='out'?[5]:[3],flow:1});
    });
    /* copiar e recortar */
    [0,1,2,3].forEach(l=>{
      const a = L.filter(m=>m.l===l).pop(), b = R.find(m=>m.l===l && m.k==='copy');
      s += D.edge([[a.x+WC[a.c]+2, YC[l]-(l===0?30:0)],[b.x-2, YC[l]-(l===0?30:0)]],{s:4,n:4,hot:[4],dash:true,flow:1,
        label:l===0?`copiar e recortar · ${ENC[l]}² → ${DEC[l]}² (88 px por borda)`:l<3?`copiar e recortar · ${ENC[l]}² → ${DEC[l]}²`:`${ENC[l]}² → ${DEC[l]}²`, ly:l===3?YC[l]+14:YC[l]-(l===0?36:6)});
    });
    const up3 = R[1]; s += bd(up3.x+WC[up3.c]+8, bot(up3)+4, 3, 3);
    s += bd(L[2].x+WC[64]+16, YC[0]-30, 4, 4);
    /* saída */
    const out = R[R.length-1];
    s += bd(out.x-2, top(out)-16, 5, 5);
    s += D.txt(out.x+1.5, bot(out)+25, 'conv 1×1', {c:'tm',s:5,n:5,size:10});
    s += D.edge([[out.x+WC[2]+2, YC[0]],[872, YC[0]]],{s:5,n:5,flow:1});
    s += D.grid({x:874,y:74,rows:12,cols:12,cell:5.6,gap:.4,vals:(i,j)=>mask(i,j,12),
      colf:v=>v>0?'var(--bc)':'#e7edf3', opf:v=>v>0?(v>.5?.85:.4):1, s:5,n:5,badge:false,id:'unOut'});
    s += D.txt(910,162,'segmentação',{c:'tm',s:5,n:5,size:10}) + D.txt(910,175,'388²×2',{c:'tm',s:5,n:5,size:10});
    /* legenda das setas */
    s += D.plate({x:14,y:392,w:262,h:154,label:'OPERAÇÕES',s:1,n:1,hot:[]});
    [['conv 3×3 sem preenchimento + ReLU',1,1,false],['max-pool 2×2, passo 2',6,1,false],['up-conv 2×2 (metade dos canais)',3,3,false],['copiar e recortar',4,4,true],['conv 1×1 → 2 classes',5,5,false]].forEach((q,i)=>{
      const y = 422+i*24;
      s += D.edge([[30,y],[66,y]],{s:q[2],n:q[1],hot:[q[2]],dash:q[3],flow:false}) + D.txt(76,y+4,q[0],{c:'t2',a:'start',s:q[2],n:q[2],size:11});
    });
    s += D.txt(L[L.length-2].x+10, 542, '23 camadas convolucionais · nenhuma camada densa',{c:'tm',s:5,n:5,size:10.5});
    /* inset: mapa de pesos */
    s += D.plate({x:640,y:388,w:148,h:158,label:'PESOS · EQ. 2',s:6,n:6,hot:[6]}) + bd(646,394,6,6);
    s += D.grid({x:666,y:410,rows:18,cols:24,cell:3.6,gap:.4,rx:.6,vals:(i,j)=>{ const q = weight((j+.5)/24*IW,(i+.5)/18*IH); return q.fg ? -1 : (q.w-WCB)/W0; },
      colf:v=>v<0?'#1d2836':'var(--bc)', opf:v=>v<0?.1:.03+.97*Math.pow(Math.max(0,v),.35), s:6,n:6,badge:false,id:'unW'});
    s += D.txt(714,500,sb('w','0')+' = 10, σ ≈ 5 px',{c:'tm',s:6,n:6,size:10}) + D.txt(714,514,'peso alto nas frestas',{c:'tm',s:6,n:6,size:10}) + D.txt(714,527,'entre células vizinhas',{c:'tm',s:6,n:6,size:10});
    /* inset: overlap-tile (bloco 572 → saída 388, mesma proporção) */
    s += D.plate({x:798,y:388,w:148,h:158,label:'OVERLAP-TILE',s:6,n:0,hot:[0,6]});
    s += `<g ${D.dat({s:6,n:0,hot:[0,6]})}><rect x="821.6" y="408" width="100.8" height="100.8" fill="none" stroke="#9fb0c2" stroke-dasharray="3 3"/><rect x="831.3" y="417.7" width="81.4" height="81.4" fill="#eef2f6" stroke="#9fb0c2"/>`
      + `<line x1="872" y1="417.7" x2="872" y2="499.1" stroke="#c9d3de"/><line x1="831.3" y1="458.4" x2="912.7" y2="458.4" stroke="#c9d3de"/></g>`;
    s += `<rect id="unTin" x="821.6" y="408" width="60.4" height="60.4" ${D.dat({s:6,n:0,hot:[0,6]})} fill="var(--bc)" fill-opacity=".1" stroke="var(--bc)" stroke-width="1.5"/>`;
    s += `<rect id="unTout" x="831.3" y="417.7" width="40.7" height="40.7" ${D.dat({s:6,n:5,hot:[0,6]})} fill="var(--bc)" fill-opacity=".4" stroke="var(--bc)" stroke-width="1.5"/>`;
    s += D.txt(872,522,'bloco 572² → saída 388²',{c:'tm',s:6,n:0,size:10}) + D.txt(872,535,'borda: espelhamento',{c:'tm',s:6,n:0,size:10});
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('rect.scan').forEach(r=>r.style.opacity = r.classList.contains('hot')?'':'0'); },
  tick:(t,k,svg)=>{
    if (k===6 || k===0){ const a = svg.querySelector('#unTin'), b = svg.querySelector('#unTout'); if (a && b){ const ph = Math.floor(t/1100)%4, i = ph%2, j = Math.floor(ph/2);
      a.setAttribute('x', (821.6+i*40.7).toFixed(1)); a.setAttribute('y', (408+j*40.7).toFixed(1)); b.setAttribute('x', (831.3+i*40.7).toFixed(1)); b.setAttribute('y', (417.7+j*40.7).toFixed(1)); } }
    if (k===5){ const g = svg.querySelector('#unOut'); if (g){ const cs = g.querySelectorAll('rect.gc'), n = cs.length, p = (t/2600)%1.25; cs.forEach((c,q)=>{ const row = Math.floor(q/12); c.style.opacity = row/12 < p ? '' : '.15'; }); } }
  },
  steps:[
    {t:'Bloco de entrada', d:'572 × 572 × 1', cap:'A rede recebe um <b>bloco</b> (tile) de 572 × 572 pixels em tons de cinza e devolve a segmentação só do centro, 388 × 388: as convoluções sem preenchimento consomem a borda. Imagens grandes são cobertas por blocos sobrepostos (overlap-tile), e o contexto que falta na borda da imagem é inventado por <b>espelhamento</b>. Assim a resolução não fica limitada pela memória da GPU.',
      sym:[['572^2','bloco de entrada'],['388^2','região segmentada'],['184=572-388','contexto consumido nas bordas']], ex:'572-388=184=2\\times92\\ \\text{px de contexto por lado}'},
    {t:'Caminho contrativo', d:'conv 3×3 + ReLU, max-pool', cap:'O lado esquerdo (contracting path) é uma CNN clássica: duas convoluções 3 × 3 <b>sem preenchimento</b> (unpadded), cada uma seguida de ReLU, e um max-pool 2 × 2 com passo 2. A cada descida o mapa encolhe pela metade e o número de canais <b>dobra</b>: 64, 128, 256, 512. Os mapas ficam mais grossos e mais baixos no desenho.',
      sym:[['H_{\\text{out}}=H_{\\text{in}}-2','conv 3×3 válida'],['C\\mapsto 2C','canais dobram a cada nível']], ex:'572\\to570\\to568\\xrightarrow{\\text{pool}}284', ms:5200},
    {t:'Gargalo', d:'32² → 28², 1024 canais', cap:'No fundo do U, o mapa tem só 28 × 28 pixels, mas cada pixel enxerga uma região grande da entrada e carrega 1024 canais: é o <b>contexto</b> (o "o quê"). Camadas de dropout no fim do caminho contrativo funcionam como aumento de dados implícito.',
      sym:[['1024','canais no gargalo'],['28^2','resolução mínima']], ex:'64\\xrightarrow{\\text{pool}}32\\to30\\to28'},
    {t:'Up-convolution', d:'2 × 2, metade dos canais', cap:'O lado direito (expansive path) sobe de volta: cada passo faz um aumento de resolução (upsampling) seguido de uma convolução 2 × 2, a <b>up-convolution</b>, que dobra o lado do mapa e corta os canais pela metade. Depois vêm duas convoluções 3 × 3 com ReLU, como na descida.',
      sym:[['H\\mapsto 2H','resolução dobra'],['C\\mapsto C/2','canais caem à metade']], ex:'28^2\\times1024\\to56^2\\times512'},
    {t:'Copiar e recortar', d:'concatenação com o encoder', cap:'O traço que dá nome à rede: o mapa de mesma escala do lado esquerdo é <b>copiado</b> e concatenado ao mapa que sobe, trazendo de volta a localização fina (o "onde"). Como cada convolução perdeu pixels da borda, a cópia precisa ser <b>recortada</b> (copy and crop) para ter o mesmo tamanho: no nível mais alto, 568² vira 392².',
      sym:[['c=\\tfrac12(H^{\\text{enc}}-H^{\\text{dec}})','recorte por borda'],['[\\,\\cdot\\,;\\,\\cdot\\,]','concatenação de canais']], ex:'\\tfrac12(568-392)=88\\ \\text{px},\\quad 64+64=128\\ \\text{canais}'},
    {t:'Saída por pixel', d:'conv 1×1 + softmax', cap:'Uma convolução <b>1 × 1</b> leva cada vetor de 64 canais às K classes (K = 2: célula e fundo) e um <b>softmax por pixel</b> dá as probabilidades. Ao todo são 23 camadas convolucionais e nenhuma camada densa: a rede aceita qualquer tamanho de bloco compatível com os pools (lados pares antes de cada max-pool).',
      sym:[['a_k(x)','ativação do canal k no pixel x'],['K=2','classes'],['\\ell(x)','classe verdadeira do pixel']], ex:'388\\times388\\times64\\xrightarrow{1\\times1}388\\times388\\times2'},
    {t:'Mapa de pesos e treino', d:'Eq. 2, deformações elásticas', cap:'Células encostadas são o caso difícil. Cada pixel ganha um <b>peso</b> w(x) na entropia cruzada: o termo w<sub>c</sub> equilibra as classes e um termo extra, grande nas frestas finas entre duas células, força a rede a aprender as bordas de separação. Com poucas imagens anotadas, o essencial é o aumento de dados por <b>deformações elásticas</b> (deslocamentos aleatórios numa grade 3 × 3, desvio de 10 px). Treino: SGD com um bloco por lote e momento 0,99; 10 horas numa NVIDIA Titan (6 GB).',
      sym:[['w_0=10','peso das frestas'],['\\sigma\\approx5\\ \\text{px}','largura do termo'],['d_1,\\,d_2','distância à 1ª e à 2ª célula mais próxima']], ex:'d_1+d_2=2:\\ w\\approx w_c+9{,}2', ms:6000}
  ],
  fm:[
    {n:1, tex:'H_{\\text{out}}=H_{\\text{in}}-2', lbl:'cada conv 3×3 sem preenchimento perde 1 pixel de cada borda'},
    {n:1, tex:'H\\mapsto H/2,\\quad C\\mapsto 2C', lbl:'max-pool 2×2 (passo 2) e duplicação dos canais', hot:[1,2]},
    {n:3, tex:'H\\mapsto 2H,\\quad C\\mapsto C/2', lbl:'up-convolution 2×2 no caminho expansivo'},
    {n:4, tex:'c=\\tfrac{1}{2}\\big(H^{\\text{enc}}-H^{\\text{dec}}\\big)', lbl:'recorte por borda da cópia: (568 − 392)/2 = 88 px no nível 1'},
    {n:5, tex:'p_k(x)=\\frac{e^{a_k(x)}}{\\sum_{k\'=1}^{K}e^{a_{k\'}(x)}}', lbl:'softmax por pixel sobre os K canais da conv 1×1'},
    {n:5, tex:'E=\\sum_{x\\in\\Omega}w(x)\\,\\log p_{\\ell(x)}(x)', lbl:'Eq. 1: entropia cruzada ponderada; ℓ(x) é a classe verdadeira (o treino minimiza −E)', hot:[5,6]},
    {n:6, tex:'w=w_c+w_0\\exp\\!\\big(-\\tfrac{(d_1+d_2)^2}{2\\sigma^2}\\big)', lbl:'Eq. 2: w₀ = 10, σ ≈ 5 px; d₁, d₂ = distâncias às bordas das duas células mais próximas'},
    {n:6, tex:'\\sigma_W=\\sqrt{2/N},\\;N=9\\cdot64=576', lbl:'inicialização gaussiana para manter variância ≈ 1 entre camadas'}
  ],
  charts:[
    {name:'IoU · ISBI 2015', prov:'paper', note:'Interseção sobre união (IoU) no desafio de rastreamento de células do ISBI 2015 (Tabela 2 de Ronneberger et al., 2015); maior é melhor. PhC-U373: glioblastoma-astrocitoma U373 em contraste de fase; DIC-HeLa: células HeLa em contraste diferencial (DIC). A U-Net chegou a 92% e 77,5%, contra 83% e 46% do segundo colocado de 2015. HOUS-US não submeteu DIC-HeLa.',
      fn: api => DL.C.bars({cats:['IMCB-SG (2014)','KTH-SE (2014)','HOUS-US (2014)','2º colocado (2015)','U-Net (2015)'],
        series:[{name:'PhC-U373', vals:[0.2669,0.7953,0.5323,0.83,0.9203], col:DL.SER[0]},{name:'DIC-HeLa', vals:[0.2935,0.4607,null,0.46,0.7756], col:DL.SER[1]}],
        min:0, max:1, hl:[4], labelAll:true, thick:14, xl:'IoU (maior é melhor)', catHead:'Equipe',
        fmt:v=>api.nf(v, String(v).includes('.')?String(v).split('.')[1].length:0), axf:v=>api.nf(v,1)})(api)},
    {name:'Mapa de pesos (Eq. 2)', prov:'calc', note:'Eq. 2 calculada pixel a pixel sobre seis células sintéticas (imagem de 128 × 96 px), com w<sub>0</sub> = 10 e σ = 5 px, como no artigo. d<sub>1</sub> e d<sub>2</sub> são as distâncias às bordas das duas células mais próximas. O artigo não dá a fórmula de w<sub>c</sub>; aqui é o inverso da frequência de cada classe, normalizado para média 1. Como na Fig. 3d, o termo de separação é mostrado nos pixels de fundo. Passe o mouse para ler w, d<sub>1</sub> e d<sub>2</sub>; “ver dados” lista a fresta entre cada par de células vizinhas.',
      fn: api => {
        const {ctx, W, H} = api;
        const side = 170, sc = Math.min((W-side-40)/IW, (H-40)/IH), x0 = 14, y0 = 14, iw = IW*sc, ih = IH*sc, bx = x0+iw+26;
        api.legend([{name:'peso w(x)', col:DL.SER[0]},{name:'borda das células', col:DL.TOK.t1, type:'ln'},{name:'sonda', col:DL.SER[1], type:'dt'}]);
        const rows = [];
        for (let a=0;a<CELLS.length;a++) for (let b=a+1;b<CELLS.length;b++){ const p = CELLS[a], q = CELLS[b], gap = Math.hypot(p[0]-q[0],p[1]-q[1])-p[2]-q[2]; if (gap<16) rows.push(['célula '+(a+1)+' – '+(b+1), api.nf(gap,1)+' px', api.nf(WCB+W0*Math.exp(-(gap*gap)/(2*SIG*SIG)),2)]); }
        api.table(['par de células','fresta (d₁ + d₂)','w no meio da fresta'], rows);
        /* rasteriza uma vez */
        const N = 2, cols = IW*N, rws = IH*N, img = ctx.createImageData(1,1);
        const V = []; for (let y=0;y<rws;y++){ const r = []; for (let x=0;x<cols;x++) r.push(weight((x+.5)/N,(y+.5)/N)); V.push(r); }
        const c0 = [255,255,255], c1 = (()=>{ const h = DL.SER[0].replace('#',''); return [0,2,4].map(i=>parseInt(h.substr(i,2),16)); })();
        const off = document.createElement('canvas'); off.width = cols; off.height = rws; const oc = off.getContext('2d'), id = oc.createImageData(cols, rws);
        V.forEach((r,y)=>r.forEach((v,x)=>{ const f = Math.sqrt(Math.min(1, v.w/WMAX)), k = (y*cols+x)*4; for (let q=0;q<3;q++) id.data[k+q] = Math.round(c0[q]+(c1[q]-c0[q])*f); id.data[k+3] = 255; }));
        oc.putImageData(id,0,0);
        const t0 = api.now(); let hv = null;
        function info(px, py){ return Object.assign({px, py}, weight(px, py)); }
        function draw(){
          const t = (api.now()-t0)/1000; api.clear();
          const p = api.STILL ? 1 : Math.min(1, t/1.4);
          ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, iw*p, ih); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(off, x0, y0, iw, ih); ctx.restore();
          ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(x0+.5, y0+.5, iw-1, ih-1);
          CELLS.forEach((c,i)=>{ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x0+c[0]*sc, y0+c[1]*sc, c[2]*sc, 0, 7); ctx.stroke(); api.text(String(i+1), x0+c[0]*sc, y0+c[1]*sc+4, {align:'center', size:11, weight:700, col:DL.TOK.t1}); });
          api.text('128 × 96 px · 1 px = '+api.nf(sc,1)+' unidades de tela', x0, y0+ih+16, {size:10.5});
          /* sonda: percorre a fresta entre as células 1 e 2 e entre 2 e 3 */
          let pr = hv;
          if (!pr){ const u = (t*.18)%1, path = [[28,8],[54,40],[50,46],[84,52],[96,40],[86,10]], seg = u*(path.length-1), a = Math.floor(seg), f = seg-a, A = path[a], B = path[Math.min(a+1,path.length-1)];
            pr = info(A[0]+(B[0]-A[0])*f, A[1]+(B[1]-A[1])*f); }
          api.dot(x0+pr.px*sc, y0+pr.py*sc, 4, DL.SER[1]);
          /* barra de cores */
          const cbx = bx, cby = y0+4, cbh = Math.min(150, ih-10);
          for (let q=0;q<cbh;q++){ const f = 1-q/cbh; ctx.fillStyle = `rgb(${[0,1,2].map(i=>Math.round(c0[i]+(c1[i]-c0[i])*f)).join(',')})`; ctx.fillRect(cbx, cby+q, 12, 1); }
          ctx.strokeStyle = DL.TOK.axis; ctx.strokeRect(cbx+.5, cby+.5, 11, cbh-1);
          [0, 1, 3, 6, 10].forEach(v=>{ const y = cby + (1-Math.sqrt(Math.min(1,v/WMAX)))*cbh; api.text(api.nf(v,0), cbx+17, y+4, {size:10}); });
          api.text('w(x)', cbx, cby-4+0, {size:10.5, weight:700, col:DL.TOK.t1});
          /* painel da sonda */
          const px = cbx+52; let y = cby+8;
          api.text(pr.fg ? 'pixel de célula' : 'pixel de fundo', px, y, {size:11, weight:700, col:DL.TOK.t1}); y += 20;
          api.text('w = '+api.nf(pr.w,2), px, y, {size:16, weight:700, col:DL.TOK.t1, mono:true}); y += 22;
          if (!pr.fg){ api.text('d₁ = '+api.nf(pr.d1,1)+' px', px, y, {size:11, mono:true}); y += 16; api.text('d₂ = '+api.nf(pr.d2,1)+' px', px, y, {size:11, mono:true}); y += 18;
            api.text('w_c = '+api.nf(WCB,2), px, y, {size:10.5, mono:true}); y += 15; api.text('separação = '+api.nf(pr.w-WCB,2), px, y, {size:10.5, mono:true}); }
          else { api.text('w = w_c = '+api.nf(WCF,2), px, y, {size:10.5, mono:true}); y += 15; api.text('(células são minoria)', px, y, {size:10.5}); }
          return true;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; api.untip(); return; } const px = (x-x0)/sc, py = (y-y0)/sc;
          if (px>=0&&px<IW&&py>=0&&py<IH){ hv = info(px, py); api.tip(`<b>pixel (${Math.floor(px)}, ${Math.floor(py)})</b><br>w = ${api.nf(hv.w,2)}`+(hv.fg?' (célula)':`<br>d₁ = ${api.nf(hv.d1,1)} px · d₂ = ${api.nf(hv.d2,1)} px`), x, y); } else { hv = null; api.untip(); } });
        return {};
      }},
    {name:'Tamanhos ao longo do U', prov:'calc', note:'Lado do mapa e número de canais depois de cada camada, calculados com as regras da arquitetura: conv 3 × 3 válida (−2 px), max-pool 2 × 2 (÷2), up-conv 2 × 2 (×2). Escala logarítmica. O lado cai de 572 para 28 e volta só até 388; os canais fazem o caminho inverso, de 64 a 1024 e de volta a 64, e a conv 1 × 1 final deixa 2. Passe o mouse para ver cada camada.',
      fn: api => {
        const NM = ['entrada','conv 1.1','conv 1.2','pool 1','conv 2.1','conv 2.2','pool 2','conv 3.1','conv 3.2','pool 3','conv 4.1','conv 4.2','pool 4','conv 5.1','conv 5.2','up-conv 4','conv 4.3','conv 4.4','up-conv 3','conv 3.3','conv 3.4','up-conv 2','conv 2.3','conv 2.4','up-conv 1','conv 1.3','conv 1.4','conv 1×1'];
        const SZ = [572,570,568,284,282,280,140,138,136,68,66,64,32,30,28,56,54,52,104,102,100,200,198,196,392,390,388,388];
        const CH = [1,64,64,64,128,128,128,256,256,256,512,512,512,1024,1024,512,512,512,256,256,256,128,128,128,64,64,64,2];
        return DL.C.lines({series:[{name:'lado (px)', pts:SZ.map((v,i)=>[i,v]), col:DL.SER[0]},{name:'canais', pts:CH.map((v,i)=>[i,v]), col:DL.SER[1], ldy:6}],
          xmin:0, xmax:27, ymin:1, ymax:1400, ylog:true, yt:[1,4,16,64,256,1024], xticks:false, endLabels:true, l:48,
          xl:'camadas na ordem do U (passe o mouse)', yl:'valor (escala log)', xf:i=>NM[i], tf:v=>api.nf(v,0),
          marks:[{x:3,label:'pool 1'},{x:14,label:'gargalo'},{x:24,label:'up-conv 1'}]})(api);
      }}
  ],
  cards:{
    oque:'Rede totalmente convolucional (fully convolutional) para <b>segmentação semântica</b>: atribui uma classe a cada pixel. Um codificador que reduz a resolução e um decodificador que a recupera formam um U, ligados por cópias dos mapas de alta resolução.',
    intuicao:'Descer o U responde “o que há na imagem”; subir responde “onde exatamente”. As cópias são atalhos que entregam ao decodificador os detalhes finos que o gargalo perdeu, como colar o rascunho original sobre a versão resumida.',
    quando:'Segmentação biomédica (células, órgãos, tumores) com poucos exemplos anotados; imagens de satélite; restauração e super-resolução; a rede de ruído dos modelos de difusão (DDPM, Stable Diffusion) é uma U-Net. O nnU-Net configura U-Nets automaticamente e é forte referência em segmentação médica.',
    limite:'Recepção de contexto limitada pela profundidade; convoluções sem preenchimento exigem recorte e blocos sobrepostos; objetos que se tocam pedem o mapa de pesos ou pós-processamento; não separa instâncias por si só.',
    custo:'Treino com um bloco por lote (momento 0,99) por 10 horas numa NVIDIA Titan de 6 GB; segmentar uma imagem 512 × 512 leva menos de um segundo numa GPU da época. Implementação original em Caffe.'
  },
  refs:[
    {k:'paper', t:'Ronneberger, O.; Fischer, P.; Brox, T. (2015). U-Net: Convolutional networks for biomedical image segmentation. MICCAI 2015, LNCS 9351, 234–241. doi:10.1007/978-3-319-24574-4_28.', u:'https://doi.org/10.1007/978-3-319-24574-4_28'},
    {k:'paper', t:'Ronneberger, O.; Fischer, P.; Brox, T. (2015). U-Net (pré-publicação). arXiv:1505.04597.', u:'https://arxiv.org/abs/1505.04597'},
    {k:'paper', t:'Long, J.; Shelhamer, E.; Darrell, T. (2015). Fully convolutional networks for semantic segmentation. CVPR 2015. arXiv:1411.4038.', u:'https://arxiv.org/abs/1411.4038'},
    {k:'paper', t:'Çiçek, Ö.; Abdulkadir, A.; Lienkamp, S. S.; Brox, T.; Ronneberger, O. (2016). 3D U-Net: Learning dense volumetric segmentation from sparse annotation. MICCAI 2016. arXiv:1606.06650.', u:'https://arxiv.org/abs/1606.06650'},
    {k:'paper', t:'Isensee, F.; Jaeger, P. F.; Kohl, S. A. A.; Petersen, J.; Maier-Hein, K. H. (2021). nnU-Net: a self-configuring method for deep learning-based biomedical image segmentation. Nature Methods 18, 203–211. doi:10.1038/s41592-020-01008-z.', u:'https://doi.org/10.1038/s41592-020-01008-z'},
    {k:'read', t:'Código original e modelos treinados (Caffe), página dos autores na Universidade de Freiburg.', u:'https://lmb.informatik.uni-freiburg.de/people/ronneber/u-net/'}
  ],
  books:[['prince','Cap. 11 — Residual networks (U-Nets)'],['szeliski','Cap. 5 — Deep learning'],['d2l','Computer Vision — Fully Convolutional Networks']]
});
})();
