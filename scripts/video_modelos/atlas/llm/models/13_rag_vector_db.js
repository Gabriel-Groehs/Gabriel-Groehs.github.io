/* Vector DB e HNSW — Malkov & Yashunin (arXiv 2016; IEEE TPAMI 2020).
   Conteúdo: architecture_ai.html, T('vector_db'). Exemplo: N = 10⁶ vetores, d = 384, M = 16, ef = 128 (Qdrant). */
(function(){
DL.model({
  id:'vector_db', name:'Vector DB · HNSW', full:'Busca aproximada de vizinhos (ANN) em grafo hierárquico', year:2016,
  authors:'Yury Malkov & Dmitry Yashunin', venue:'IEEE TPAMI 42(4), 2020',
  fam:'rag', tipo:'rep', apps:['nlp'],
  summary:'Comparar a consulta com um milhão de vetores custa 380 milhões de multiplicações. O HNSW monta um grafo em camadas e chega aos vizinhos em poucos saltos, trocando um pouco de recall por muita velocidade.',
  diaTitle:'força bruta × grafo HNSW, fila ef, payload e memória',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    /* partículas nascem no início da seta (sem cx/cy o bbox da câmera incluiria a origem) */
    const E0 = D.edge; D.edge = (p, o={}) => E0(p, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    const f1 = v => +v.toFixed(1);
    const hv = (i,j) => .12+.72*((Math.sin(i*2.3+j*1.3)+1)/2);
    /* ---- grafo HNSW: planos em perspectiva ---- */
    const BX = 262, PW = 340, SK = 56, DY = 64, YB = [380, 252, 128];
    const P = (u, v, l) => [f1(BX+u*PW+v*SK), f1(YB[l]-v*DY)];
    const N = [[.08,.30],[.20,.70],[.28,.22],[.38,.58],[.47,.15],[.52,.80],[.60,.40],[.70,.72],[.74,.18],[.84,.55],[.90,.25],[.14,.50],[.33,.86],[.95,.82]];
    const LAY = [[...N.keys()], [1,3,6,8,9,12], [1,6]];
    const ED = [
      [[0,11],[0,2],[11,1],[11,3],[1,12],[2,4],[2,3],[3,12],[3,6],[4,6],[4,8],[5,12],[5,7],[6,7],[6,8],[7,9],[8,10],[9,10],[9,13],[7,13],[5,3]],
      [[1,3],[1,12],[3,12],[3,6],[6,8],[6,9],[8,9]],
      [[1,6]]];
    const plane = l => { const a = [BX,YB[l]], b = [BX+PW,YB[l]], c = [BX+PW+SK,YB[l]-DY], d = [BX+SK,YB[l]-DY];
      return `<g class="bx" ${D.dat({s:1,n:1,hot:[1]})}><path class="sh" d="M${a} L${b} L${c} L${d} Z"/></g>`; };
    const node = (i, l, o) => { const [x,y] = P(N[i][0], N[i][1], l); return `<g class="nu" ${D.dat(o)}><circle cx="${x}" cy="${y}" r="${o.r||5}"/></g>`; };
    let g = '';
    [2,1,0].forEach(l => {
      g += plane(l);
      ED[l].forEach(([a,b]) => { g += D.edge([P(N[a][0],N[a][1],l), P(N[b][0],N[b][1],l)],{s:1,n:1,r:0,noarrow:true,flow:false,hot:[]}); });
      LAY[l].forEach(i => { g += node(i, l, {s:1,n:1,hot:[1],r:l?5.5:4.6}); });
    });
    const LBL = ['camada 0 · todos os N = 10⁶','camada 1 · ≈ N/16 = 62.500','camada 2 · ≈ N/256 = 3.906'];
    [0,1,2].forEach(l => { g += D.txt(BX, YB[l]+16, LBL[l], {c:'tm',a:'start',s:1,n:1,hot:[1]}); });
    /* ---- caminho da busca gulosa ---- */
    const hop = (a, b, l) => D.edge([P(N[a][0],N[a][1],l), P(N[b][0],N[b][1],l)],{s:2,n:2,r:0,thick:true});
    const drop = (i, l) => D.edge([P(N[i][0],N[i][1],l), P(N[i][0],N[i][1],l-1)],{s:2,n:2,r:0,dash:true});
    const [qx,qy] = P(.86,.38,0);
    const path = `${hop(1,6,2)}${drop(6,2)}${hop(6,9,1)}${drop(9,1)}${hop(9,10,0)}
      ${[[1,2],[6,2],[6,1],[9,1],[9,0],[10,0]].map(([i,l])=>node(i,l,{s:2,n:2,r:6.5})).join('')}
      ${D.txt(P(.2,.7,2)[0]-10, P(.2,.7,2)[1]-12, 'entrada', {c:'t2',a:'end',s:2,n:2,hot:[2]})}
      ${D.op({x:qx,y:qy,r:9,t:'q',fs:12,dy:4,s:2,n:2})}`;
    const ef = D.curve(`M${qx-62} ${qy} A62 24 0 1 1 ${qx+62} ${qy} A62 24 0 1 1 ${qx-62} ${qy}`,{s:3,n:3,c:'dash',w:1.8});
    /* ---- histograma de níveis ---- */
    const lv = [6, Math.log10(62500), Math.log10(3906), Math.log10(244), Math.log10(15), 0.05];
    const lvTxt = ['1 mi','62 mil','3,9 mil','244','15','≈ 1'];
    return `
    <!-- força bruta -->
    ${D.plate({x:16,y:36,w:224,h:268,label:'FORÇA BRUTA',s:0,n:0,hot:[0]})}
    ${D.txt(128,70,'N = 10⁶ vetores × d = 384',{c:'tm',s:0,n:0,hot:[0]})}
    ${D.grid({x:44,y:82,rows:10,cols:12,cell:12,gap:1.5,vals:hv,s:0,n:0})}
    ${D.scan({x0:42,y0:80,dx:0,dy:13.5,nx:1,ny:10,w:164.5,h:16.5,ms:260,s:0,n:0})}
    ${D.vec({x:44,y:236,len:12,cell:12,gap:1.5,dir:'h',vals:[.8,.3,.6,.2,.9,.4,.5,.7,.1,.6,.3,.8],s:0,n:0})}
    ${D.txt(36,247,'q',{c:'tx',a:'end',s:0,n:0,hot:[0],size:16})}
    ${D.txt(128,272,'q · dᵢ para todo i',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(128,291,'N·d ≈ 3,8·10⁸ mult.',{c:'tmb',s:0,n:0,hot:[0]})}
    <!-- HNSW -->
    ${D.txt(470,46,'⋮ até a camada ≈ log₁₆ N ≈ 5',{c:'t2',s:1,n:1,hot:[1]})}
    ${g}
    ${path}
    ${ef}
    ${D.txt(qx-8,qy+38,'região explorada (ef)',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- níveis -->
    ${D.plate({x:262,y:430,w:396,h:136,label:'NÍVEL DE CADA PONTO',s:1,n:1,hot:[1]})}
    ${D.bars({x:284,y:462,w:236,h:62,vals:lv,max:6,gap:10,labels:['L0','L1','L2','L3','L4','L5'],lsize:11,s:1,n:1})}
    ${lvTxt.map((t,i)=>D.txt(f1(284+(236-50)/6*(i+.5)+10*i),f1(462+62-62*Math.min(1,lv[i]/6)-5),t,{c:'t2',s:1,n:1,size:10})).join('')}
    ${D.txt(538,474,'l = ⌊−ln U · '+D.sb('m','L')+'⌋',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:12})}
    ${D.txt(538,496,D.sb('m','L')+' = 1 / ln M',{c:'tm',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(538,516,'M = 16 vizinhos',{c:'tm',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(538,536,'P(l ≥ 1) = 1/16',{c:'tm',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(402,552,'escala log',{c:'t2',s:1,n:1,size:10})}
    <!-- fila ef e recall -->
    ${D.plate({x:680,y:36,w:264,h:264,label:'FILA ef = 128 · TOP-5',s:3,n:3,hot:[3]})}
    ${D.txt(746,72,'ANN (HNSW)',{c:'t2',s:3,n:3,hot:[3],w:700})}
    ${D.txt(894,72,'exato',{c:'t2',s:3,n:3,hot:[3],w:700})}
    ${D.tokens({x:704,y:82,words:['#17 · 0,12','#42 · 0,15','#8 · 0,21','#91 · 0,24','#33 · 0,31'],w:84,h:24,gap:6,dir:'v',mask:[4],s:3,n:3})}
    ${D.tokens({x:852,y:82,words:['#17 · 0,12','#42 · 0,15','#8 · 0,21','#91 · 0,24','#56 · 0,29'],w:84,h:24,gap:6,dir:'v',mask:[4],s:3,n:3})}
    ${[0,1,2,3].map(i=>D.txt(820,99+i*30,'=',{c:'tmb',s:3,n:3,hot:[3]})).join('')}
    ${D.txt(820,219,'≠',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(812,256,'recall@5 = 4/5 = 0,8',{c:'tmb',s:3,n:3,hot:[3],size:13})}
    ${D.txt(812,278,'distância ao lado do id',{c:'t2',s:3,n:3,size:10.5})}
    <!-- payload e filtro -->
    ${D.plate({x:680,y:326,w:264,h:240,label:'PAYLOAD E FILTRO',s:4,n:4,hot:[4]})}
    ${D.box({x:700,y:352,w:224,h:40,t:'ponto · id = 42',sub:'vetor ∈ ℝ³⁸⁴ + payload',s:4,n:4})}
    ${D.txt(708,414,'{"author_id": 7,',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(708,430,' "category": "articles"}',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.box({x:700,y:446,w:224,h:34,t:'filtro: author_id = 7',fs:12.5,c:'gold',s:4,n:4,badge:false})}
    ${D.edge([[700,463],[668,463],[668,352],[632,352]],{s:4,n:4})}
    ${D.txt(700,508,'filtro aplicado durante a busca',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(700,528,'upsert em lote · id determinístico',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    ${D.txt(700,546,'→ indexação idempotente',{c:'tm',a:'start',s:4,n:4,size:10.5})}
    <!-- memória -->
    ${D.plate({x:16,y:326,w:224,h:240,label:'MEMÓRIA · N = 10⁶',s:5,n:5,hot:[5]})}
    ${D.bars({x:40,y:380,w:176,h:92,vals:[1.536,.384,.048,.128],max:1.6,gap:12,labels:['float32','int8','binária','grafo'],lsize:10.5,s:5,n:5})}
    ${[['1,54 GB',1.536],['0,38',.384],['0,05',.048],['0,13',.128]].map(([t,v],i)=>D.txt(f1(40+35*i+12*i+17.5),f1(380+92-92*v/1.6-5),t,{c:'t2',s:5,n:5,size:10.5,hot:[5]})).join('')}
    ${D.txt(128,508,'N·d·4 B = 1,54 GB',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(128,526,'grafo ≈ N·M·2·4 B',{c:'tm',s:5,n:5,hot:[5]})}
    ${D.txt(128,544,'int8 ÷4 · binária ÷32',{c:'tm',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Força bruta', d:'$\\mathcal{O}(N\\cdot d)$', cap:'Comparar a consulta com todos os N vetores custa O(N·d): com um milhão de vetores de 384 dimensões são 3,8·10⁸ multiplicações por consulta. Vector DBs como o Qdrant trocam um pouco de recall por ordens de grandeza em latência.',
      ex:'10^6\\times384\\approx3{,}8\\cdot10^{8}\\ \\text{multiplicações}'},
    {t:'Grafo em camadas', d:'nível sorteado por ponto', cap:'Cada ponto sorteia um nível: todos estão na camada 0, e cada camada acima guarda 1/M da anterior (M = 16). As camadas altas, esparsas, dão os saltos longos.',
      ex:'P(l\\ge1)=\\tfrac{1}{16}\\Rightarrow62.500\\ \\text{pontos na camada 1}'},
    {t:'Descida gulosa', d:'$\\mathcal{O}(\\log N)$ saltos', cap:'A busca entra pelo ponto do topo e, em cada camada, salta para o vizinho mais próximo da consulta até não melhorar; então desce uma camada e repete. Como há cerca de log N camadas, o custo cresce devagar com N.',
      ex:'\\log_{16}10^{6}\\approx5\\ \\text{camadas}'},
    {t:'Fila ef e recall', d:'$\\mathrm{recall@}k$', cap:'Na camada 0 a busca mantém uma fila com os ef melhores candidatos (ef = 128 é um ponto de operação típico) e devolve os k primeiros. O recall@k compara esse resultado com a busca exata: aqui, 4 de 5.',
      ex:'|\\mathrm{ANN}_5\\cap\\mathrm{Exato}_5|=4\\Rightarrow\\mathrm{recall@}5=0{,}8'},
    {t:'Payload e filtro', d:'filtro dentro da busca', cap:'Cada ponto carrega um payload de metadados, e o filtro (aqui author_id = 7) é aplicado durante a navegação no grafo, não depois. O load faz upsert em lote com ID determinístico, o que mantém a indexação idempotente.',
      sym:[['\\text{payload}','metadados do ponto'],['\\text{upsert}','insere ou atualiza pelo ID']]},
    {t:'Memória', d:'$N\\cdot d\\cdot4$ bytes', cap:'Em float32, um milhão de vetores de 384 dimensões ocupam 1,54 GB, mais cerca de 0,13 GB do grafo. A quantização escalar (int8) divide por 4 e a binária por 32; o recall perdido volta com re-score nos vetores originais.',
      ex:'10^6\\cdot384\\cdot4\\,\\text{B}=1{,}54\\,\\text{GB}', ms:5200}
  ],
  fm:[
    {n:0, tex:'d^{\\star}=\\arg\\min_{i\\le N}\\lVert q-d_i\\rVert\\quad\\Rightarrow\\quad\\mathcal{O}(N\\,d)', lbl:'busca exata: a consulta contra todos os N vetores'},
    {n:1, tex:'l=\\lfloor-\\ln(U)\\cdot m_L\\rfloor,\\qquad m_L=\\frac{1}{\\ln M}', lbl:'nível sorteado na inserção: P(l ≥ 1) = 1/M'},
    {n:2, tex:'\\mathcal{O}(\\log N)\\text{ saltos}\\quad\\text{vs.}\\quad\\mathcal{O}(N\\,d)\\text{ na força bruta}', lbl:'complexidade aproximada da busca no HNSW'},
    {n:3, tex:'\\mathrm{recall@}k=\\frac{|\\,\\mathrm{ANN}_k(q)\\cap\\mathrm{Exact}_k(q)\\,|}{k}', lbl:'recall@k da busca aproximada'},
    {n:4, tex:'\\mathrm{ANN}_k\\big(q;\\ \\{\\,i:\\ \\phi(\\text{payload}_i)=1\\,\\}\\big)', lbl:'a busca só visita pontos que passam no filtro φ'},
    {n:5, tex:'\\text{mem}\\approx N\\cdot d\\cdot4\\ \\text{B}\\;(+\\,\\text{grafo}\\approx N\\cdot M\\cdot2\\cdot4\\ \\text{B})', lbl:'memória dos vetores (float32) e do grafo'}
  ],
  charts:[
    {name:'Recall × latência (ef)', prov:'sim', note:'Curvas ilustrativas: o recall@10 satura e a latência cresce quase linear com ef. Em ef = 128 o recall já passa de 0,97 (recall = 1 − 0,42·e<sup>−ef/48</sup>, latência em escala relativa). Meça no seu índice: os números reais dependem de dados, M e hardware.',
      fn: api => {
        const xs = Array.from({length:61},(_,i)=>8*Math.pow(64, i/60));
        const rec = e => 1-.42*Math.exp(-e/48), lat = e => .6+.4*(e/512);
        return DL.C.lines({xmin:8, xmax:512, ymin:.6, ymax:1.01, xlog:true, xt:[8,16,32,64,128,256,512], xf:v=>String(Math.round(v)),
          yt:[.6,.7,.8,.9,1], yf:v=>api.nf(v,1), xl:'ef (candidatos explorados, escala log)', yl:'recall@10', endLabels:true, l:44,
          tf:v=>api.nf(v,3), marks:[{x:128, label:'ef = 128'}],
          points:[{x:128, y:rec(128), r:4, col:DL.SER[0], label:'0,97', dx:-30, dy:-8}],
          series:[{name:'recall@10', pts:xs.map(e=>[e, rec(e)]), col:DL.SER[0], w:2.4, ldy:-8},
                  {name:'latência (rel.)', pts:xs.map(e=>[e, lat(e)]), col:DL.SER[5], dash:[5,4], ldy:12}]})(api);
      }}
  ],
  cards:{
    oque:'Banco de vetores com índice de vizinhos aproximados (ANN). O <b>HNSW</b> organiza os pontos num grafo hierárquico em camadas e encontra os vizinhos da consulta com poucos saltos, filtrando por payload.',
    intuicao:'Como achar um endereço: primeiro a rodovia (camadas altas, saltos longos), depois as avenidas e por fim a rua. Nunca se olha a cidade inteira.',
    quando:'Coleções de centenas de milhares a bilhões de vetores com latência de milissegundos: RAG, recomendação e busca por similaridade com filtros de metadados.',
    limite:'Resultado aproximado (recall menor que 1); o grafo consome memória e a construção é cara; filtros muito seletivos degradam a navegação; meça recall@k contra a busca exata antes de ajustar M e ef.',
    custo:'Busca com cerca de log N camadas e ~M distâncias por salto; memória N·d·4 B dos vetores + N·M·2·4 B do grafo; construção O(N log N).'
  },
  refs:[
    {k:'paper', t:'Malkov, Y. A.; Yashunin, D. A. (2020). Efficient and robust approximate nearest neighbor search using hierarchical navigable small world graphs. IEEE TPAMI, 42(4), 824–836. arXiv:1603.09320.', u:'https://arxiv.org/abs/1603.09320'},
    {k:'paper', t:'Jégou, H.; Douze, M.; Schmid, C. (2011). Product quantization for nearest neighbor search. IEEE TPAMI, 33(1), 117–128.', u:'https://doi.org/10.1109/TPAMI.2010.57'},
    {k:'paper', t:'Douze, M. et al. (2024). The Faiss library. arXiv:2401.08281.', u:'https://arxiv.org/abs/2401.08281'},
    {k:'soft', t:'Qdrant — documentação (HNSW, payload, quantização).', u:'https://qdrant.tech/documentation/'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt.', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[['alammar','Busca semântica e RAG']]
});
})();
