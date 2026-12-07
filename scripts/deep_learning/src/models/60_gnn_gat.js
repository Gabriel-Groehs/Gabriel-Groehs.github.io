/* GAT — Veličković, Cucurull, Casanova, Romero, Liò & Bengio (arXiv 2017; ICLR 2018).
   Coeficientes de atenção do diagrama e da aba “Coeficientes” calculados exatamente com os vetores abaixo. */
(function(){
const Wh = [[.6,-.2,.9,.1],[.8,.1,.7,-.3],[-.5,.9,.2,.4],[.3,.2,1.1,0],[-.7,-.4,.1,.9],[.1,.6,-.3,.5]];   /* W·h_j, j = 1..6 (F′ = 4) */
const AV = [[.5,.1,.4,-.2,.9,-.3,1,-.6],[.2,.3,-.1,.4,-.8,1.1,-.2,.7],[.1,-.2,.3,.2,.3,.2,-.4,1.2]];   /* a⁽ᵏ⁾ ∈ ℝ^{2F′}, 3 cabeças */
const lrelu = x=>x>0?x:.2*x;
const E_ = AV.map(a=>Wh.map(w=>a.slice(0,4).reduce((s,v,i)=>s+v*Wh[0][i],0)+a.slice(4).reduce((s,v,i)=>s+v*w[i],0)));
const ALPHA = E_.map(e=>{ const l = e.map(lrelu), m = Math.max(...l), x = l.map(v=>Math.exp(v-m)), s = x.reduce((a,b)=>a+b,0); return x.map(v=>v/s); });
/* geometria da vizinhança: nó 1 no centro, vizinhos 2..6, nós 7 e 8 fora de 𝒩(1) */
const C0 = [186,206], RN = 122;
const ANG = {2:200,3:252,4:322,5:28,6:118};
const P = {1:C0}; Object.keys(ANG).forEach(j=>{ const a = ANG[j]*Math.PI/180; P[j] = [+(C0[0]+RN*Math.cos(a)).toFixed(1), +(C0[1]+RN*Math.sin(a)).toFixed(1)]; });
P[7] = [300,60]; P[8] = [44,286];
const EDG = [[1,2],[1,3],[1,4],[1,5],[1,6],[3,7],[4,7],[2,8],[6,8]];
const nf = (v,d)=>DL.util.nf(v,d);
const widthOf = a=>1.4+13*a;

DL.model({
  id:'gat', name:'GAT', full:'Graph Attention Network', year:2017,
  authors:'Petar Veličković, Guillem Cucurull, Arantxa Casanova, Adriana Romero, Pietro Liò & Yoshua Bengio', venue:'ICLR 2018',
  fam:'gnn', tipo:'sup', apps:['graph'], parent:'gcn',
  summary:'Troca os pesos fixos da GCN por atenção: cada nó aprende quanto ouvir cada vizinho. Um escore por aresta, uma softmax restrita à vizinhança e várias cabeças em paralelo, sem precisar conhecer o grafo inteiro de antemão.',
  diaTitle:'vizinhança, mecanismo de atenção e múltiplas cabeças',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const R = j=>j===1?22:14;
    const sh = (a,b,ra,rb)=>{ const [x1,y1]=P[a],[x2,y2]=P[b], L=Math.hypot(x2-x1,y2-y1), ux=(x2-x1)/L, uy=(y2-y1)/L; return [[+(x1+ux*ra).toFixed(1),+(y1+uy*ra).toFixed(1)],[+(x2-ux*rb).toFixed(1),+(y2-uy*rb).toFixed(1)]]; };
    let g = '';
    /* ---------- coluna A: vizinhança ---------- */
    g += D.plate({x:18,y:30,w:336,h:372,label:'VIZINHANÇA 𝒩(1)',tw:130,s:0,n:0,hot:[0,2,3]});
    g += EDG.map(([a,b])=>D.edge(sh(a,b,R(a),R(b)),{s:0,n:0,hot:[0],noarrow:true,flow:false})).join('');
    g += `<g id="gatAtt">${[2,3,4,5,6].map(j=>D.edge(sh(j,1,R(j),R(1)+2),{s:2,n:3,hot:[3,4],flow:2})).join('')}</g>`;
    const [cx,cy] = C0;
    g += `<g id="gatSelf">${D.curve(`M${cx-12} ${cy-19} C${cx-34} ${cy-64} ${cx+34} ${cy-64} ${cx+12} ${cy-19}`,{s:2,n:3,hot:[3,4],w:1.6})}</g>`;
    [7,8].forEach(j=>{ g += D.op({x:P[j][0],y:P[j][1],r:13,t:String(j),s:0,n:0,hot:[0],fs:12,c:'ghost'}); });
    [2,3,4,5,6].forEach(j=>{ g += D.op({x:P[j][0],y:P[j][1],r:14,t:String(j),s:0,n:0,hot:[0],fs:12.5});
      const a = ANG[j]*Math.PI/180, vx = P[j][0]+Math.cos(a)*32-15, vy = P[j][1]+Math.sin(a)*30-3.5;
      g += D.vec({x:+vx.toFixed(1),y:+vy.toFixed(1),len:4,cell:7,gap:1,dir:'h',vals:(i,q)=>.15+.8*Math.abs(Wh[j-1][q]),s:0,n:0,hot:[0],frame:false,badge:false}); });
    g += D.op({x:cx,y:cy,r:22,t:'1',s:0,n:0,hot:[0,3],fs:15});
    g += D.op({x:cx,y:cy,r:22,t:'1′',s:3,n:3,hot:[3,4],fs:14});
    g += D.txt(cx,cy+44,'nó i = 1',{c:'tmb',s:0,n:0,hot:[0]});
    g += D.txt(186,392,'nós 7 e 8 estão fora de 𝒩(1): fora da softmax',{c:'t2',s:2,n:2,hot:[2],size:10.5});
    /* rótulos α nas arestas (cabeça 1) */
    g += `<g id="gatAl">${[1,2,3,4,5,6].map(j=>{ const [x,y] = j===1 ? [cx,cy-64] : [(P[j][0]*.55+cx*.45), (P[j][1]*.55+cy*.45)];
      const ox = j===1?0:(j===3?-22:j===6?-16:j===2?-4:12), oy = j===1?0:(j===2?-12:j===5?14:j===4?-10:0);
      return D.txt(+(x+ox).toFixed(1), +(y+oy).toFixed(1), nf(ALPHA[0][j-1],2), {c:'tmb',s:2,n:2,hot:[2],size:11}); }).join('')}</g>`;
    g += B(cx-28,cy-24,0);
    /* barras α (cabeça 1) */
    g += D.plate({x:18,y:422,w:336,h:118,label:'α₁ⱼ · CABEÇA 1',tw:110,s:2,n:2,hot:[2]});
    g += D.bars({x:60,y:446,w:250,h:62,vals:ALPHA[0],max:.4,gap:12,s:2,n:2,labels:['j=1','2','3','4','5','6'],lsize:10,vlabels:ALPHA[0].map(v=>nf(v,2))});
    g += D.txt(334,532,'Σⱼ αᵢⱼ = 1',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5});
    /* ---------- coluna B: mecanismo de atenção ---------- */
    g += D.plate({x:372,y:30,w:270,h:510,label:'MECANISMO a(Whᵢ, Whⱼ)',tw:164,s:0,n:1,hot:[1,2]});
    g += D.box({x:392,y:58,w:66,h:36,t:D.sb('h','i'),m:true,fs:17,s:0,n:0,badge:false});
    g += D.box({x:556,y:58,w:66,h:36,t:D.sb('h','j'),m:true,fs:17,s:0,n:0,badge:false});
    g += D.edge([[425,94],[425,118]],{s:0,n:0}) + D.edge([[589,94],[589,118]],{s:0,n:0});
    g += D.box({x:392,y:118,w:66,h:36,t:'W',m:true,fs:17,s:0,n:0,badge:false}) + D.box({x:556,y:118,w:66,h:36,t:'W',m:true,fs:17,s:0,n:0,badge:false});
    g += B(392,118,0);
    g += D.txt(507,132,'mesma W',{c:'t2',s:0,n:0,hot:[0],size:10.5}) + D.txt(507,147,'∈ '+D.sb('ℝ','','F′×F'),{c:'tm',s:0,n:0,hot:[0],size:10.5});
    g += D.edge([[425,154],[425,184],[492,184]],{s:1,n:1}) + D.edge([[589,154],[589,184],[521,184]],{s:1,n:1});
    g += D.op({x:507,y:184,r:13,t:'‖',s:1,n:1,fs:15});
    g += D.edge([[507,197],[507,214]],{s:1,n:1,flow:false});
    g += D.grid({x:447,y:218,rows:1,cols:8,cell:14,gap:1,s:1,n:1,hot:[1],vals:(i,q)=>.15+.8*Math.abs(q<4?Wh[0][q]:Wh[1][q-4]),frame:true,badge:false});
    g += D.txt(440,229,'[Whᵢ‖Whⱼ]',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10});
    g += D.grid({x:447,y:246,rows:1,cols:8,cell:14,gap:1,s:1,n:1,hot:[1],vals:(i,q)=>.15+.75*Math.abs(AV[0][q]),frame:true,badge:false});
    g += D.txt(440,257,'aᵀ',{c:'tx',a:'end',s:1,n:1,hot:[1],size:14});
    g += D.txt(574,240,'·',{c:'t1',a:'start',s:1,n:1,size:20});
    g += D.edge([[507,262],[507,286]],{s:1,n:1});
    g += D.box({x:452,y:286,w:110,h:52,t:'LeakyReLU',sub:'inclinação 0,2',s:1,n:1,fs:13,badge:false});
    g += B(452,286,1);
    g += D.curve('M584 330 L604 326 L630 296',{s:1,n:1,hot:[1],w:2});
    g += D.txt(606,350,'eᵢⱼ',{c:'tx',s:1,n:1,hot:[1],size:14});
    g += D.edge([[507,338],[507,368]],{s:2,n:2});
    g += D.box({x:440,y:368,w:134,h:52,t:'softmaxⱼ',sub:'só j ∈ 𝒩(i), com i',s:2,n:2,fs:14,badge:false});
    g += B(440,368,2);
    g += D.edge([[507,420],[507,452]],{s:2,n:2});
    g += D.box({x:468,y:452,w:78,h:38,t:'α'+'<tspan dy="3.6" font-size="74%">ij</tspan>',m:true,fs:18,s:2,n:2,badge:false});
    g += D.edge([[468,471],[386,471],[386,300],[354,300]],{s:2,n:2}) + `<g transform="rotate(-90 398 392)">${D.txt(398,392,'α → espessura das arestas',{c:'tm',s:2,n:2,hot:[2],size:10})}</g>`;
    g += D.txt(507,516,'pesos que somam 1 na vizinhança',{c:'t2',s:2,n:2,hot:[2],size:10.5});
    /* ---------- coluna C: cabeças e saída ---------- */
    g += D.plate({x:660,y:30,w:282,h:300,label:'MULTI-CABEÇA · K = 8',tw:150,s:4,n:4,hot:[4]});
    ALPHA.forEach((al,k)=>{ const y = 64+k*62;
      g += `<g id="gatH${k}" style="transition:opacity .35s">` + D.txt(676,y+26,`k = ${k+1}`,{c:'tmb',a:'start',s:4,n:4,hot:[4]})
        + D.bars({x:718,y,w:60,h:36,vals:al,max:.45,gap:2,s:4,n:4})
        + D.edge([[784,y+22],[806,y+22]],{s:4,n:4,flow:false})
        + D.op({x:818,y:y+22,r:11,t:'Σ',s:4,n:4,fs:13})
        + D.edge([[829,y+22],[846,y+22]],{s:4,n:4,flow:false})
        + D.grid({x:848,y:y+17,rows:1,cols:8,cell:9,gap:1,s:4,n:4,hot:[4],vals:(i,q)=>.2+.7*Math.abs(Math.sin((k+1)*(q+1)*1.3)),frame:true,badge:false}) + '</g>'; });
    g += D.txt(760,254,'⋮  mais 5 cabeças (8 no total)',{c:'t2',s:4,n:4,hot:[4],size:10.5});
    g += D.brace({y1:76,y2:250,x:934,s:4,n:4,hot:[4],q:5});
    g += D.box({x:676,y:272,w:250,h:44,t:'‖ concatena 8 × 8 = 64 → ELU',sub:'h′ᵢ = ‖ₖ σ( Σⱼ αᵢⱼ⁽ᵏ⁾ W⁽ᵏ⁾ hⱼ )',s:4,n:4,fs:12.5,badge:false});
    g += B(660,30,4);
    g += D.edge([[800,316],[800,358]],{s:5,n:5});
    g += D.plate({x:660,y:346,w:282,h:194,label:'CAMADA DE SAÍDA',tw:116,s:5,n:5,hot:[5]});
    g += D.box({x:676,y:376,w:150,h:46,t:'GAT de saída',sub:'Cora: 1 cabeça · C = 7',s:5,n:5,fs:13,badge:false});
    g += D.box({x:676,y:434,w:150,h:46,t:'média das K cabeças',sub:'Pubmed: K = 8 na saída',s:5,n:5,fs:12.5,c:'ghost',badge:false});
    g += D.edge([[826,400],[846,400]],{s:5,n:5});
    g += D.box({x:846,y:382,w:80,h:36,t:'softmax',s:5,n:5,fs:12.5,badge:false});
    g += D.bars({x:850,y:440,w:72,h:52,vals:[.05,.08,.62,.07,.06,.08,.04],max:.7,gap:2,s:5,n:5});
    g += D.edge([[886,418],[886,436]],{s:5,n:5,flow:false});
    g += D.txt(886,508,'ŷᵢ: 7 classes',{c:'tm',s:5,n:5,hot:[5],size:10.5});
    g += D.txt(800,528,'dropout 0,6 também nos α',{c:'t2',s:5,n:5,hot:[5],size:10.5});
    g += B(660,346,5);
    return g;
  },
  onStep:(k,svg)=>{
    svg.__gatH = undefined; setHead(svg, k>=2 ? 0 : -1);
    [0,1,2].forEach(h=>{ const e = svg.querySelector('#gatH'+h); if (e) e.style.opacity = ''; });
  },
  tick:(t,k,svg)=>{
    if (k!==4) return;
    const h = Math.floor(t/1700)%3;
    if (svg.__gatH === h) return; svg.__gatH = h;
    setHead(svg, h);
    [0,1,2].forEach(q=>{ const e = svg.querySelector('#gatH'+q); if (e) e.style.opacity = q===h ? '1' : '.32'; });
  },
  steps:[
    {t:'Projeção linear', d:'$W h_j$', cap:'Cada nó tem um vetor de atributos <b>h<sub>j</sub></b>. Uma matriz <b>W</b>, compartilhada por todos os nós, projeta esses vetores num espaço de F′ dimensões. A vizinhança de i inclui o próprio i; os nós 7 e 8 estão no grafo, mas não são vizinhos de 1.',
      sym:[['h_j\\in\\mathbb{R}^{F}','atributos do nó j'],['W\\in\\mathbb{R}^{F^{\\prime}\\times F}','projeção compartilhada'],['\\mathcal{N}(i)','vizinhos de i (com i)']]},
    {t:'Escore de atenção', d:'$e_{ij}=\\mathrm{LeakyReLU}(a^\\top[Wh_i\\|Wh_j])$', cap:'Para cada aresta, o mecanismo concatena os dois vetores projetados e faz o produto escalar com um vetor aprendido <b>a</b> (uma rede de uma camada), seguido de LeakyReLU com inclinação 0,2. O resultado <b>e<sub>ij</sub></b> diz quão importante o vizinho j é para i, antes de normalizar.',
      sym:[['a\\in\\mathbb{R}^{2F^{\\prime}}','vetor de atenção aprendido'],['\\|','concatenação'],['\\mathrm{LeakyReLU}','inclinação 0,2 para x < 0']], ex:'e_{12}=a^\\top[Wh_1\\|Wh_2]\\approx2{,}19'},
    {t:'Softmax na vizinhança', d:'$\\alpha_{ij}=\\mathrm{softmax}_j(e_{ij})$', cap:'Os escores viram pesos por uma <b>softmax restrita à vizinhança</b> (atenção mascarada): só entram os j ligados a i. Assim o modelo usa a estrutura do grafo sem precisar de matrizes de grau nem do espectro do grafo inteiro. Os números nas arestas são os α da cabeça 1, calculados exatamente.',
      sym:[['\\alpha_{ij}','peso aprendido da aresta j → i'],['\\textstyle\\sum_{j}\\alpha_{ij}=1','normalização por nó']], ex:'\\alpha_{12}=\\frac{e^{2{,}19}}{\\sum_{k\\in\\mathcal{N}(1)}e^{\\mathrm{LReLU}(e_{1k})}}\\approx0{,}34'},
    {t:'Agregação ponderada', d:'$h_i^{\\prime}=\\sigma(\\sum_j\\alpha_{ij}Wh_j)$', cap:'O novo vetor do nó é a soma dos vizinhos projetados, cada um pesado pelo seu α, seguida de não linearidade. A espessura das arestas mostra quanto cada mensagem pesa: diferentemente da GCN, vizinhos com o mesmo grau podem valer coisas muito diferentes.',
      sym:[['h_i^{\\prime}','nova representação de i'],['\\sigma','ELU nas camadas ocultas']]},
    {t:'Múltiplas cabeças', d:'$K=8$, concatenação', cap:'K cabeças independentes, cada uma com seus próprios W<sup>(k)</sup> e a<sup>(k)</sup>, olham para a vizinhança de formas diferentes (a espessura das arestas alterna entre as cabeças 1, 2 e 3). Nas camadas ocultas, as saídas são <b>concatenadas</b>: no Cora, 8 cabeças × 8 atributos = 64. Isso estabiliza o aprendizado, como na atenção multi-cabeça do Transformer.',
      sym:[['K','número de cabeças'],['\\big\\Vert_{k=1}^{K}','concatenação das cabeças']], ex:'8\\times8=64\\ \\text{atributos ocultos}', ms:5400},
    {t:'Camada de saída', d:'média + softmax', cap:'Na última camada a concatenação não faz sentido: o Cora usa uma única cabeça com C = 7 saídas e softmax; no Pubmed, 8 cabeças de saída são <b>promediadas</b>. Treino com perda de entropia cruzada nos nós rotulados, regularização L2 e dropout p = 0,6 tanto nas entradas quanto nos próprios coeficientes α.',
      sym:[['\\tfrac{1}{K}\\textstyle\\sum_k','média das cabeças na saída'],['p=0{,}6','dropout nas entradas e nos α']], ms:5200}
  ],
  fm:[
    {n:0, tex:'z_j=W h_j,\\qquad W\\in\\mathbb{R}^{F^{\\prime}\\times F}', lbl:'projeção linear compartilhada'},
    {n:1, tex:'e_{ij}=\\operatorname{LeakyReLU}\\!\\big(a^{\\top}[\\,W h_i\\,\\Vert\\,W h_j\\,]\\big)', lbl:'escore de atenção de cada aresta', hot:[1,2]},
    {n:2, tex:'\\alpha_{ij}=\\operatorname{softmax}_j(e_{ij})=\\frac{\\exp(e_{ij})}{\\sum_{k\\in\\mathcal{N}_i}\\exp(e_{ik})}', lbl:'normalização só na vizinhança (atenção mascarada)'},
    {n:3, tex:'h_i^{\\prime}=\\sigma\\Big(\\sum_{j\\in\\mathcal{N}_i}\\alpha_{ij}\\,W h_j\\Big)', lbl:'agregação ponderada pelos coeficientes'},
    {n:4, tex:'h_i^{\\prime}=\\big\\Vert_{k=1}^{K}\\,\\sigma\\Big(\\sum_{j\\in\\mathcal{N}_i}\\alpha_{ij}^{k}\\,W^{k}h_j\\Big)', lbl:'K cabeças concatenadas nas camadas ocultas'},
    {n:5, tex:'h_i^{\\prime}=\\sigma\\Big(\\frac{1}{K}\\sum_{k=1}^{K}\\sum_{j\\in\\mathcal{N}_i}\\alpha_{ij}^{k}\\,W^{k}h_j\\Big)', lbl:'média das cabeças na camada de saída'}
  ],
  charts:[
    {name:'Cora · Citeseer · Pubmed', prov:'paper', note:'Acurácia (%) na Tabela 2 de Veličković et al. (2018), mesmas divisões da GCN (20 rótulos por classe). O GAT ganha 1,5 ponto no Cora e 2,2 no Citeseer e empata no Pubmed. MLP: só atributos, sem grafo; Chebyshev: filtros espectrais (Defferrard et al., 2016). Médias de 100 execuções; desvios em “ver dados”.',
      fn: api => {
        const r = DL.C.bars({cats:['Cora','Citeseer','Pubmed'], series:[{name:'MLP', vals:[55.1,46.5,71.4]},{name:'Chebyshev', vals:[81.2,69.8,74.4]},{name:'GCN', vals:[81.5,70.3,79.0]},{name:'GAT', vals:[83.0,72.5,79.0]}],
          min:0, max:100, dec:1, labelAll:true, thick:16, xl:'acurácia (%)', catHead:'Conjunto'})(api);
        api.table(['Método','Cora','Citeseer','Pubmed'], [['MLP','55,1','46,5','71,4'],['ManiReg','59,5','60,1','70,7'],['SemiEmb','59,0','59,6','71,7'],['LP','68,0','45,3','63,0'],['DeepWalk','67,2','43,2','65,3'],['ICA','75,1','69,1','73,9'],['Planetoid','75,7','64,7','77,2'],['Chebyshev','81,2','69,8','74,4'],['GCN','81,5','70,3','79,0'],['MoNet','81,7 ± 0,5','—','78,8 ± 0,3'],['GCN-64*','81,4 ± 0,5','70,9 ± 0,5','79,0 ± 0,3'],['GAT','83,0 ± 0,7','72,5 ± 0,7','79,0 ± 0,3']]);
        return r;
      }},
    {name:'Coeficientes α', prov:'calc', note:'Coeficientes α<sub>1j</sub> do nó 1 para a vizinhança (com ele mesmo), calculados exatamente pelas equações com vetores Wh e a<sup>(k)</sup> fixos de exemplo (F′ = 4). Cada cabeça distribui a atenção de um jeito; a linha tracejada é o peso uniforme 1/6, o que uma média simples daria. As barras da cabeça 1 são as do diagrama.',
      fn: api => DL.C.bars({cats:['j = 1 (próprio)','j = 2','j = 3','j = 4','j = 5','j = 6'], series:ALPHA.map((a,k)=>({name:'cabeça '+(k+1), vals:a})), horiz:false, min:0, max:.45, dec:3, thick:14, ref:{v:1/6, label:''}, yl:'α₁ⱼ', catHead:'Vizinho', fmt:v=>api.nf(v,3), tipx:(i,j)=>'escore e = '+api.nf(E_[j][i],2)+' · LeakyReLU = '+api.nf(lrelu(E_[j][i]),2)})(api)},
    {name:'PPI (indutivo)', prov:'paper', note:'F1 micro no conjunto PPI (interações proteína–proteína; grafos de teste nunca vistos no treino), Tabela 3 do artigo. <b>Const-GAT</b> é a mesma arquitetura com atenção constante (todo vizinho pesa igual): a diferença 0,934 → 0,973 isola o ganho de aprender os pesos. GraphSAGE* é o melhor resultado que os autores obtiveram com o GraphSAGE.',
      fn: api => DL.C.bars({cats:['Aleatório','MLP','GraphSAGE-GCN','GraphSAGE-mean','GraphSAGE-LSTM','GraphSAGE-pool','GraphSAGE*','Const-GAT','GAT'], series:[{name:'F1 micro', vals:[.396,.422,.5,.598,.612,.6,.768,.934,.973]}], min:0, max:1, dec:3, hl:[7,8], xl:'F1 micro (maior é melhor)', catHead:'Método', axf:v=>api.nf(v,1)})(api)}
  ],
  cards:{
    oque:'Camada de rede neural em grafos em que cada nó agrega os vizinhos com pesos <b>aprendidos por atenção</b>: um escore por aresta, normalizado por softmax só na vizinhança, com várias cabeças em paralelo.',
    intuicao:'Numa reunião, você não dá o mesmo peso a todas as vozes: presta mais atenção a quem entende do assunto. A GCN pesa os vizinhos só pelo número de conexões; o GAT deixa os próprios atributos decidirem quem merece ser ouvido.',
    quando:'Grafos com vizinhos de relevância desigual, tarefas indutivas (grafos novos no teste, como o PPI) e quando se quer inspecionar os pesos das arestas. É uma das camadas padrão nas bibliotecas de grafos.',
    limite:'A atenção original é “estática”: a ordem dos vizinhos por escore é a mesma para qualquer nó consultante, limitação corrigida no GATv2 (Brody et al., 2022). Custa mais memória que a GCN (um escore por aresta e por cabeça) e também sofre de suavização excessiva com muitas camadas.',
    custo:'Por cabeça, O(|V|·F·F′ + |E|·F′): paralelizável em todas as arestas. No Cora: 8 cabeças × 8 atributos na camada oculta e uma cabeça de saída; dropout 0,6 e L2 de 0,0005.'
  },
  refs:[
    {k:'paper', t:'Veličković, P.; Cucurull, G.; Casanova, A.; Romero, A.; Liò, P.; Bengio, Y. (2018). Graph attention networks. ICLR. arXiv:1710.10903.', u:'https://arxiv.org/abs/1710.10903'},
    {k:'paper', t:'Kipf, T. N.; Welling, M. (2017). Semi-supervised classification with graph convolutional networks. ICLR. arXiv:1609.02907.', u:'https://arxiv.org/abs/1609.02907'},
    {k:'paper', t:'Brody, S.; Alon, U.; Yahav, E. (2022). How attentive are graph attention networks? ICLR. arXiv:2105.14491.', u:'https://arxiv.org/abs/2105.14491'},
    {k:'paper', t:'Hamilton, W. L.; Ying, R.; Leskovec, J. (2017). Inductive representation learning on large graphs. NeurIPS 30. arXiv:1706.02216.', u:'https://arxiv.org/abs/1706.02216'},
    {k:'read', t:'Sanchez-Lengeling, B.; Reif, E.; Pearce, A.; Wiltschko, A. B. (2021). A gentle introduction to graph neural networks. Distill.', u:'https://distill.pub/2021/gnn-intro/'},
    {k:'soft', t:'Veličković, P. — implementação original (PetarV-/GAT).', u:'https://github.com/PetarV-/GAT'},
    {k:'soft', t:'PyTorch Geometric — GATConv e GATv2Conv.', u:'https://pytorch-geometric.readthedocs.io/'}
  ],
  books:[['hamilton','Parte II — Graph Neural Networks'],['prince','Cap. 13 — Graph neural networks'],['bishop','Cap. 13 — Graph Neural Networks']]
});

/* espessura das arestas = α da cabeça h (h = −1: espessura base) */
function setHead(svg, h){
  const eds = svg.querySelectorAll('#gatAtt .ed path.ln');
  [2,3,4,5,6].forEach((j,q)=>{ const p = eds[q]; if (!p) return; p.style.transition = 'stroke-width .45s'; p.style.strokeWidth = h<0 ? '' : widthOf(ALPHA[h][j-1]).toFixed(2)+'px'; });
  const s = svg.querySelector('#gatSelf path'); if (s){ s.style.transition = 'stroke-width .45s'; s.style.strokeWidth = h<0 ? '' : widthOf(ALPHA[h][0]).toFixed(2)+'px'; }
  const al = svg.querySelectorAll('#gatAl text'); al.forEach((t,q)=>{ t.textContent = nf(ALPHA[Math.max(0,h)][q],2); });
  if (h<0) svg.__gatH = undefined;
}
})();
