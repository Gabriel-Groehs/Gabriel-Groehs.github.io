/* LeNet-5 — LeCun, Bottou, Bengio & Haffner (1998), "Gradient-based learning applied to document recognition".
   Diagrama: pilha C1-S2-C3-S4-C5-F6-RBF com mapas calculados de verdade (kernels escolhidos à mão), zoom da convolução,
   Tabela I (conexões S2→C3) e a saída RBF. Gráficos: Fig. 9 (MNIST), mapas ao vivo, parâmetros × conexões. */
(function(){
const A = 1.7159, fS = a => A*Math.tanh(2/3*a);
const f1 = v => Math.round(v*10)/10;
/* dígito "3" desenhado por traços (distância a segmentos), num campo 20×20 centrado em N×N */
function digit3(N){
  const segs = [], add = (cx,cy,r,a0,a1,st)=>{ let pv = null; for (let s=0;s<=st;s++){ const a = a0+(a1-a0)*s/st, p = [cx+r*Math.cos(a), cy+r*Math.sin(a)]; if (pv) segs.push([pv,p]); pv = p; } };
  add(.5,.27,.23,-2.7,1.5708,18); add(.5,.72,.25,-1.5708,2.75,20); segs.push([[.36,.495],[.5,.495]]);
  const off = (N-20)/2, hw = 1.55, img = [];
  for (let i=0;i<N;i++){ const row = []; for (let j=0;j<N;j++){
    const px = j+.5, py = i+.5; let d = 1e9;
    segs.forEach(([a,b])=>{ const ax = off+a[0]*20, ay = off+a[1]*20, bx = off+b[0]*20, by = off+b[1]*20, dx = bx-ax, dy = by-ay, L = dx*dx+dy*dy, t = Math.max(0, Math.min(1, ((px-ax)*dx+(py-ay)*dy)/L)); d = Math.min(d, Math.hypot(px-ax-t*dx, py-ay-t*dy)); });
    row.push(Math.max(0, Math.min(1, hw+.5-d))); } img.push(row); }
  return img;
}
const conv = (img, K, b=0) => { const k = K.length, m = img.length-k+1, out = []; for (let i=0;i<m;i++){ const row = []; for (let j=0;j<m;j++){ let s = b; for (let u=0;u<k;u++) for (let v=0;v<k;v++) s += K[u][v]*img[i+u][j+v]; row.push(s); } out.push(row); } return out; };
const pool = a => { const m = a.length/2, out = []; for (let i=0;i<m;i++){ const row = []; for (let j=0;j<m;j++) row.push((a[2*i][2*j]+a[2*i+1][2*j]+a[2*i][2*j+1]+a[2*i+1][2*j+1])/4); out.push(row); } return out; };
const map2 = (a, f) => a.map(r=>r.map(f));
/* kernels 5×5 escolhidos à mão (não são os pesos treinados do artigo) */
const KV = [0,1,2,3,4].map(()=>[-1,-1,0,1,1].map(v=>v/8));
const KH = [-1,-1,0,1,1].map(v=>[0,1,2,3,4].map(()=>v/8));
const KD1 = [0,1,2,3,4].map(u=>[0,1,2,3,4].map(v=>Math.sign(v-u)/6));
const KD2 = [0,1,2,3,4].map(u=>[0,1,2,3,4].map(v=>Math.sign(4-u-v)/6));
const KC = [0,1,2,3,4].map(u=>[0,1,2,3,4].map(v=>(Math.abs(u-2)<=1&&Math.abs(v-2)<=1) ? 16/9/6 : -1/6));
const KB = [0,1,2,3,4].map(()=>[0,1,2,3,4].map(()=>1/12));
const KERNELS = [['bordas verticais',KV],['bordas horizontais',KH],['diagonal ↘',KD1],['diagonal ↗',KD2],['centro–periferia',KC],['tinta (média)',KB]];
/* entrada normalizada como no artigo: fundo −0,1, traço 1,175 */
const RAW = digit3(32), X32 = map2(RAW, v=>-.1+1.275*v);
const C1 = map2(conv(X32, KV), fS), S2 = pool(C1), C3 = map2(conv(S2, KH), fS), S4 = pool(C3);
/* recorte 7×7 para o zoom (borda direita do arco superior) */
const PR = 7, PC = 16, PATCH = X32.slice(PR, PR+7).map(r=>r.slice(PC, PC+7)), POUT = map2(conv(PATCH, KV), fS);
/* Tabela I do artigo: colunas = mapas de C3, linhas = mapas de S2 */
const TAB = [[0,1,2],[1,2,3],[2,3,4],[3,4,5],[4,5,0],[5,0,1],[0,1,2,3],[1,2,3,4],[2,3,4,5],[3,4,5,0],[4,5,0,1],[5,0,1,2],[0,1,3,4],[1,2,4,5],[0,2,3,5],[0,1,2,3,4,5]];
/* código RBF 7×12 do "3" (desenho estilizado, no espírito dos protótipos ±1 do artigo) */
const BMP3 = ['.#####.','#.....#','......#','......#','.....#.','..###..','.....#.','......#','......#','......#','#.....#','.#####.'];
const F6V = (()=>{ let s = 7; const r = ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; }; return BMP3.map(row=>[...row].map(c=>(c==='#'?1:-1)*(.55+.4*r()) + (r()-.5)*.35)); })();

DL.model({
  id:'lenet', name:'LeNet-5', full:'Gradient-Based Learning Applied to Document Recognition', year:1998,
  authors:'Yann LeCun, Léon Bottou, Yoshua Bengio & Patrick Haffner', venue:'Proceedings of the IEEE 86(11)',
  fam:'cnn', tipo:'sup', apps:['vis'], parent:'mlp',
  summary:'A rede convolucional clássica: kernels 5×5 que deslizam pela imagem com pesos compartilhados, subamostragem que dá tolerância a deslocamentos e camadas finais densas. Com cerca de 60 mil parâmetros, leu cheques bancários em produção e chegou a 0,95% de erro no MNIST.',
  diaTitle:'convoluções, subamostragem e saída RBF',
  vb:'0 0 960 512',
  legend:['ten','op','edge'],
  diagram: D => {
    /* desenha uma matriz de ativações sobre a face frontal de um mapa (só células visíveis) */
    const act = (x0, y0, M, c, amp, o) => { let r = ''; M.forEach((row,i)=>row.forEach((v,j)=>{ const a = Math.min(1, Math.abs(v)/amp); if (a<.07) return; r += `<rect x="${f1(x0+j*c)}" y="${f1(y0+i*c)}" width="${c}" height="${c}" fill="${v>0?'var(--bc)':'#1d2836'}" fill-opacity="${(Math.round((.1+.78*a)*100)/100)}"/>`; })); return `<g ${D.dat(Object.assign({hot:[]}, o))}>${r}</g>`; };
    const ink = (x0, y0, M, c, o) => { let r = `<rect x="${x0}" y="${y0}" width="${M.length*c}" height="${M.length*c}" fill="#fff" stroke="#9fb1c4" stroke-width="1"/>`; M.forEach((row,i)=>row.forEach((v,j)=>{ if (v<.05) return; r += `<rect x="${f1(x0+j*c)}" y="${f1(y0+i*c)}" width="${c+.15}" height="${c+.15}" fill="#1d2836" fill-opacity="${Math.round(v*100)/100}"/>`; })); return `<g ${D.dat(o)}>${r}</g>`; };
    const nf1 = v => (Math.abs(v)<.05?'0,0':(v<0?'−':'')+Math.abs(v).toFixed(1).replace('.',','));
    const tab = (()=>{ let r = ''; for (let j=0;j<16;j++){ r += D.txt(516+j*14+6, 279, String(j), {c:'tm', s:3, n:3, size:10}); for (let i=0;i<6;i++){ const on = TAB[j].includes(i); r += `<rect x="${516+j*14}" y="${284+i*14}" width="12" height="12" rx="1.5" fill="${on?'var(--bc)':'#fff'}" fill-opacity="${on?(j<6?.55:j<15?.75:.95):1}" stroke="${on?'none':'#d5dde6'}" stroke-width="1" style="transition-delay:${j*40}ms"/>`; } } for (let i=0;i<6;i++) r += D.txt(508, 284+i*14+9.5, String(i), {c:'tm', a:'end', s:3, n:3, size:10}); return `<g ${D.dat({s:3,n:3,hot:[3]})}>${r}</g>`; })();
    const bmp = (x0, y0, M, c, o) => { let r = `<rect x="${x0-2}" y="${y0-2}" width="${7*(c+.6)+3.4}" height="${12*(c+.6)+3.4}" fill="#fff" stroke="#c6d1dd" stroke-width="1" rx="2"/>`; M.forEach((row,i)=>[...row].forEach((ch,j)=>{ const v = typeof ch==='number' ? ch : (ch==='#'?1:-1); r += `<rect x="${f1(x0+j*(c+.6))}" y="${f1(y0+i*(c+.6))}" width="${c}" height="${c}" rx="1" fill="${v>0?'var(--bc)':'#1d2836'}" fill-opacity="${v>0?(Math.round((.25+.7*Math.min(1,v))*100)/100):(Math.round(.07*Math.min(1,-v)*100)/100)}"/>`; })); return `<g ${D.dat(o)}>${r}</g>`; };
    const outV = [.18,.08,.3,.97,.05,.42,.06,.12,.36,.22];
    return `
    <!-- ENTRADA -->
    ${ink(22, 56, RAW, 3.75, {s:0,n:0})}
    <rect x="22" y="56" width="120" height="120" fill="none" stroke="var(--bc)" stroke-width="1.8" ${D.dat({s:0,n:0,hot:[0]})}/>
    ${D.txt(82,192,'ENTRADA',{c:'t1',s:0,n:0,size:12})}${D.txt(82,205,'32×32',{c:'tm',s:0,n:0})}
    ${D.scan({x0:22,y0:56,w:18.75,h:18.75,dx:15,dy:15,nx:7,ny:7,ms:380,s:1,n:1})}
    <!-- C1 -->
    ${D.edge([[143,118],[170,118]],{s:1,n:1,label:'5×5',lx:156,ly:111})}
    ${D.maps({x:172,y:48,w:84,h:84,k:6,off:6,s:1,n:1,label:'C1',dims:'6@28×28',ly:36})}
    ${act(202, 72, C1, 3, A, {s:1,n:1})}
    ${D.scan({x0:201,y0:71,w:5,h:5,dx:12,dy:12,nx:7,ny:7,ms:380,s:1,n:1})}
    <!-- S2 -->
    ${D.edge([[287,118],[310,118]],{s:2,n:2,label:'2×2',lx:298,ly:111})}
    ${D.maps({x:312,y:82,w:42,h:42,k:6,off:5,s:2,n:2,label:'S2',dims:'6@14×14',ly:48})}
    ${act(337, 102, S2, 3, A*.8, {s:2,n:2})}
    ${D.scan({x0:202,y0:72,w:6,h:6,dx:12,dy:12,nx:7,ny:7,ms:380,s:2,n:2})}
    ${D.scan({x0:336.5,y0:101.5,w:4,h:4,dx:6,dy:6,nx:7,ny:7,ms:380,s:2,n:2})}
    <!-- C3 -->
    ${D.edge([[380,118],[402,118]],{s:3,n:3,label:'5×5',lx:391,ly:111})}
    ${D.maps({x:404,y:90,w:30,h:30,k:8,off:4,s:3,n:3,label:'C3',dims:'16@10×10',ly:49.6})}
    ${act(432, 112.4, C3, 3, A*.75, {s:3,n:3})}
    ${D.scan({x0:337,y0:102,w:15,h:15,dx:6,dy:6,nx:5,ny:5,ms:420,s:3,n:3})}
    ${D.scan({x0:431.5,y0:111.9,w:4,h:4,dx:6,dy:6,nx:5,ny:5,ms:420,s:3,n:3})}
    <!-- S4 -->
    ${D.edge([[463,124],[484,124]],{s:4,n:4,label:'2×2',lx:473,ly:117})}
    ${D.maps({x:486,y:106,w:15,h:15,k:8,off:3,s:4,n:4,label:'S4',dims:'16@5×5',ly:54.2})}
    ${act(507, 122.8, S4, 3, A*.6, {s:4,n:4})}
    <!-- C5, F6, saída -->
    ${D.edge([[523,124],[554,124]],{s:4,n:4,label:'5×5',lx:538,ly:117})}
    ${D.grid({x:558,y:66,rows:12,cols:1,cell:8,gap:1.2,s:4,n:4,label:'C5',dims:'120',ly:16,vals:(i)=>[.7,.2,.9,.4,.1,.6,.8,.3,.5,.15,.75,.45][i]})}
    ${D.edge([[570,124],[620,124]],{s:5,n:5,label:'completa',lx:595,ly:117})}
    ${D.grid({x:624,y:75,rows:10,cols:1,cell:8,gap:1.2,s:5,n:5,label:'F6',dims:'84',ly:25,vals:(i)=>[.3,.85,.2,.65,.9,.1,.55,.75,.35,.6][i]})}
    ${D.edge([[636,124],[686,124]],{s:6,n:6,label:'RBF',lx:661,ly:117})}
    ${D.grid({x:690,y:68,rows:10,cols:1,cell:9,gap:1.5,s:6,n:6,label:'SAÍDA',dims:'10',ly:19,vals:(i)=>outV[i]})}
    ${[0,1,2,3,4,5,6,7,8,9].map(i=>D.txt(706, 68+i*10.5+8, String(i), {c:i===3?'tmb':'tm', a:'start', s:6, n:6, size:10, hot:i===3?[6]:[]})).join('')}
    ${D.edge([[720,104],[786,104]],{s:6,n:6})}
    ${D.box({x:786,y:80,w:150,h:48,t:'ŷ = 3',sub:'menor distância y₃',s:6,n:6,fs:18})}
    ${D.txt(861,152,'≈ 60 mil parâmetros',{c:'t2',s:6,n:6,hot:[6]})}
    ${D.txt(861,166,'340 908 conexões',{c:'t2',s:6,n:6,hot:[6]})}
    <!-- ZOOM da convolução -->
    ${D.plate({x:20,y:250,w:452,h:248,label:'ZOOM · C1: KERNEL 5×5 DESLIZANDO',s:1,n:1,hot:[1]})}
    ${D.grid({x:36,y:282,rows:7,cols:7,cell:22,gap:1.5,neutral:true,nums:true,fmt:v=>nf1(v),vals:PATCH,s:1,n:1,label:'recorte 7×7 da entrada',ly:18,hot:[1]})}
    ${D.scan({x0:34,y0:280,w:119,h:119,dx:23.5,dy:23.5,nx:3,ny:3,ms:950,s:1,n:1})}
    ${D.txt(213,372,'⋆',{c:'t1',s:1,n:1,size:22})}
    ${D.grid({x:228,y:306,rows:5,cols:5,cell:18,gap:1.5,nums:true,fmt:v=>v>0?'+1':v<0?'−1':'0',vals:KV.map(r=>r.map(v=>v*8)),colf:v=>v>0?'var(--bc)':v<0?'#1d2836':'#ffffff',opf:v=>v===0?1:.45,s:1,n:1,label:'kernel w (5×5) ÷ 8',ly:18,hot:[1]})}
    ${D.edge([[325,354],[333,354]],{s:1,n:1,flow:false})}
    ${D.op({x:346,y:354,r:13,t:'Σ',s:1,n:1})}
    ${D.txt(346,333,'+ b',{c:'tx',s:1,n:1,size:13})}
    ${D.edge([[359,354],[376,354]],{s:1,n:1,label:'f',lx:367,ly:347})}
    ${D.grid({x:379,y:314,rows:3,cols:3,cell:26,gap:1.5,nums:true,fmt:v=>nf1(v),vals:POUT,colf:v=>v>0?'var(--bc)':'#1d2836',opf:v=>.12+.75*Math.min(1,Math.abs(v)/A),s:1,n:1,label:'saída 3×3',ly:17,hot:[1]})}
    ${D.scan({x0:377,y0:312,w:30,h:30,dx:27.5,dy:27.5,nx:3,ny:3,ms:950,s:1,n:1})}
    ${D.txt(346,432,'f(a) = 1,7159·tanh(⅔·a)',{c:'t2',a:'start',s:1,n:1,hot:[1,5],size:10.5})}
    ${D.txt(346,447,'mesmos 26 pesos em',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    ${D.txt(346,461,'todas as posições',{c:'t2',a:'start',s:1,n:1,size:10.5})}
    <!-- Tabela I -->
    ${D.plate({x:480,y:250,w:464,h:128,label:'TABELA I · MAPAS DE S2 LIDOS POR CADA MAPA DE C3',s:3,n:3,hot:[3]})}
    ${tab}
    <g transform="rotate(-90 498 330)">${D.txt(498,330,'S2',{c:'tmb',a:'end',s:3,n:3,size:10})}</g>
    ${D.txt(752,292,'16 mapas de C3:',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(752,308,'0–5 leem 3 mapas',{c:'t2',a:'start',s:3,n:3})}
    ${D.txt(752,323,'6–14 leem 4 mapas',{c:'t2',a:'start',s:3,n:3})}
    ${D.txt(752,338,'15 lê os 6 mapas',{c:'t2',a:'start',s:3,n:3})}
    ${D.txt(752,357,'quebra a simetria;',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    ${D.txt(752,370,'1 516 pesos em C3',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    <!-- saída RBF -->
    ${D.plate({x:480,y:394,w:464,h:104,label:'SAÍDA · UNIDADES RBF EUCLIDIANAS',s:6,n:6,hot:[6]})}
    ${bmp(502, 412, F6V, 5.2, {s:6,n:6})}
    ${D.txt(553,453,'−',{c:'t1',s:6,n:6,size:18})}
    ${bmp(566, 412, BMP3, 5.2, {s:6,n:6})}
    ${D.txt(522,494,'F6',{c:'tm',s:6,n:6,size:10})}${D.txt(586,494,'w₃',{c:'tm',s:6,n:6,size:10})}
    ${D.txt(624,428,`${D.sb('y','i')} = Σ${D.sb('','j')} (${D.sb('x','j')} − ${D.sb('w','ij')})²`,{c:'tx',a:'start',s:6,n:6,hot:[6],size:16})}
    ${D.txt(624,448,'84 = 7 × 12: cada classe tem um protótipo',{c:'t2',a:'start',s:6,n:6})}
    ${D.txt(624,462,'fixo de ±1; a saída é a distância de F6',{c:'t2',a:'start',s:6,n:6})}
    ${D.txt(624,476,'a ele, e a menor distância decide a classe',{c:'t2',a:'start',s:6,n:6})}
    `;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('rect.scan').forEach(r=>{ r.style.opacity = r.classList.contains('hot') ? '' : '0'; }); },
  steps:[
    {t:'Entrada', d:'imagem $32\\times32$', cap:'O dígito (no máximo 20×20 pixels, centrado num campo 28×28) entra numa imagem <b>32×32</b>, maior que o caractere, para que traços nas bordas caiam no centro dos campos receptivos das camadas altas. Os pixels são normalizados: fundo −0,1 e traço 1,175, o que deixa média perto de 0 e variância perto de 1.',
      sym:[['32\\times32','28×28 + margem'],['x_{ij}\\in[-0{,}1;\\,1{,}175]','pixel normalizado']]},
    {t:'C1 · convolução', d:'6 kernels $5\\times5$', cap:'Cada um dos 6 <b>kernels 5×5</b> desliza pela imagem e produz um mapa 28×28: em cada posição, soma ponderada dos 25 pixels, mais um viés, depois a ativação. Como os <b>pesos são compartilhados</b> entre posições, o mesmo detector (aqui, de bordas verticais) funciona em qualquer lugar da imagem. No zoom, o kernel percorre um recorte e gera a saída número a número; os mapas do diagrama são calculados de verdade com kernels escolhidos à mão.',
      sym:[['w_k\\in\\mathbb{R}^{5\\times5}','kernel do mapa k'],['b_k','viés do mapa'],['28=32-5+1','tamanho da saída']], ex:'6\\times(25+1)=156\\text{ pesos},\\;\\;156\\times784=122\\,304\\text{ conexões}'},
    {t:'S2 · subamostragem', d:'média $2\\times2$', cap:'Cada unidade de S2 soma 4 vizinhas de C1 (janelas 2×2 sem sobreposição), multiplica por um <b>coeficiente treinável</b>, soma um viés e passa por uma sigmoide. A resolução cai à metade (28 → 14) e a rede ganha tolerância a pequenos deslocamentos e distorções: a posição exata do traço importa menos que a sua presença.',
      sym:[['\\beta_k,\\;\\beta_{0,k}','coeficiente e viés (2 por mapa)'],['14=28/2','janelas sem sobreposição']], ex:'6\\times2=12\\text{ parâmetros},\\;\\;5\\,880\\text{ conexões}'},
    {t:'C3 · conexões parciais', d:'Tabela I', cap:'C3 tem 16 mapas 10×10, mas cada um lê <b>só alguns</b> mapas de S2, conforme a Tabela I do artigo: seis leem 3 mapas contíguos, seis leem 4 contíguos, três leem 4 não contíguos e um lê todos. Isso mantém o número de conexões sob controle e, sobretudo, <b>quebra a simetria</b>: mapas diferentes recebem entradas diferentes e são forçados a aprender detectores complementares.',
      sym:[['\\mathcal{S}(k)','mapas de S2 lidos pelo mapa k'],['60','pares mapa→mapa na tabela']], ex:'60\\times25+16=1\\,516\\text{ parâmetros},\\;\\;151\\,600\\text{ conexões}'},
    {t:'S4 e C5', d:'$16@5\\times5\\to120$', cap:'S4 repete a subamostragem (16 mapas 5×5). C5 é uma camada convolucional com 120 kernels 5×5 aplicados a mapas 5×5: cada unidade vê toda a camada S4, então ela funciona como uma camada densa, mas continua convolucional (numa entrada maior, C5 viraria um mapa).',
      sym:[['16@5\\times5','S4'],['120','mapas 1×1 de C5']], ex:'120\\times(16\\cdot25+1)=48\\,120\\text{ parâmetros}'},
    {t:'F6', d:'84 unidades, $A\\tanh(Sa)$', cap:'F6 é totalmente conectada a C5 e tem 84 unidades. Como em toda a rede, a ativação é uma <b>tangente hiperbólica escalada</b>, f(a) = A·tanh(S·a), com A = 1,7159 e S = 2/3: com essa escolha f(±1) = ±1 e o ganho é máximo perto da origem (Apêndice A do artigo).',
      sym:[['A=1{,}7159','amplitude'],['S=2/3','inclinação']], ex:'f(1)=1{,}7159\\cdot\\tanh(2/3)\\approx1{,}000;\\;\\;84\\times121=10\\,164'},
    {t:'Saída RBF', d:'$y_i=\\lVert x-w_i\\rVert^2$', cap:'Cada uma das 10 saídas é uma <b>unidade de base radial euclidiana</b>: mede a distância quadrática entre o vetor F6 (84 = 7 × 12) e um protótipo fixo de ±1 que desenha a classe num bitmap 7 × 12. A classe prevista é a de menor distância. O treino minimiza a penalidade da classe correta com um termo que impede o colapso dos protótipos.',
      sym:[['w_i\\in\\{-1,+1\\}^{84}','protótipo da classe i'],['y_i','distância (penalidade)']], ex:'\\text{total}\\approx60\\,000\\text{ parâmetros},\\;\\;340\\,908\\text{ conexões}', ms:5000}
  ],
  fm:[
    {n:0, tex:'x\\in[-0{,}1;\\,1{,}175]^{32\\times32}', lbl:'imagem normalizada: fundo −0,1 e traço 1,175 (média ≈ 0, variância ≈ 1)'},
    {n:1, tex:'a_k[i,j]=b_k+\\sum_{u=0}^{4}\\sum_{v=0}^{4}w_k[u,v]\\;x[i+u,\\,j+v]', lbl:'convolução (correlação cruzada) com pesos compartilhados', hot:[1,3,4]},
    {n:2, tex:'s_k[i,j]=\\sigma\\Big(\\beta_k\\!\\!\\sum_{u,v\\in\\{0,1\\}}\\!\\!a_k[2i+u,\\,2j+v]+\\beta_{0,k}\\Big)', lbl:'subamostragem 2×2: soma, coeficiente e viés treináveis, sigmoide', hot:[2,4]},
    {n:3, tex:'a^{(3)}_k=b_k+\\sum_{m\\in\\mathcal{S}(k)}w_{k,m}\\star s_m,\\qquad |\\mathcal{S}(k)|\\in\\{3,4,6\\}', lbl:'C3 lê apenas os mapas de S2 marcados na Tabela I'},
    {n:4, tex:'\\mathrm{C5}:\\;120\\times(16\\cdot25+1)=48\\,120\\text{ parâmetros}', lbl:'kernel 5×5 sobre mapas 5×5: cada unidade vê toda a camada S4'},
    {n:5, tex:'f(a)=A\\tanh(S\\,a),\\qquad A=1{,}7159,\\;\\;S=\\tfrac{2}{3}', lbl:'tangente hiperbólica escalada, usada em C1, C3, C5 e F6', hot:[1,5]},
    {n:6, tex:'y_i=\\sum_{j=1}^{84}\\big(x_j-w_{ij}\\big)^2,\\qquad \\hat c=\\arg\\min_i\\,y_i', lbl:'saída RBF: distância euclidiana de F6 ao protótipo de cada classe'}
  ],
  charts:[
    {name:'MNIST · Fig. 9', prov:'paper', note:'Erro no conjunto de teste do MNIST (%), Fig. 9 do artigo. Em azul, as redes convolucionais. <b>[dist]</b> = treino com distorções artificiais (translações, escalas, cisalhamentos). Os métodos clássicos usam a imagem 28×28 sem deslantamento.',
      fn: api => {
        const cats = ['Linear','k-NN euclidiano','MLP 28×28-300-10','40 PCA + quadrático','SVM polinomial grau 4','LeNet-1 (entrada 16×16)','LeNet-4','LeNet-5','LeNet-5 [dist]','LeNet-4 com boosting [dist]'];
        const v = [12.0,5.0,4.7,3.3,1.1,1.7,1.1,.95,.8,.7], cnn = i=>i>=5;
        const out = DL.C.bars({cats, series:[{name:'erro de teste (%)', vals:v, colf:i=>cnn(i)?DL.SER[0]:DL.SER[5]}], dec:2, min:0, max:13.5, hl:[7], xl:'erro de teste no MNIST (%)', catHead:'Método',
          fmt:x=>api.nf(x, x<1&&x!==.8&&x!==.7?2:1)})(api);
        api.legend([{name:'redes convolucionais', col:DL.SER[0]},{name:'outros métodos', col:DL.SER[5]}]);
        return out;
      }},
    {name:'Mapas ao vivo', prov:'calc', note:'Convolução calculada agora, pixel a pixel: a janela 5×5 percorre o dígito 32×32 com cada um de seis kernels <b>escolhidos à mão</b> (não são os pesos treinados do artigo), aplica f(a) = 1,7159·tanh(⅔a) e depois a subamostragem 2×2. Azul = ativação positiva; cinza-escuro = negativa. Passe o mouse no mapa grande para ver o campo receptivo.',
      fn: api => {
        const {ctx, W, H, TOK, SER, nf} = api;
        const maps = KERNELS.map(([nm,K])=>{ const c = map2(conv(X32, K), fS); return {nm, K, c, s:pool(c)}; });
        const big = Math.min(96, (H-92)), cIn = big/32, xIn = 6, yIn = 22, xC = xIn+big+34, cC = big/28*1, xS = xC+big+28, cS = cC, thumb = Math.min(46, (W-12)/6-8), yT = yIn+big+30;
        api.legend([{name:'positiva', col:SER[0]},{name:'negativa', col:'#1d2836'},{name:'janela 5×5', col:SER[1], type:'ln'}]);
        api.table(['kernel','ativação máx.','ativação mín.','média |a|'], maps.map(m=>{ const fl = m.c.flat(); return [m.nm, nf(Math.max(...fl),2), nf(Math.min(...fl),2), nf(fl.reduce((a,b)=>a+Math.abs(b),0)/fl.length,3)]; }));
        const per = 2300, t0 = api.now(); let hv = null;
        const cell = (v, x, y, c) => { const a = Math.min(1, Math.abs(v)/A); ctx.fillStyle = v>0 ? SER[0] : '#1d2836'; ctx.globalAlpha = .06+.9*a; ctx.fillRect(x, y, c+.3, c+.3); ctx.globalAlpha = 1; };
        function draw(){
          const t = api.STILL ? 1e9 : api.now()-t0, k = Math.min(5, Math.floor(t/per)), f = api.STILL||t>=6*per ? 1 : (t-k*per)/per;
          const m = maps[k], prog = Math.min(1, f/.78), nDone = Math.floor(prog*784), sDone = f<.78 ? 0 : Math.floor(Math.min(1,(f-.78)/.18)*196);
          api.clear();
          /* entrada */
          ctx.fillStyle = '#fff'; ctx.fillRect(xIn, yIn, big, big);
          RAW.forEach((row,i)=>row.forEach((v,j)=>{ if (v<.04) return; ctx.fillStyle = '#1d2836'; ctx.globalAlpha = v; ctx.fillRect(xIn+j*cIn, yIn+i*cIn, cIn+.3, cIn+.3); })); ctx.globalAlpha = 1;
          ctx.strokeStyle = TOK.axis; ctx.strokeRect(xIn+.5, yIn+.5, big-1, big-1);
          api.text('entrada 32×32', xIn, 14, {size:10.5, weight:700, col:TOK.t1});
          /* mapa C1 sendo preenchido */
          ctx.strokeStyle = TOK.axis; ctx.strokeRect(xC+.5, yIn+.5, big-1, big-1);
          const nShow = (k<5 || f<1) && !api.STILL ? nDone : 784;
          for (let q=0;q<nShow;q++){ const i = Math.floor(q/28), j = q%28; cell(m.c[i][j], xC+j*cC, yIn+i*cC, cC); }
          api.text(`C1 · ${m.nm}`, xC, 14, {size:10.5, weight:700, col:TOK.t1});
          /* janela 5×5 na entrada e pixel de saída */
          const q = hv ? hv[0]*28+hv[1] : Math.min(783, nDone), wi = Math.floor(q/28), wj = q%28;
          if (hv || f<.78){ ctx.save(); ctx.strokeStyle = SER[1]; ctx.lineWidth = 2; ctx.strokeRect(xIn+wj*cIn, yIn+wi*cIn, 5*cIn, 5*cIn); ctx.strokeRect(xC+wj*cC-.5, yIn+wi*cC-.5, cC+1, cC+1);
            ctx.globalAlpha = .35; ctx.beginPath(); ctx.moveTo(xIn+(wj+5)*cIn, yIn+wi*cIn); ctx.lineTo(xC+wj*cC, yIn+wi*cC); ctx.moveTo(xIn+(wj+5)*cIn, yIn+(wi+5)*cIn); ctx.lineTo(xC+wj*cC, yIn+(wi+1)*cC); ctx.stroke(); ctx.restore(); }
          /* S2 */
          ctx.strokeStyle = TOK.axis; ctx.strokeRect(xS+.5, yIn+.5, big/2-1, big/2-1);
          const sShow = api.STILL||f>=1 ? 196 : sDone;
          for (let q2=0;q2<sShow;q2++){ const i = Math.floor(q2/14), j = q2%14; cell(m.s[i][j], xS+j*cS, yIn+i*cS, cS); }
          api.text('S2 · 14×14', xS, 14, {size:10.5, weight:700, col:TOK.t1});
          /* kernel atual (miniatura) */
          const kc = Math.min(7, (W-xS-big/2-14)/5), kx = xS, ky = yIn+big/2+12;
          if (kc>3){ m.K.forEach((row,i)=>row.forEach((v,j)=>{ ctx.fillStyle = v>0?SER[0]:v<0?'#1d2836':'#fff'; ctx.globalAlpha = v===0?1:.25+.6*Math.min(1,Math.abs(v)*6); ctx.fillRect(kx+j*kc, ky+i*kc, kc-.6, kc-.6); })); ctx.globalAlpha = 1; api.text('kernel', kx, ky+5*kc+11, {size:10, col:TOK.t2}); }
          /* miniaturas dos 6 mapas */
          api.text('os seis mapas de C1', xIn, yT-6, {size:10.5, weight:700, col:TOK.t1});
          maps.forEach((mm,i)=>{ const done = i<k || (i===k && f>=1) || api.STILL || t>=6*per; const x = xIn+i*(thumb+8), c = thumb/28;
            ctx.strokeStyle = i===k&&!done ? SER[1] : TOK.axis; ctx.lineWidth = i===k&&!done ? 1.6 : 1; ctx.strokeRect(x+.5, yT+.5, thumb-1, thumb-1);
            if (done) mm.c.forEach((row,a)=>row.forEach((v,b)=>cell(v, x+b*c, yT+a*c, c)));
            api.text(String(i+1), x+thumb/2, yT+thumb+12, {size:10, col:TOK.t2, align:'center'}); });
          return t < 6*per+200 || !!hv;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = null; api.untip(); draw(); return; }
          if (x>=xC && x<xC+big && y>=yIn && y<yIn+big){ const i = Math.floor((y-yIn)/cC), j = Math.floor((x-xC)/cC); hv = [i,j]; draw();
            const t = api.now()-t0, k = Math.min(5, Math.floor(t/per)); api.tip(`<b>C1[${i}, ${j}]</b> · ${maps[k].nm}<br>a = ${nf(maps[k].c[i][j],3)}<br>campo receptivo: linhas ${i}–${i+4}, colunas ${j}–${j+4}`, x, y); }
          else { hv = null; api.untip(); draw(); } });
        return {};
      }},
    {name:'Parâmetros × conexões', prov:'paper', note:'Contagens da Seção II.B do artigo. As camadas convolucionais têm <b>poucos parâmetros e muitas conexões</b>: o mesmo kernel é reaplicado em todas as posições (compartilhamento de pesos). Nas camadas densas, cada conexão é um parâmetro. Total: cerca de 60 mil parâmetros e 340 908 conexões.',
      fn: api => DL.C.bars({cats:['C1 · conv 6@28×28','S2 · subamostragem','C3 · conv 16@10×10','S4 · subamostragem','C5 · conv 120','F6 · densa 84'],
        series:[{name:'parâmetros treináveis', vals:[156,12,1516,32,48120,10164]},{name:'conexões', vals:[122304,5880,151600,2000,48120,10164]}],
        min:0, max:190000, labelAll:true, catHead:'Camada', xl:'quantidade', fmt:v=>api.nf(v,0), axf:v=>v>=1000?api.nf(v/1000,0)+' mil':String(v)})(api)}
  ],
  cards:{
    oque:'Rede convolucional de 7 camadas (sem contar a entrada) que alterna <b>convolução</b> com pesos compartilhados e <b>subamostragem</b>, terminando em camadas densas e numa saída de base radial. Treinada de ponta a ponta por retropropagação.',
    intuicao:'Os primeiros kernels detectam traços e bordas em qualquer posição; a subamostragem esquece a posição exata; camadas mais altas combinam traços em partes e partes em dígitos. A estrutura embute o que se sabe sobre imagens: localidade e invariância a translação.',
    quando:'Reconhecimento de caracteres e dígitos (o sistema de leitura de cheques do artigo, em uso comercial, lia vários milhões de cheques por dia), imagens pequenas, ensino. É o ancestral direto de AlexNet, VGG e ResNet.',
    limite:'Pequena para imagens naturais grandes; tanh e subamostragem por média foram substituídas por ReLU e max-pooling; a saída RBF com protótipos fixos caiu em desuso em favor da softmax.',
    custo:'Cerca de 60 mil parâmetros e 340 908 conexões. Uma passada custa centenas de milhares de multiplicações: viável em hardware de 1998.'
  },
  refs:[
    {k:'paper', t:'LeCun, Y.; Bottou, L.; Bengio, Y.; Haffner, P. (1998). Gradient-based learning applied to document recognition. Proceedings of the IEEE, 86(11), 2278–2324.', u:'https://doi.org/10.1109/5.726791'},
    {k:'paper', t:'LeCun, Y.; Boser, B.; Denker, J. S. et al. (1989). Backpropagation applied to handwritten zip code recognition. Neural Computation, 1(4), 541–551.', u:'https://doi.org/10.1162/neco.1989.1.4.541'},
    {k:'paper', t:'Fukushima, K. (1980). Neocognitron: a self-organizing neural network model for a mechanism of pattern recognition unaffected by shift in position. Biological Cybernetics, 36(4), 193–202.', u:'https://doi.org/10.1007/BF00344251'},
    {k:'read', t:'Dumoulin, V.; Visin, F. (2016). A guide to convolution arithmetic for deep learning. arXiv:1603.07285.', u:'https://arxiv.org/abs/1603.07285'}
  ],
  books:[['goodfellow','Cap. 9 — Convolutional Networks'],['prince','Cap. 10 — Convolutional networks'],['d2l','Convolutional Neural Networks — LeNet'],['szeliski','Cap. 5 — Deep learning (redes convolucionais)'],['geron','Cap. 14 — Deep Computer Vision Using Convolutional Neural Networks'],['bishop','Cap. 10 — Convolutional Networks']]
});
})();
