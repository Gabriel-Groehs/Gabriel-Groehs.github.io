/* GCN — Kipf & Welling (arXiv 2016; ICLR 2017). Diagrama: grafo, A → Â, agregação no nó 4, duas camadas e perda só nos nós rotulados. */
(function(){
/* grafo do diagrama: 8 nós, 3 classes; o nó 4 é o foco do zoom */
const P = {1:[62,100],2:[134,76],3:[84,176],4:[172,150],5:[128,224],6:[238,92],7:[240,194],8:[196,236]};
const E = [[1,2],[1,3],[2,3],[2,4],[3,5],[4,5],[4,6],[4,7],[6,7],[5,8],[7,8]];
const CLS = {1:'A',2:'A',3:'A',4:'B',5:'C',6:'B',7:'B',8:'C'};
const LAB = [1,6,8];                       /* nós rotulados (um por classe) */
const LOOP = {1:200,2:-100,3:180,4:-20,5:160,6:-50,7:15,8:12};   /* direção do autolaço (graus) */
const deg = {}; Object.keys(P).forEach(i=>deg[i]=0); E.forEach(([a,b])=>{ deg[a]++; deg[b]++; });
const adj = (i,j)=>E.some(([a,b])=>(a===i&&b===j)||(a===j&&b===i));
const dt = i=>deg[i]+1;
const Ahat = (i,j)=>(i===j||adj(i,j)) ? 1/Math.sqrt(dt(i)*dt(j)) : 0;
const NB = [2,5,6,7,4];                    /* vizinhos de 4 e o autolaço */
const FEAT = {1:[.9,.7,.1,0],2:[.8,.5,.2,.1],3:[.7,.9,0,.2],4:[.1,.3,.9,.6],5:[0,.2,.3,.9],6:[.2,.1,.8,.7],7:[.1,.2,.7,.9],8:[0,.1,.2,.8]};
const f2 = v=>DL.util.nf(v,2);

DL.model({
  id:'gcn', name:'GCN', full:'Graph Convolutional Network', year:2016,
  authors:'Thomas N. Kipf & Max Welling', venue:'ICLR 2017',
  fam:'gnn', tipo:'sup', apps:['graph'], parent:'lenet',
  summary:'Leva a ideia da convolução para grafos: cada camada mistura o vetor de cada nó com os dos vizinhos, com pesos dados pela estrutura (Â), e aplica uma transformação linear compartilhada. Duas camadas e 5% de nós rotulados bastam para classificar uma rede de citações inteira.',
  diaTitle:'propagação Â·H·W e agregação num nó',
  vb:'0 0 960 566',
  legend:['box','op','ten','edge','grad'],
  diagram: D => {
    const R = 13;
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const sh = (a,b,ra=R,rb=R)=>{ const [x1,y1]=P[a],[x2,y2]=P[b], L=Math.hypot(x2-x1,y2-y1), ux=(x2-x1)/L, uy=(y2-y1)/L; return [[+(x1+ux*ra).toFixed(1),+(y1+uy*ra).toFixed(1)],[+(x2-ux*rb).toFixed(1),+(y2-uy*rb).toFixed(1)]]; };
    const loop = i=>{ const [x,y]=P[i], a=LOOP[i]*Math.PI/180, p=(da,rr)=>[(x+rr*Math.cos(a+da)).toFixed(1),(y+rr*Math.sin(a+da)).toFixed(1)];
      const s=p(-.5,R+1), c1=p(-.62,R+22), c2=p(.62,R+22), e=p(.5,R+1); return `M${s[0]} ${s[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${e[0]} ${e[1]}`; };
    let g = D.plate({x:18,y:30,w:264,h:240,label:'GRAFO G = (V, E)',tw:142,s:0,n:0,hot:[0,2]});
    g += E.map(([a,b])=>D.edge(sh(a,b),{s:0,n:0,hot:[0],noarrow:true,flow:false})).join('');
    g += Object.keys(P).map(i=>D.curve(loop(+i),{s:1,n:1,hot:[1],w:1.6})).join('');
    g += [2,5,6,7].map(j=>D.edge(sh(j,4,R,R+1),{s:2,n:2,flow:2})).join('');
    g += Object.keys(P).map(i=>D.op({x:P[i][0],y:P[i][1],r:R,t:i,s:0,n:0,hot:[0],fs:13})).join('');
    g += D.op({x:P[4][0],y:P[4][1],r:R+1,t:'4',s:2,n:2,hot:[2,3],fs:13});
    g += D.txt(150,262,'arestas = citações · nó = artigo',{c:'t2',s:0,n:0,size:10.5});
    /* matrizes A e Â */
    const cell = 10, gap = 1.5;
    g += D.grid({x:292,y:74,rows:8,cols:8,cell,gap,id:'gcnA',s:0,n:0,hot:[0],vals:(i,j)=>adj(i+1,j+1)?1:0,label:'A · adjacência',dims:'N × N'});
    g += D.edge([[386,119],[396,119]],{s:1,n:1,flow:false});
    g += D.box({x:398,y:94,w:84,h:50,t:'Ã = A + I',sub:'D̃⁻½ Ã D̃⁻½',s:1,n:1,fs:12.5,badge:false});
    g += D.edge([[482,119],[492,119]],{s:1,n:1,flow:false});
    g += D.grid({x:496,y:74,rows:8,cols:8,cell,gap,id:'gcnAh',s:1,n:1,hot:[1,2],vals:(i,j)=>Math.min(1,Ahat(i+1,j+1)/.34),label:'Â · normalizada',dims:'1 / √(d̃ᵢ d̃ⱼ)'});
    g += D.txt(593,117,'4',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5});
    /* Â alimenta as duas camadas */
    /* zoom: agregação no nó 4 */
    g += D.plate({x:604,y:30,w:338,h:240,label:'ZOOM · AGREGAÇÃO NO NÓ 4',tw:190,s:2,n:2,hot:[2,3]});
    NB.forEach((j,q)=>{ const y = 68+q*40;
      g += D.op({x:628,y,r:11,t:String(j),s:2,n:2,hot:[2],fs:12});
      g += D.vec({x:646,y:y-5,len:4,cell:9,gap:1,dir:'h',vals:(i,q)=>FEAT[j][q],s:2,n:2,hot:[2],frame:false,badge:false});
      g += D.edge([[690,y],[744,148]],{s:2,n:2,label:f2(Ahat(4,j))+(j===4?' (autolaço)':''),lx:694,ly:y>148?y+15:y-7,la:'start'}); });
    g += D.op({x:760,y:148,r:16,t:'Σ',s:2,n:2,fs:17}) + B(744,130,2);
    g += D.txt(778,190,'Σⱼ Â₄ⱼ hⱼ',{c:'tmb',a:'start',s:2,n:2,hot:[2]});
    g += D.edge([[776,148],[792,148]],{s:3,n:3,flow:false});
    g += D.box({x:792,y:128,w:42,h:40,t:'W',m:true,s:3,n:3,badge:false}) + B(792,128,3);
    g += D.edge([[834,148],[850,148]],{s:3,n:3,flow:false});
    g += D.op({x:862,y:148,r:12,t:'σ',s:3,n:3,fs:15});
    g += D.edge([[874,148],[892,148]],{s:3,n:3,flow:false});
    g += D.op({x:906,y:148,r:13,t:'4′',s:3,n:3,fs:12.5});
    g += D.vec({x:887,y:172,len:4,cell:9,gap:1,dir:'h',vals:(i,q)=>[.3,.1,.85,.6][q],s:3,n:3,hot:[3],frame:false,badge:false});
    g += D.txt(906,200,'h′₄',{c:'tmb',s:3,n:3,hot:[3]});
    g += D.txt(872,226,'W e σ iguais',{c:'t2',s:3,n:3,hot:[3],size:10.5}) + D.txt(872,240,'em todos os nós',{c:'t2',s:3,n:3,hot:[3],size:10.5});
    /* camadas */
    const layer = (x0, s, H, Wl, Wd, Hd, act, rep, note)=>{
      let o = D.plate({x:x0,y:318,w:248,h:198,label:s===3?'CAMADA GCN 1':'CAMADA GCN 2',tw:108,rep,s,n:s,hot:[s]});
      o += D.box({x:x0+14,y:354,w:44,h:40,t:'Â',m:true,s,n:s,badge:false});
      o += D.op({x:x0+72,y:374,r:10,t:'×',s,n:s,fs:13});
      o += D.box({x:x0+86,y:354,w:50,h:40,t:H,m:true,s,n:s,badge:false,fs:17});
      o += D.op({x:x0+150,y:374,r:10,t:'×',s,n:s,fs:13});
      o += D.box({x:x0+164,y:354,w:70,h:40,t:Wl,m:true,s,n:s,fs:17,badge:false});
      o += D.txt(x0+36,410,'N × N',{c:'tm',s,n:s,size:10.5}) + D.txt(x0+111,410,Hd,{c:'tm',s,n:s,size:10.5}) + D.txt(x0+199,410,Wd,{c:'tm',s,n:s,size:10.5});
      o += D.brace({x1:x0+14,x2:x0+234,y:416,s,n:s,hot:[s],q:6});
      o += D.edge([[x0+124,430],[x0+124,446]],{s,n:s,flow:false});
      o += D.box({x:x0+82,y:446,w:84,h:28,t:act,s,n:s,badge:false,fs:12.5});
      o += D.txt(x0+124,500,note,{c:'tm',s,n:s,size:10});
      return o;
    };
    g += D.tensor({x:28,y:412,w:38,h:80,d:16,label:'X',dims:'2708 × 1433',s:0,n:0,hot:[0],fs:13});
    g += D.edge([[82,452],[104,452]],{s:3,n:3,flow:false});
    g += layer(104,3,'X','W⁽⁰⁾','F × 16','N × F','ReLU','16 unidades','dropout 0,5 · L2 5·10⁻⁴');
    g += D.edge([[270,460],[364,460]],{s:3,n:3});
    g += D.tensor({x:364,y:412,w:28,h:80,d:14,label:'H⁽¹⁾',dims:'2708 × 16',s:3,n:3,fs:13});
    g += D.edge([[406,452],[432,452]],{s:4,n:4,flow:false});
    g += layer(432,4,'H⁽¹⁾','W⁽¹⁾','16 × 7','N × 16','softmax','C = 7 classes','uma linha de probabilidades por nó');
    g += D.edge([[598,460],[690,460]],{s:4,n:4});
    g += D.tensor({x:690,y:412,w:22,h:80,d:12,label:'Z',dims:'2708 × 7',s:4,n:4,fs:13});
    /* Â alimenta as duas camadas (desenhada por cima das placas) */
    g += D.edge([[540,214],[540,290],[94,290],[94,374],[116,374]],{s:3,n:3,hot:[3],label:'Â é calculada uma vez e usada nas duas camadas',lx:318,ly:284});
    g += D.edge([[540,290],[422,290],[422,374],[444,374]],{s:4,n:4,hot:[4]});
    /* saída: o mesmo grafo classificado */
    g += D.edge([[724,452],[748,452]],{s:4,n:4,flow:false});
    g += D.plate({x:748,y:318,w:194,h:198,label:'NÓS CLASSIFICADOS',tw:138,s:4,n:4,hot:[4,5]});
    const Q = i=>[+(770+(P[i][0]-62)*.84).toFixed(1), +(356+(P[i][1]-76)*.84).toFixed(1)];
    E.forEach(([a,b])=>{ const [x1,y1]=Q(a),[x2,y2]=Q(b); g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b9c6d3" stroke-width="1.2" ${D.dat({s:4,n:4,hot:[]})}/>`; });
    Object.keys(P).forEach(i=>{ const [x,y]=Q(i), c = CLS[i];
      const op = c==='A'?18:c==='B'?46:78;
      g += `<g class="bx" ${D.dat({s:4,n:4,hot:[4,5]})}><circle cx="${x}" cy="${y}" r="11" style="fill:color-mix(in srgb,var(--bc) ${op}%,#fff);stroke:var(--bc)"/><text class="t1" x="${x}" y="${y+4.4}" text-anchor="middle" style="font-size:12px${op>60?';fill:#fff':''}">${c}</text></g>`; });
    LAB.forEach(i=>{ const [x,y]=Q(i); g += `<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="var(--bc)" stroke-width="2" stroke-dasharray="3 2.5" ${D.dat({s:5,n:5,hot:[5]})}/>`; });
    g += B(762,516,5) + D.txt(852,534,'◎ nó rotulado (20 por classe)',{c:'t2',s:5,n:5,hot:[5],size:10.5});
    /* perda e gradiente */
    g += D.edge([[762,516],[762,548],[120,548],[120,518]],{s:5,n:5,grad:true,flow:3,label:'ℒ só nos nós rotulados → ∂ℒ/∂W⁽¹⁾, ∂ℒ/∂W⁽⁰⁾',lx:470,ly:542});
    return g;
  },
  onStep:(k,svg)=>{
    const A = svg.querySelector('#gcnA'); if (A){ const rs = A.querySelectorAll('rect.gc'); for (let i=0;i<8;i++){ const r = rs[i*8+i]; if (!r) continue; r.style.transition = 'fill .5s, fill-opacity .5s'; if (k>=1){ r.style.fill = DL.hue(1); r.style.fillOpacity = '.95'; } else { r.style.fill = ''; r.style.fillOpacity = ''; } } }
    const Ah = svg.querySelector('#gcnAh'); if (Ah){ Ah.querySelectorAll('rect.gc').forEach((r,idx)=>{ const on = k===2 && Math.floor(idx/8)===3; r.style.stroke = on ? DL.hue(2) : ''; r.style.strokeWidth = on ? '1.6' : ''; }); }
  },
  steps:[
    {t:'Grafo e atributos', d:'$A$ e $X$', cap:'Os dados são um <b>grafo</b>: N nós, arestas na matriz de adjacência <b>A</b> e um vetor de atributos por nó, empilhados na matriz <b>X</b> (N × F). No Cora, cada nó é um artigo (N = 2708), cada aresta uma citação e X um saco de palavras com F = 1433 termos. A tarefa: classificar todos os nós conhecendo o rótulo de poucos.',
      sym:[['A\\in\\{0,1\\}^{N\\times N}','adjacência (simétrica)'],['X\\in\\mathbb{R}^{N\\times F}','atributos dos nós'],['\\mathcal{N}(i)','vizinhos do nó i']], ex:'\\mathcal{N}(4)=\\{2,5,6,7\\},\\quad d_4=4'},
    {t:'Autolaços e normalização', d:'$\\hat A=\\tilde D^{-1/2}\\tilde A\\tilde D^{-1/2}$', cap:'Somar a identidade, <b>Ã = A + I</b>, faz cada nó contar a própria informação (a diagonal de A acende). A normalização simétrica divide cada peso pela raiz dos graus das duas pontas. Sem ela, nós muito conectados teriam ativações enormes e as camadas empilhadas explodiriam ou sumiriam. É a aproximação de primeira ordem de um filtro espectral no grafo (Chebyshev com K = 1) mais o “truque de renormalização” do artigo.',
      sym:[['\\tilde A=A+I_N','grafo com autolaços'],['\\tilde D_{ii}=\\textstyle\\sum_j\\tilde A_{ij}','grau com autolaço'],['\\hat A','adjacência normalizada']], ex:'\\hat A_{46}=\\frac{1}{\\sqrt{\\tilde d_4\\,\\tilde d_6}}=\\frac{1}{\\sqrt{5\\cdot 3}}\\approx0{,}258'},
    {t:'Passagem de mensagens', d:'$\\sum_j \\hat A_{ij}h_j$', cap:'Multiplicar por Â é uma <b>passagem de mensagens</b> (message passing): cada nó recebe os vetores dos vizinhos e o próprio, pesados por Â<sub>ij</sub>, e os soma. No zoom, o nó 4 agrega os nós 2, 5, 6, 7 e a si mesmo; a linha 4 de Â guarda exatamente esses pesos. Todos os nós fazem isso ao mesmo tempo, numa multiplicação de matriz esparsa.',
      sym:[['\\textstyle\\sum_j\\hat A_{ij}h_j','média ponderada da vizinhança'],['h_j','vetor do nó j']], ex:'\\textstyle\\sum_j\\hat A_{4j}=0{,}2+3\\cdot0{,}224+0{,}258\\approx1{,}13'},
    {t:'Transformar e ativar', d:'$H^{(1)}=\\mathrm{ReLU}(\\hat AXW^{(0)})$', cap:'O vetor agregado passa por uma matriz de pesos <b>W</b> compartilhada por todos os nós, como um filtro de convolução compartilhado por todos os pixels, e por uma não linearidade. Em forma matricial, a camada inteira é <b>H<sup>(1)</sup> = ReLU(ÂXW<sup>(0)</sup>)</b>: no Cora, 1433 atributos viram 16 unidades ocultas.',
      sym:[['W^{(0)}\\in\\mathbb{R}^{F\\times 16}','pesos da camada 1'],['\\operatorname{ReLU}','ativação'],['H^{(1)}','novas representações dos nós']], ex:'1433\\cdot16+16\\cdot7=23\\,040\\ \\text{pesos}'},
    {t:'Segunda camada', d:'$Z=\\mathrm{softmax}(\\hat AH^{(1)}W^{(1)})$', cap:'A segunda camada repete a operação e termina numa softmax sobre as C classes. Com duas camadas, cada nó enxerga até <b>dois saltos</b> de distância. Camadas demais suavizam tudo: as representações convergem e as classes se misturam (aba “Suavização”).',
      sym:[['Z\\in\\mathbb{R}^{N\\times C}','probabilidades por nó'],['W^{(1)}\\in\\mathbb{R}^{16\\times C}','pesos da camada 2']]},
    {t:'Perda semissupervisionada', d:'só nos nós rotulados', cap:'A entropia cruzada é calculada <b>só nos nós rotulados</b> (◎): no Cora, 20 por classe, 140 de 2708 nós (5,2%). O gradiente atravessa Â e chega aos pesos compartilhados; assim a informação dos rótulos se espalha pela estrutura do grafo até os nós sem rótulo. Treino com Adam (η = 0,01), até 200 épocas e parada antecipada.',
      sym:[['\\mathcal{Y}_L','índices dos nós rotulados'],['Y_{lf}','rótulo one-hot']], ex:'140/2708\\approx5{,}2\\%\\ \\text{dos nós com rótulo}', ms:5200}
  ],
  fm:[
    {n:0, tex:'A_{ij}=1\\iff (i,j)\\in E,\\qquad X\\in\\mathbb{R}^{N\\times F}', lbl:'estrutura e atributos'},
    {n:1, tex:'\\tilde A=A+I_N,\\quad \\tilde D_{ii}=\\textstyle\\sum_j\\tilde A_{ij},\\quad \\hat A=\\tilde D^{-1/2}\\tilde A\\,\\tilde D^{-1/2}', lbl:'autolaços e normalização simétrica (renormalização)', hot:[1,2]},
    {n:2, tex:'h_i^{\\prime}=\\sigma\\Big(\\sum_{j\\in\\mathcal{N}(i)\\cup\\{i\\}}\\frac{1}{\\sqrt{\\tilde d_i\\,\\tilde d_j}}\\,W^{\\top}h_j\\Big)', lbl:'a mesma conta vista de um nó: mensagens dos vizinhos', hot:[2,3]},
    {n:3, tex:'H^{(l+1)}=\\sigma\\big(\\hat A\\,H^{(l)}\\,W^{(l)}\\big)', lbl:'regra de propagação camada a camada', hot:[3,4]},
    {n:4, tex:'Z=\\operatorname{softmax}\\big(\\hat A\\,\\operatorname{ReLU}(\\hat A X W^{(0)})\\,W^{(1)}\\big)', lbl:'o modelo completo de duas camadas'},
    {n:5, tex:'\\mathcal{L}=-\\sum_{l\\in\\mathcal{Y}_L}\\sum_{f=1}^{C}Y_{lf}\\ln Z_{lf}', lbl:'entropia cruzada só nos nós rotulados'}
  ],
  charts:[
    {name:'Cora · Citeseer · Pubmed', prov:'paper', note:'Acurácia de classificação de nós (%) na Tabela 2 de Kipf & Welling (2017), mesmas divisões de Yang et al. (2016): 20 rótulos por classe. ManiReg, SemiEmb e LP ficam abaixo (ver dados). A GCN supera todos com um modelo mais simples e mais rápido (4 s de treino no Cora contra 13 s do Planetoid).',
      fn: api => {
        const r = DL.C.bars({cats:['Citeseer','Cora','Pubmed'], series:[{name:'DeepWalk', vals:[43.2,67.2,65.3]},{name:'ICA', vals:[69.1,75.1,73.9]},{name:'Planetoid', vals:[64.7,75.7,77.2]},{name:'GCN', vals:[70.3,81.5,79.0]}],
          min:0, max:100, dec:1, labelAll:true, thick:16, xl:'acurácia (%)', catHead:'Conjunto'})(api);
        const T = [['ManiReg',60.1,59.5,70.7],['SemiEmb',59.6,59.0,71.1],['LP',45.3,68.0,63.0],['DeepWalk',43.2,67.2,65.3],['ICA',69.1,75.1,73.9],['Planetoid',64.7,75.7,77.2],['GCN',70.3,81.5,79.0]];
        api.table(['Método','Citeseer','Cora','Pubmed'], T.map(t=>[t[0], ...t.slice(1).map(v=>api.nf(v,1))]));
        return r;
      }},
    {name:'Suavização Âᵏ X', prov:'calc', note:'Grafo sintético com 3 comunidades (90 nós; arestas internas com p = 0,13 e externas com p = 0,04) e atributos 2D muito ruidosos. A animação aplica Â repetidas vezes, Âᵏ X, e mostra os nós (escala renormalizada a cada k). Poucos saltos limpam o ruído e separam as comunidades; muitos saltos fazem tudo convergir: a <b>suavização excessiva</b> (oversmoothing) que limita a profundidade das GCNs.',
      fn: api => {
        const {ctx, W, H} = api, rr = api.rng(7), C = 3, per = 30, N = C*per;
        const cls = Array.from({length:N},(_,i)=>Math.floor(i/per));
        const A = Array.from({length:N},()=>new Uint8Array(N));
        const link = (i,j)=>{ if (i!==j){ A[i][j] = A[j][i] = 1; } };
        for (let i=0;i<N;i++) for (let j=i+1;j<N;j++){ if (rr() < (cls[i]===cls[j] ? .13 : .04)) link(i,j); }
        for (let c=0;c<C;c++) for (let q=0;q<per;q++) link(c*per+q, c*per+(q+1)%per);
        const mu = [[1,0],[-.5,.87],[-.5,-.87]].map(v=>v.map(x=>x*.55));
        const X = Array.from({length:N},(_,i)=>[mu[cls[i]][0]+api.gauss(rr), mu[cls[i]][1]+api.gauss(rr)]);
        const d = A.map(row=>row.reduce((a,b)=>a+b,0)+1);
        const prop = Hm=>Hm.map((_,i)=>{ let x = Hm[i][0]/d[i], y = Hm[i][1]/d[i]; for (let j=0;j<N;j++) if (A[i][j]){ const w = 1/Math.sqrt(d[i]*d[j]); x += w*Hm[j][0]; y += w*Hm[j][1]; } return [x,y]; });
        const KS = [0,1,2,3,4,6,8,12,16,24,32], ST = []; let Hk = X, k = 0;
        KS.forEach(kk=>{ while (k<kk){ Hk = prop(Hk); k++; } ST.push(Hk); });
        const norm = S=>{ const mx = S.reduce((a,p)=>a+p[0],0)/N, my = S.reduce((a,p)=>a+p[1],0)/N; let v = 0; S.forEach(p=>v += (p[0]-mx)**2+(p[1]-my)**2); const s = Math.sqrt(v/N)||1; return S.map(p=>[(p[0]-mx)/s,(p[1]-my)/s]); };
        const NS = ST.map(norm);
        const metr = S=>{ const cen = Array.from({length:C},(_,c)=>{ const q = S.filter((_,i)=>cls[i]===c); return [q.reduce((a,p)=>a+p[0],0)/q.length, q.reduce((a,p)=>a+p[1],0)/q.length]; });
          let ok = 0, wv = 0; S.forEach((p,i)=>{ let b = 0, bd = 1e9; cen.forEach((c,ci)=>{ const dd = (p[0]-c[0])**2+(p[1]-c[1])**2; if (dd<bd){ bd = dd; b = ci; } }); ok += b===cls[i]; wv += (p[0]-cen[cls[i]][0])**2+(p[1]-cen[cls[i]][1])**2; });
          let bv = 0; cen.forEach(c=>bv += per*(c[0]**2+c[1]**2)); return {acc:ok/N, fis:bv/Math.max(wv,1e-12)}; };
        const M = NS.map(metr);
        api.legend([{name:'comunidade 1', col:DL.SER[0], type:'dt'},{name:'comunidade 2', col:DL.SER[1], type:'dt'},{name:'comunidade 3', col:DL.SER[2], type:'dt'},{name:'acerto do centróide mais próximo', col:DL.SER[3], type:'ln'}]);
        api.table(['k (saltos)','acerto do centróide','razão entre/dentro'], KS.map((kk,i)=>[String(kk), api.nf(M[i].acc*100,1)+'%', api.nf(M[i].fis,2)]));
        const S = Math.min(H-34, W*.5), sx = 6, sy = 26, RG = 2.7;
        const toPx = p=>[sx+(p[0]+RG)/(2*RG)*S, sy+(RG-p[1])/(2*RG)*S];
        const F = api.frame({l:sx+S+40, r:10, t:30, b:34, xmin:0, xmax:32, ymin:.3, ymax:1, xt:[0,8,16,24,32], yt:[.4,.6,.8,1], yf:v=>api.nf(v*100,0)+'%', xl:'k (saltos de propagação)'});
        const SEG = 1500, T0 = api.now(); let hov = null, cur = null;
        function state(){
          if (api.STILL) return {i:2, f:0};
          const u = (api.now()-T0)/SEG, L = KS.length+2, c = u % L, i = Math.min(KS.length-1, Math.floor(c));
          return {i, f: i<KS.length-1 ? api.easeIO((c-i-.35)/.65) : 0};
        }
        function draw(){
          const st = state(), a = NS[st.i], b = NS[Math.min(KS.length-1, st.i+1)];
          cur = a.map((p,i)=>[api.lerp(p[0], b[i][0], st.f), api.lerp(p[1], b[i][1], st.f)]);
          const kk = api.lerp(KS[st.i], KS[Math.min(KS.length-1, st.i+1)], st.f);
          api.clear();
          ctx.strokeStyle = DL.TOK.axis; ctx.lineWidth = 1; ctx.strokeRect(sx+.5, sy+.5, S-1, S-1);
          ctx.globalAlpha = .18; ctx.strokeStyle = DL.TOK.t3;
          for (let i=0;i<N;i++) for (let j=i+1;j<N;j++) if (A[i][j] && cls[i]!==cls[j]){ const p = toPx(cur[i]), q = toPx(cur[j]); ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke(); }
          ctx.globalAlpha = 1;
          cur.forEach((p,i)=>{ const [x,y] = toPx(p); if (x<sx||x>sx+S||y<sy||y>sy+S) return; api.dot(x, y, 2.7, DL.SER[cls[i]]); });
          api.text('Âᵏ X com k = '+(Number.isInteger(kk)?kk:api.nf(kk,1)), sx, 15, {size:11.5, col:DL.TOK.t1, weight:700});
          F.draw();
          api.line(F, KS.map((x,i)=>[x, M[i].acc]), {col:DL.SER[3]});
          KS.forEach((x,i)=>api.dot(F.X(x), F.Y(M[i].acc), 2.4, DL.SER[3]));
          const ai = st.f>.5 ? Math.min(KS.length-1, st.i+1) : st.i;
          api.dot(F.X(KS[ai]), F.Y(M[ai].acc), 5, DL.SER[3]);
          api.text('acerto '+api.nf(M[ai].acc*100,0)+'%', F.x1, 15, {size:11, col:DL.TOK.t1, weight:700, align:'right'});
          if (hov){ ctx.strokeStyle = DL.TOK.t1; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hov[0], hov[1], 6, 0, 7); ctx.stroke(); }
          return !api.STILL;
        }
        api.loop(draw);
        api.hover((x,y)=>{
          if (x==null){ hov = null; api.untip(); return; }
          if (x<sx+S && cur){ let b = -1, bd = 120; cur.forEach((p,i)=>{ const q = toPx(p), dd = (q[0]-x)**2+(q[1]-y)**2; if (dd<bd){ bd = dd; b = i; } });
            if (b>=0){ hov = toPx(cur[b]); api.tip(`<b>nó ${b+1}</b> · comunidade ${cls[b]+1}<br>grau ${d[b]-1} (com autolaço: ${d[b]})`, x, y); } else { hov = null; api.untip(); } return; }
          hov = null; let bi = 0, bd = 1e9; KS.forEach((kk,i)=>{ const dd = Math.abs(F.X(kk)-x); if (dd<bd){ bd = dd; bi = i; } });
          api.tip(`<b>k = ${KS[bi]}</b><br>acerto do centróide: ${api.nf(M[bi].acc*100,1)}%<br>razão entre/dentro: ${api.nf(M[bi].fis,2)}`, x, y);
        });
        return {};
      }}
  ],
  cards:{
    oque:'Rede neural que opera diretamente em grafos: cada camada mistura o vetor de cada nó com os dos vizinhos, com pesos fixados pela estrutura (Â), e aplica uma transformação linear compartilhada seguida de não linearidade.',
    intuicao:'“Diga-me com quem andas”: um artigo que cita e é citado por artigos de aprendizado de máquina provavelmente é de aprendizado de máquina. A GCN propaga atributos e rótulos pelas arestas, como uma convolução cuja vizinhança é definida pelo grafo, e não pela grade de pixels.',
    quando:'Classificação de nós com poucos rótulos (redes de citação, redes sociais, fraude em transações), previsão de arestas e como camada de base em química e recomendação. É o ponto de partida antes de modelos mais caros.',
    limite:'Pesos de vizinhança fixos pelo grau (todo vizinho conta igual, motivação do GAT); forma original transdutiva (o grafo inteiro no treino); suavização excessiva com muitas camadas; nós de grau muito alto exigem amostragem em grafos enormes.',
    custo:'Uma camada custa O(|E|·F·C) com Â esparsa. Os parâmetros não dependem do número de nós: cerca de 23 mil no Cora (1433×16 + 16×7). Segundo o artigo, 4 s de treino no Cora.'
  },
  refs:[
    {k:'paper', t:'Kipf, T. N.; Welling, M. (2017). Semi-supervised classification with graph convolutional networks. ICLR. arXiv:1609.02907.', u:'https://arxiv.org/abs/1609.02907'},
    {k:'paper', t:'Defferrard, M.; Bresson, X.; Vandergheynst, P. (2016). Convolutional neural networks on graphs with fast localized spectral filtering. NeurIPS 29. arXiv:1606.09375.', u:'https://arxiv.org/abs/1606.09375'},
    {k:'paper', t:'Gilmer, J.; Schoenholz, S. S.; Riley, P. F.; Vinyals, O.; Dahl, G. E. (2017). Neural message passing for quantum chemistry. ICML. arXiv:1704.01212.', u:'https://arxiv.org/abs/1704.01212'},
    {k:'paper', t:'Li, Q.; Han, Z.; Wu, X.-M. (2018). Deeper insights into graph convolutional networks for semi-supervised learning. AAAI. arXiv:1801.07606.', u:'https://arxiv.org/abs/1801.07606'},
    {k:'paper', t:'Hamilton, W. L.; Ying, R.; Leskovec, J. (2017). Inductive representation learning on large graphs (GraphSAGE). NeurIPS 30. arXiv:1706.02216.', u:'https://arxiv.org/abs/1706.02216'},
    {k:'read', t:'Sanchez-Lengeling, B.; Reif, E.; Pearce, A.; Wiltschko, A. B. (2021). A gentle introduction to graph neural networks. Distill.', u:'https://distill.pub/2021/gnn-intro/'},
    {k:'soft', t:'Kipf, T. N. — implementação original em TensorFlow (tkipf/gcn).', u:'https://github.com/tkipf/gcn'},
    {k:'soft', t:'Fey, M.; Lenssen, J. E. (2019). PyTorch Geometric — GCNConv e dezenas de camadas para grafos.', u:'https://pytorch-geometric.readthedocs.io/'}
  ],
  books:[['hamilton','Parte II — Graph Neural Networks'],['prince','Cap. 13 — Graph neural networks'],['bishop','Cap. 13 — Graph Neural Networks']]
});
})();
