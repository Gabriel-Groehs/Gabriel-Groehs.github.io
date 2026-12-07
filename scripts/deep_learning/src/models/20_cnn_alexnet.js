/* AlexNet — Krizhevsky, Sutskever & Hinton (2012), NeurIPS 25. Diagrama: as duas torres de GPU da Fig. 2,
   com campo receptivo de conv1 deslizando, insets de aumento de dados, max-pooling sobreposto, dropout e treino.
   Gráficos: ILSVRC top-5 por ano (Russakovsky et al., 2015; He et al., 2015), ReLU × tanh (esquemático), parâmetros × operações. */
(function(){
const f1 = v => Math.round(v*10)/10;
const MP = [[1,3,2,0,4],[5,2,7,1,3],[0,6,4,8,2],[3,1,5,2,9],[2,4,0,6,1]];
/* camadas (por GPU): x da face frontal, lado da face (espacial) e profundidade (canais) */
const LY = [
  {k:'conv1', x:166, s:56, d:16, sp:'55×55', ch:48, tot:96, ker:'11×11, passo 4'},
  {k:'conv2', x:276, s:34, d:26, sp:'27×27', ch:128, tot:256, ker:'5×5'},
  {k:'conv3', x:372, s:20, d:32, sp:'13×13', ch:192, tot:384, ker:'3×3'},
  {k:'conv4', x:454, s:20, d:32, sp:'13×13', ch:192, tot:384, ker:'3×3'},
  {k:'conv5', x:536, s:20, d:26, sp:'13×13', ch:128, tot:256, ker:'3×3'}
];
const YC = [126, 288];   /* centros verticais das torres (GPU 1, GPU 2) */
let T3 = 0;

DL.model({
  id:'alexnet', name:'AlexNet', full:'ImageNet Classification with Deep Convolutional Neural Networks', year:2012,
  authors:'Alex Krizhevsky, Ilya Sutskever & Geoffrey Hinton', venue:'NeurIPS 25 (2012)',
  fam:'cnn', tipo:'sup', apps:['vis'], parent:'lenet',
  summary:'A rede que inaugurou a era do deep learning em visão: 5 convoluções e 3 camadas densas, 60 milhões de parâmetros, ReLU, dropout e aumento de dados, treinada em duas GPUs. Venceu o ILSVRC-2012 com 15,3% de erro top-5, contra 26,2% do segundo colocado.',
  diaTitle:'duas torres de GPU (Fig. 2 do artigo)',
  vb:'0 0 960 476',
  legend:['ten','op','edge'],
  diagram: D => {
    const ten = (L, g) => D.tensor({x:L.x, y:YC[g]-L.s/2, w:L.s, h:L.s, d:L.d, s:L.st, n:L.st, badge:g===0 && L.badge!==false ? undefined : false, slices:3,
      label:g===1?L.k:'', dims:g===1?`${L.sp}×${L.tot}`:'', ly:g===1?(42-L.s/2):17, fs:12, hot:L.hot||[L.st]});
    LY[0].st = 1; LY[1].st = 2; LY[2].st = 3; LY[3].st = 3; LY[4].st = 3; LY[3].badge = false; LY[4].badge = false; LY[0].hot = [1]; LY[1].hot = [2]; LY[2].hot = [3]; LY[3].hot = [3]; LY[4].hot = [3];
    const R = L => L.x + L.s + L.d;            /* borda direita (com profundidade) */
    const cy = (L, g) => YC[g] - L.d*.31;       /* centro visual */
    let towers = '';
    [0,1].forEach(g=>{ LY.forEach(L=>{ towers += ten(L, g); }); });
    /* arestas dentro da mesma GPU */
    let ed = '';
    [0,1].forEach(g=>{
      ed += D.edge([[R(LY[0]), cy(LY[0],g)],[LY[1].x-2, cy(LY[1],g)]], {s:2, n:2, r:0});
      ed += D.edge([[R(LY[2]), cy(LY[2],g)],[LY[3].x-2, cy(LY[3],g)]], {s:3, n:3, r:0});
      ed += D.edge([[R(LY[3]), cy(LY[3],g)],[LY[4].x-2, cy(LY[4],g)]], {s:3, n:3, r:0});
    });
    /* conv2 → conv3 cruza as GPUs */
    [0,1].forEach(a=>[0,1].forEach(b=>{ ed += D.edge([[R(LY[1]), cy(LY[1],a)],[LY[2].x-2, cy(LY[2],b)]], {s:3, n:3, curve:.5, flow:a===b?1:2}); }));
    /* densas */
    const FC = [{x:622,k:'FC6'},{x:672,k:'FC7'}];
    let fc = '';
    FC.forEach((F,i)=>[0,1].forEach(g=>{ fc += D.box({x:F.x, y:YC[g]-40, w:16, h:80, t:'', s:4, n:4, rx:3, badge:i===0&&g===0?undefined:false}); }));
    fc += D.txt(630, YC[1]+46, 'FC6', {c:'t1', s:4, n:4, size:12}) + D.txt(630, YC[1]+59, '4096', {c:'tm', s:4, n:4, size:10});
    fc += D.txt(680, YC[1]+46, 'FC7', {c:'t1', s:4, n:4, size:12}) + D.txt(680, YC[1]+59, '4096', {c:'tm', s:4, n:4, size:10});
    [0,1].forEach(a=>[0,1].forEach(b=>{ fc += D.edge([[R(LY[4]), cy(LY[4],a)],[620, YC[b]]], {s:4, n:4, curve:.55, flow:a===b?1:2}); fc += D.edge([[638, YC[a]],[670, YC[b]]], {s:4, n:4, curve:.5, flow:1}); }));
    [0,1].forEach(a=>{ fc += D.edge([[688, YC[a]],[722, 207]], {s:5, n:5, curve:.5}); });
    /* dimensões do diagrama de entrada */
    return `
    ${D.plate({x:154,y:62,w:552,h:100,label:'GPU 1',s:1,n:1,hot:[1,3,4]})}
    ${D.plate({x:154,y:224,w:552,h:100,label:'GPU 2',s:1,n:1,hot:[1,3,4]})}
    <!-- entrada -->
    ${D.tensor({x:24,y:160,w:96,h:96,d:8,s:0,n:0,label:'ENTRADA',dims:'224×224×3',ly:20,fs:12,inner:`<rect x="30" y="166" width="84" height="84" rx="2" fill="url(#hatch)" opacity=".35"/>`})}
    ${D.edge([[128,190],[164,YC[0]+4]],{s:1,n:1,curve:.5})}
    ${D.edge([[128,226],[164,YC[1]-4]],{s:1,n:1,curve:.5})}
    <rect class="scan" id="axIn" x="26" y="162" width="5" height="5" data-scan="26 162 18.2 18.2 5 5 520" ${D.dat({s:1,n:1})}/>
    <rect class="scan" id="axOut" x="166" y="98" width="4" height="4" data-scan="166 98 10.4 10.4 5 5 520" ${D.dat({s:1,n:1})}/>
    <polygon id="axCone" points="" fill="var(--bc)" fill-opacity=".12" stroke="var(--bc)" stroke-width=".8" stroke-dasharray="3 2" ${D.dat({s:1,n:1,hot:[1]})}/>
    ${towers}
    ${ed}
    ${fc}
    ${D.txt(202, 182, '11×11 · passo 4', {c:'tm', s:1, n:1, hot:[1], size:10})}
    ${D.txt(306, 182, '5×5', {c:'tm', s:2, n:2, hot:[2], size:10})}
    ${['398','480','559'].map(x=>D.txt(+x, 182, '3×3', {c:'tm', s:3, n:3, hot:[3], size:10})).join('')}
    ${D.txt(257, 203, 'LRN, pool', {c:'tm', s:2, n:2, hot:[2], size:10})}
    ${D.txt(314, 203, 'LRN, pool', {c:'tm', s:2, n:2, hot:[2], size:10})}
    ${D.txt(590, 203, 'pool → 6×6×256', {c:'tm', s:3, n:3, hot:[3], size:10})}
    ${D.txt(655, 182, 'dropout 0,5', {c:'tm', s:4, n:4, hot:[4], size:10})}
    <!-- saída -->
    ${D.box({x:722,y:152,w:18,h:110,t:'',s:5,n:5,rx:3})}
    ${D.txt(731,280,'FC8',{c:'t1',s:5,n:5,size:12})}${D.txt(731,293,'1000',{c:'tm',size:10,s:5,n:5})}
    ${D.edge([[742,207],[772,207]],{s:5,n:5})}
    ${D.plate({x:776,y:132,w:168,h:150,label:'SOFTMAX · TOP-5',s:5,n:5,hot:[5]})}
    ${['leopardo','jaguar','guepardo','leopardo-das-neves','gato-egípcio'].map((c,i)=>`<rect class="grx" x="790" y="${158+i*24}" width="${[118,46,24,12,6][i]}" height="9" rx="2" fill="var(--bc)" fill-opacity="${i?'.45':'.9'}" ${D.dat({s:5,n:5,style:`transition-delay:${i*90}ms`})}/>${D.txt(790, 154+i*24, c, {c:i?'t2':'tmb', a:'start', s:5, n:5, size:i?10.5:11, hot:i?[]:[5]})}`).join('')}
    ${D.txt(860,276,'exemplo como na Fig. 4',{c:'t2',s:5,n:5,size:10})}
    <!-- insets -->
    ${D.plate({x:20,y:388,w:218,h:80,label:'AUMENTO DE DADOS',s:0,n:0,hot:[0]})}
    <rect x="36" y="402" width="56" height="56" fill="url(#hatch)" opacity=".5" stroke="#9fb1c4" ${D.dat({s:0,n:0,hot:[]})}/>
    <rect class="scan" x="36" y="402" width="49" height="49" data-scan="36 402 7 7 2 2 700" ${D.dat({s:0,n:0})}/>
    ${D.txt(100,414,'256×256 → recorte',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(100,428,'aleatório 224×224',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(100,442,'+ reflexão horizontal',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.txt(100,456,'+ PCA das cores RGB',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${D.plate({x:250,y:388,w:250,h:80,label:'MAX-POOL 3×3, PASSO 2',s:2,n:2,hot:[2]})}
    ${D.grid({x:266,y:402,rows:5,cols:5,cell:11,gap:1,nums:true,vals:MP,colf:()=> 'var(--bc)',opf:v=>.08+.07*v,s:2,n:2,hot:[2]})}
    ${D.scan({x0:265,y0:401,w:36,h:36,dx:24,dy:24,nx:2,ny:2,ms:900,s:2,n:2})}
    ${D.edge([[328,431],[344,431]],{s:2,n:2,flow:false})}
    ${D.grid({x:348,y:418,rows:2,cols:2,cell:14,gap:1,nums:true,vals:[[7,8],[6,9]],colf:()=> 'var(--bc)',opf:v=>.15+.07*v,s:2,n:2,hot:[2]})}
    ${D.scan({x0:347,y0:417,w:16,h:16,dx:15,dy:15,nx:2,ny:2,ms:900,s:2,n:2})}
    ${D.txt(384,414,'janelas se sobrepõem',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(384,428,'(z = 3 > s = 2):',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(384,442,'−0,4 / −0,3 p.p. no',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.txt(384,456,'erro top-1 / top-5',{c:'t2',a:'start',s:2,n:2,size:10.5})}
    ${D.plate({x:512,y:388,w:236,h:80,label:'DROPOUT p = 0,5',s:4,n:4,hot:[4]})}
    ${[0,1,2,3,4].map(i=>`<g class="nu" ${D.dat({s:4,n:4,hot:[]})}><circle cx="536" cy="${404+i*13}" r="5"/></g>`).join('')}
    ${[0,1,2,3,4].map(i=>[0,1,2,3,4].map(j=>`<line id="dpL${i}${j}" x1="541" y1="${404+i*13}" x2="589" y2="${404+j*13}" stroke="var(--bc)" stroke-opacity=".35" stroke-width=".8" ${D.dat({s:4,n:4,hot:[]})}/>`).join('')).join('')}
    ${[0,1,2,3,4].map(j=>`<g ${D.dat({s:4,n:4,hot:[]})}><circle id="dpN${j}" cx="594" cy="${404+j*13}" r="5" fill="var(--bc)" fill-opacity=".6" stroke="var(--bc)" stroke-width="1.2"/><path id="dpX${j}" d="M589 ${399+j*13} L599 ${409+j*13} M599 ${399+j*13} L589 ${409+j*13}" stroke="#1d2836" stroke-width="1.6" style="opacity:0"/></g>`).join('')}
    ${D.txt(612,414,'cada neurônio some',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(612,428,'com prob. 0,5 a cada',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(612,442,'exemplo; no teste, todos',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(612,456,'ativos e saída × 0,5',{c:'t2',a:'start',s:4,n:4,size:10.5})}
    ${D.plate({x:760,y:388,w:184,h:80,label:'TREINO',s:6,n:6,hot:[6]})}
    ${D.txt(774,414,'SGD, momento 0,9, lote 128',{c:'t2',a:'start',s:6,n:6,size:10.5})}
    ${D.txt(774,428,'decaimento de pesos 0,0005',{c:'t2',a:'start',s:6,n:6,size:10.5})}
    ${D.txt(774,442,'η = 0,01, ÷ 10 três vezes',{c:'t2',a:'start',s:6,n:6,size:10.5})}
    ${D.txt(774,456,'~90 ciclos · 5–6 dias · 2 GPUs',{c:'t2',a:'start',s:6,n:6,size:10.5})}
    `;
  },
  onStep:(k,svg)=>{
    svg.querySelectorAll('rect.scan').forEach(r=>{ r.style.opacity = r.classList.contains('hot') ? '' : '0'; });
    svg.querySelectorAll('path.cv[data-s], g.ed[data-s]').forEach(e=>{ e.style.opacity = +e.dataset.s <= k ? '' : '0'; });
    const c = svg.querySelector('#axCone'); if (c) c.style.opacity = k===1 ? '' : '0';
    if (k===4) T3 = 0;
  },
  tick:(t,k,svg)=>{
    if (k===1){ const a = svg.querySelector('#axIn'), b = svg.querySelector('#axOut'), c = svg.querySelector('#axCone'); if (!a||!b||!c) return;
      const ax = +a.getAttribute('x'), ay = +a.getAttribute('y'), bx = +b.getAttribute('x'), by = +b.getAttribute('y');
      c.setAttribute('points', `${f1(ax+5)},${f1(ay)} ${f1(bx)},${f1(by)} ${f1(bx)},${f1(by+4)} ${f1(ax+5)},${f1(ay+5)}`); }
    if (k===4){ const e = Math.floor(t/850); if (e===T3) return; T3 = e; let s = (e*2654435761)>>>0; const rnd = ()=>{ s = (s*1664525+1013904223)>>>0; return s/4294967296; };
      const m = [0,1,2,3,4].map(()=>rnd()<.5);
      m.forEach((off,j)=>{ const n = svg.querySelector('#dpN'+j), x = svg.querySelector('#dpX'+j); if (n) n.style.opacity = off ? '.18' : ''; if (x) x.style.opacity = off ? '1' : '0';
        for (let i=0;i<5;i++){ const l = svg.querySelector('#dpL'+i+j); if (l) l.style.opacity = off ? '.08' : ''; } }); }
  },
  steps:[
    {t:'Entrada e aumento', d:'$224\\times224\\times3$', cap:'As imagens do ImageNet são reduzidas a 256×256 e a rede vê <b>recortes aleatórios 224×224</b> e suas reflexões horizontais, o que multiplica o conjunto de treino por 2048. Uma segunda forma de aumento soma às cores um ruído ao longo das <b>componentes principais RGB</b> do conjunto. Sem isso, dizem os autores, a rede sofreria sobreajuste severo.',
      sym:[['\\mathbf{p}_i,\\lambda_i','autovetores e autovalores da covariância RGB'],['\\alpha_i\\sim\\mathcal{N}(0;\\,0{,}1)','sorteado por imagem']], ex:'32\\times32\\text{ posições}\\times2\\text{ reflexões}=2048'},
    {t:'conv1 · ReLU', d:'96 kernels $11\\times11$, passo 4', cap:'A primeira camada aplica <b>96 kernels 11×11×3 com passo 4</b>, divididos entre as duas GPUs (48 em cada), gerando mapas 55×55. Todas as camadas usam <b>ReLU</b>, f(x) = max(0, x): sem saturação, o treino fica várias vezes mais rápido que com tanh. A faixa colorida mostra o campo receptivo de um pixel de saída deslizando pela imagem.',
      sym:[['\\max(0,x)','ReLU (não satura para x > 0)'],['s=4','passo (stride)']], ex:'\\tfrac{227-11}{4}+1=55\\;\\;(\\text{com }224\\text{ a conta não fecha})'},
    {t:'LRN e max-pool', d:'normalização e pooling sobreposto', cap:'Após conv1 e conv2 vêm a <b>normalização local da resposta</b> (LRN, uma inibição lateral entre mapas vizinhos) e o <b>max-pooling sobreposto</b>: janelas 3×3 com passo 2, que se sobrepõem. Segundo o artigo, a LRN reduz o erro top-1/top-5 em 1,4/1,2 pontos e a sobreposição em 0,4/0,3. conv2 aplica 256 kernels 5×5 sobre os mapas 27×27.',
      sym:[['k,n,\\alpha,\\beta','2; 5; 10^{-4}; 0{,}75'],['z=3,\\;s=2','janela maior que o passo']]},
    {t:'conv3–conv5 · duas GPUs', d:'$3\\times3$, 384–384–256', cap:'As GPUs só se comunicam em certas camadas: <b>conv3 lê os mapas das duas</b>, enquanto conv4 e conv5 leem só os da própria GPU. Era um limite de hardware (3 GB por GTX 580) que virou um padrão: a GPU 1 aprendeu kernels quase sem cor e a GPU 2, kernels coloridos (Fig. 3 do artigo). Depois de conv5, um max-pool deixa 6×6×256.',
      sym:[['384,\\,384,\\,256','kernels de conv3, conv4, conv5'],['13\\times13','resolução das três camadas']], ex:'6\\times6\\times256=9\\,216\\text{ entradas para FC6}'},
    {t:'FC6–FC7 · dropout', d:'4096 + 4096, $p=0{,}5$', cap:'Duas camadas densas de 4096 neurônios concentram a maior parte dos 60 milhões de parâmetros. O <b>dropout</b> zera cada neurônio com probabilidade 0,5 a cada exemplo, impedindo coadaptações: cada neurônio precisa ser útil com subconjuntos aleatórios dos outros. No teste, todos ficam ativos e as saídas são multiplicadas por 0,5. Dobra o tempo de convergência, mas é o que segura o sobreajuste.',
      sym:[['m_i\\sim\\operatorname{Bernoulli}(0{,}5)','máscara'],['0{,}5\\,h','correção no teste']], ex:'9\\,216\\times4\\,096\\approx37{,}7\\text{ milhões de pesos só em FC6}'},
    {t:'FC8 · softmax', d:'1000 classes', cap:'A última camada tem 1000 saídas e a <b>softmax</b> as converte em probabilidades. O erro <b>top-5</b> conta como acerto se a classe certa estiver entre as 5 mais prováveis, como no exemplo do leopardo da Fig. 4. Um comitê de 7 redes (duas pré-treinadas com dados extras) fez 15,3% de erro top-5 no teste do ILSVRC-2012; o segundo lugar, 26,2%.',
      sym:[['P(y=c\\mid x)','probabilidade da classe c'],['\\text{top-5}','acerto se a classe estiver entre as 5 maiores']]},
    {t:'Treino', d:'SGD com momento', cap:'Treino por <b>descida do gradiente estocástica</b> com momento 0,9, lotes de 128, decaimento de pesos 0,0005 (que, notam os autores, reduz também o erro de treino) e taxa 0,01 dividida por 10 quando o erro de validação parava de cair. Foram cerca de 90 ciclos pelos 1,2 milhão de imagens, em <b>5 a 6 dias em duas GTX 580</b>.',
      sym:[['\\epsilon','taxa de aprendizado'],['v','velocidade (momento)']], ms:5000}
  ],
  fm:[
    {n:0, tex:'\\tilde x=\\operatorname{crop}_{224}(x)+\\big[\\mathbf{p}_1\\;\\mathbf{p}_2\\;\\mathbf{p}_3\\big]\\big[\\alpha_1\\lambda_1,\\;\\alpha_2\\lambda_2,\\;\\alpha_3\\lambda_3\\big]^{\\top}', lbl:'recorte aleatório (e reflexão) + ruído de cor nas componentes principais RGB'},
    {n:1, tex:'f(x)=\\max(0,\\,x),\\qquad n_{\\text{out}}=\\Big\\lfloor\\frac{n-k}{s}\\Big\\rfloor+1', lbl:'ReLU e tamanho da saída de uma convolução (kernel k, passo s)'},
    {n:2, tex:'b^{i}_{x,y}=a^{i}_{x,y}\\Big/\\Big(k+\\alpha\\!\\!\\sum_{j=\\max(0,\\,i-n/2)}^{\\min(N-1,\\,i+n/2)}\\!\\!\\big(a^{j}_{x,y}\\big)^{2}\\Big)^{\\beta}', lbl:'normalização local da resposta (LRN): k = 2, n = 5, α = 10⁻⁴, β = 0,75'},
    {n:2, tex:'p_{x,y}=\\max_{0\\le u,v<3}\\;a_{2x+u,\\;2y+v}', lbl:'max-pooling sobreposto: janela 3×3, passo 2'},
    {n:3, tex:'a^{(3)}=W^{(3)}\\star\\big[\\,a^{(2)}_{\\text{GPU 1}}\\;\\|\\;a^{(2)}_{\\text{GPU 2}}\\,\\big]', lbl:'conv3 lê os mapas das duas GPUs; conv2, conv4 e conv5 só os da própria GPU'},
    {n:4, tex:'\\tilde h=m\\odot h,\\quad m_i\\sim\\operatorname{Bernoulli}(0{,}5);\\qquad \\text{teste: }0{,}5\\,h', lbl:'dropout nas camadas FC6 e FC7'},
    {n:5, tex:'P(y=c\\mid x)=\\frac{e^{z_c}}{\\sum_{j=1}^{1000}e^{z_j}}', lbl:'softmax sobre as 1000 classes do ILSVRC'},
    {n:6, tex:'v\\leftarrow0{,}9\\,v-0{,}0005\\,\\epsilon\\,w-\\epsilon\\Big\\langle\\frac{\\partial L}{\\partial w}\\Big\\rangle_{D_i},\\qquad w\\leftarrow w+v', lbl:'regra de atualização do artigo: momento 0,9 e decaimento de pesos 0,0005'}
  ],
  charts:[
    {name:'ILSVRC top-5', prov:'paper', note:'Erro top-5 do vencedor da tarefa de classificação do ILSVRC por ano, sem dados externos (Russakovsky et al., 2015; o de 2015 em He et al., 2015). Com dados extras do ImageNet de 2011, a AlexNet fez 15,3%. A linha tracejada é o erro de um anotador humano treinado (5,1%), medido no mesmo estudo.',
      fn: api => {
        const {ctx, TOK, SER, nf} = api;
        const D0 = [{y:'2010',t:'NEC-UIUC',v:28.2},{y:'2011',t:'XRCE',v:25.8},{y:'2012',t:'AlexNet',v:16.4,x:15.3},{y:'2013',t:'Clarifai',v:11.7},{y:'2014',t:'GoogLeNet',v:6.7},{y:'2015',t:'ResNet',v:3.57}];
        const F = api.frame({l:40, r:10, t:16, b:44, xmin:0, xmax:1, ymin:0, ymax:32, xticks:false, yt:[0,10,20,30], yf:v=>v+'%', yl:''});
        api.legend([{name:'sem redes profundas', col:SER[5]},{name:'redes convolucionais', col:SER[0]},{name:'humano (5,1%)', col:TOK.t2, type:'dash'}]);
        api.table(['Ano','Vencedor','Erro top-5 (%)'], D0.map(d=>[d.y, d.t, nf(d.v, d.v%1&&String(d.v).split('.')[1].length>1?2:1)+(d.x?` (${nf(d.x,1)} com dados extras)`:'')]));
        const band = (F.x1-F.x0)/D0.length, bw = Math.min(34, band*.58), t0 = api.now(); let hv = -1;
        function draw(){
          const t = (api.now()-t0)/1800; api.clear(); F.draw();
          ctx.save(); ctx.strokeStyle = TOK.t2; ctx.setLineDash([5,4]); ctx.beginPath(); ctx.moveTo(F.x0, F.Y(5.1)); ctx.lineTo(F.x1, F.Y(5.1)); ctx.stroke(); ctx.restore();
          D0.forEach((d,i)=>{ const p = api.ease((t-i*.12)*1.6); const cx = F.x0+band*(i+.5), col = i<2 ? SER[5] : SER[0];
            ctx.globalAlpha = hv>=0 && hv!==i ? .45 : 1; api.rbar(cx-bw/2, F.Y(d.v*p), bw, F.Y(0)-F.Y(d.v*p), col); ctx.globalAlpha = 1;
            if (p>.02) api.text(nf(d.v*p, d.v%1&&String(d.v).split('.')[1].length>1?2:1), cx, F.Y(d.v*p)-5, {align:'center', size:10.5, weight:700, col:TOK.t1});
            api.text(d.y, cx, F.y1+14, {align:'center', size:10.5, weight:600, col:TOK.t1}); api.text(d.t, cx, F.y1+27, {align:'center', size:10, col:i===2?TOK.t1:TOK.t2, weight:i===2?700:500}); });
          /* queda de 2011 para 2012 */
          const q = api.ease((t-.9)*2); if (q>0){ const x1 = F.x0+band*1.5+bw/2+3, x2 = F.x0+band*2.5-bw/2-3, y1 = F.Y(25.8), y2 = F.Y(16.4); ctx.save(); ctx.globalAlpha = q; ctx.strokeStyle = TOK.t1; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2+bw*.3, y1); ctx.lineTo(x2+bw*.3, y2-14); ctx.stroke(); ctx.restore(); api.text('−9,4 p.p.', x2+bw*.3+4, (y1+y2)/2-6, {size:10.5, weight:700, col:TOK.t1}); }
          api.text('humano 5,1%', F.x1, F.Y(5.1)-5, {align:'right', size:10, col:TOK.t2, weight:600});
          return t < 2;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = -1; api.untip(); draw(); return; } const i = Math.floor((x-F.x0)/band); if (i<0||i>=D0.length){ hv = -1; api.untip(); draw(); return; } hv = i; draw(); const d = D0[i];
          api.tip(`<b>${d.y} · ${d.t}</b><br>erro top-5: ${nf(d.v, d.v%1&&String(d.v).split('.')[1].length>1?2:1)}%${d.x?`<br>${nf(d.x,1)}% com dados extras`:''}`, x, y); });
        return {};
      }},
    {name:'ReLU × tanh', prov:'sim', note:'<b>Curvas esquemáticas.</b> Do artigo (Fig. 1) vêm só dois fatos: numa rede convolucional de 4 camadas no CIFAR-10, a versão com ReLU atinge 25% de erro de treino <b>seis vezes mais rápido</b> que a mesma rede com tanh. O formato das curvas é ilustrativo.',
      fn: api => {
        const ep = Array.from({length:81},(_,i)=>i*.5), cr = e => .08+.7*Math.exp(-e/2.6), ct = e => .08+.7*Math.exp(-e/(2.6*6));
        return DL.C.lines({xmin:0, xmax:40, ymin:0, ymax:.8, xl:'épocas', yl:'erro de treino', yt:[0,.25,.5,.75], yf:v=>api.nf(v*100,0)+'%', xt:[0,10,20,30,40], endLabels:true, tf:v=>api.nf(v*100,1)+'%',
          marks:[{x:2.6*Math.log(.7/.17), label:'ReLU: 25%'},{x:2.6*6*Math.log(.7/.17), label:'tanh: 25%'}],
          series:[{name:'ReLU', pts:ep.map(e=>[e, cr(e)]), col:DL.SER[0]},{name:'tanh', pts:ep.map(e=>[e, ct(e)]), col:DL.SER[1], dash:[6,4]}]})(api);
      }},
    {name:'Parâmetros × operações', prov:'calc', note:'Contagem exata a partir da arquitetura (kernels, canais por GPU e conexões entre GPUs): as camadas convolucionais têm só ~6% dos 61 milhões de parâmetros, mas fazem ~92% das ~0,72 bilhão de multiplicações-somas por imagem; as densas são o oposto.',
      fn: api => {
        const L = [['conv1',11*11*3*96+96, 55*55*96*11*11*3],['conv2',5*5*48*256+256, 27*27*256*5*5*48],['conv3',3*3*256*384+384, 13*13*384*3*3*256],['conv4',3*3*192*384+384, 13*13*384*3*3*192],['conv5',3*3*192*256+256, 13*13*256*3*3*192],['FC6',6*6*256*4096+4096, 6*6*256*4096],['FC7',4096*4096+4096, 4096*4096],['FC8',4096*1000+1000, 4096*1000]];
        return DL.C.bars({cats:L.map(l=>l[0]), series:[{name:'parâmetros (milhões)', vals:L.map(l=>l[1]/1e6)},{name:'multiplicações-somas (milhões)', vals:L.map(l=>l[2]/1e6)}],
          min:0, max:250, dec:1, labelAll:true, catHead:'Camada', xl:'milhões', fmt:v=>api.nf(v, v<10?2:1),
          tipx:i=>`parâmetros: ${api.nf(L[i][1],0)}<br>mult.-somas: ${api.nf(L[i][2],0)}`})(api);
      }}
  ],
  cards:{
    oque:'Rede convolucional de 8 camadas com pesos (5 convolucionais e 3 densas), cerca de 60 milhões de parâmetros e 650 mil neurônios, treinada no ImageNet (1,2 milhão de imagens, 1000 classes) em duas GPUs.',
    intuicao:'Mesma receita da LeNet, só que muito maior, com dados muito maiores e três truques que tornaram isso viável: ReLU (treino rápido), dropout e aumento de dados (contra o sobreajuste) e GPUs (força bruta).',
    quando:'Marco histórico e ponto de partida didático. Seus pesos pré-treinados foram muito usados como extratores de características (as ativações de 4096 dimensões de FC7) antes de VGG e ResNet.',
    limite:'Kernels grandes (11×11) e LRN caíram em desuso; as camadas densas concentram parâmetros e sobreajuste; a divisão em duas GPUs era uma limitação de hardware, não uma escolha de modelagem.',
    custo:'~61 milhões de parâmetros e ~0,72 bilhão de multiplicações-somas por imagem 224×224. Treino: 5 a 6 dias em duas NVIDIA GTX 580 de 3 GB.'
  },
  refs:[
    {k:'paper', t:'Krizhevsky, A.; Sutskever, I.; Hinton, G. E. (2012). ImageNet classification with deep convolutional neural networks. Advances in Neural Information Processing Systems 25, 1097–1105.', u:'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html'},
    {k:'paper', t:'Krizhevsky, A.; Sutskever, I.; Hinton, G. E. (2017). ImageNet classification with deep convolutional neural networks. Communications of the ACM, 60(6), 84–90.', u:'https://doi.org/10.1145/3065386'},
    {k:'paper', t:'Russakovsky, O.; Deng, J.; Su, H. et al. (2015). ImageNet Large Scale Visual Recognition Challenge. International Journal of Computer Vision, 115(3), 211–252.', u:'https://doi.org/10.1007/s11263-015-0816-y'},
    {k:'paper', t:'Srivastava, N.; Hinton, G.; Krizhevsky, A.; Sutskever, I.; Salakhutdinov, R. (2014). Dropout: a simple way to prevent neural networks from overfitting. Journal of Machine Learning Research, 15(56), 1929–1958.', u:'https://jmlr.org/papers/v15/srivastava14a.html'},
    {k:'paper', t:'Deng, J.; Dong, W.; Socher, R.; Li, L.-J.; Li, K.; Fei-Fei, L. (2009). ImageNet: a large-scale hierarchical image database. CVPR 2009, 248–255.', u:'https://doi.org/10.1109/CVPR.2009.5206848'},
    {k:'read', t:'Zeiler, M. D.; Fergus, R. (2014). Visualizing and understanding convolutional networks. ECCV 2014. arXiv:1311.2901.', u:'https://arxiv.org/abs/1311.2901'}
  ],
  books:[['d2l','Modern Convolutional Neural Networks — AlexNet'],['geron','Cap. 14 — Deep Computer Vision Using Convolutional Neural Networks'],['goodfellow','Cap. 7 — Regularization (7.12 Dropout)'],['szeliski','Cap. 5 — Deep learning'],['prince','Cap. 10 — Convolutional networks'],['chollet','Cap. 8 — Introduction to deep learning for computer vision']]
});
})();
