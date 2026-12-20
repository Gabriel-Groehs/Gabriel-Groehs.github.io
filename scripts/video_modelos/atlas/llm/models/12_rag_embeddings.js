/* Embeddings (bi-encoder) — Reimers & Gurevych (2019), Sentence-BERT; perda InfoNCE (van den Oord et al., 2018).
   Conteúdo: architecture_ai.html, T('embeddings'). Números do exemplo: MiniLM-L6 (d = 384), vetores 2D do atlas. */
(function(){
const RAD = Math.PI/180, QA = 40;
/* vetores do gráfico do atlas: [ângulo, raio, rótulo] */
const PTS = [[15,.9,'LoRA rank'],[32,.8,'QLoRA 4-bit'],[55,.95,'PEFT adapters'],[100,.85,'Qdrant HNSW'],[128,.7,'vector index'],[190,.9,'receita de bolo'],[220,.75,'futebol'],[300,.85,'DPO β'],[330,.8,'RLHF reward']];
const COS = a => Math.cos((a-QA)*RAD);

DL.model({
  id:'embeddings', name:'Embeddings', full:'Bi-encoder: significado como geometria', year:2019,
  authors:'Nils Reimers & Iryna Gurevych', venue:'EMNLP-IJCNLP 2019 (Sentence-BERT)',
  fam:'rag', tipo:'rep', apps:['nlp'],
  summary:'Um encoder transforma cada texto num vetor de 384 números com norma 1. Textos de sentido parecido apontam para a mesma direção, e buscar vira medir ângulos: é o motor da busca semântica e do RAG.',
  diaTitle:'bi-encoder, índice e similaridade de cosseno',
  vb:'0 0 960 580',
  legend:['box','op','ten','edge'],
  diagram: D => {
    /* partículas nascem no início da seta (sem cx/cy o bbox da câmera incluiria a origem) */
    const E0 = D.edge; D.edge = (p, o={}) => E0(p, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    const sb = D.sb, cq = 136, cd = 370;
    const hv = (i,j) => .15+.7*((Math.sin(i*3.1+j*1.7)+1)/2);
    const tower = (cx, words, w, vals, lab, sub) => `
      ${D.tokens({x:cx-(words.length*w+(words.length-1)*4)/2, y:538, words, w, h:24, gap:4, s:0, n:0})}
      ${D.edge([[cx,538],[cx,518]],{s:0,n:0})}
      ${D.box({x:cx-100,y:474,w:200,h:42,t:'Encoder θ',sub:'6 camadas · d = 384',s:0,n:0,badge:cx===cq})}
      ${D.edge([[cx,474],[cx,455]],{s:0,n:0})}
      ${D.grid({x:cx-80,y:398,rows:4,cols:12,cell:12,gap:1.5,vals:hv,s:0,n:0})}
      ${D.edge([[cx,396],[cx,380]],{s:1,n:1})}
      ${D.box({x:cx-62,y:352,w:124,h:26,t:'mean pooling',fs:12,s:1,n:1,badge:cx===cq})}
      ${D.edge([[cx,352],[cx,338]],{s:1,n:1})}
      ${D.box({x:cx-46,y:310,w:92,h:26,t:'÷ ‖v‖₂',fs:12.5,s:1,n:1,badge:false})}
      ${D.edge([[cx,310],[cx,296]],{s:1,n:1})}
      ${D.vec({x:cx-80,y:280,len:12,cell:12,gap:1.5,dir:'h',vals,s:1,n:1})}
      ${D.txt(cx-88,291,lab,{c:'tx',a:'end',s:1,n:1,hot:[1],size:16})}
      ${D.txt(cx+88,291,sub,{c:'tm',a:'start',s:1,n:1,hot:[1],size:10.5})}`;
    /* espaço vetorial */
    const vx = 748, vy = 140, VR = 96;
    const tip = (a, r) => [+(vx+VR*r*Math.cos(a*RAD)).toFixed(1), +(vy-VR*r*Math.sin(a*RAD)).toFixed(1)];
    const show = {'LoRA rank':[8,9,'start'], 'QLoRA 4-bit':[8,6,'start'], 'PEFT adapters':[8,-4,'start'], 'Qdrant HNSW':[-6,2,'end'], 'receita de bolo':[-6,4,'end'], 'futebol':[-6,8,'end'], 'DPO β':[6,8,'start']};
    const top = ['QLoRA 4-bit','PEFT adapters','LoRA rank'];
    let vs = '';
    PTS.filter(p=>show[p[2]]).forEach(p => {
      const [x,y] = tip(p[0],p[1]), isTop = top.includes(p[2]), [dx,dy,a] = show[p[2]];
      const val = (isTop || p[2]==='receita de bolo') ? ' · '+DL.util.nf(COS(p[0]),2).replace('-','−') : '';
      vs += D.edge([[vx,vy],[x,y]],{s:4,n:4,r:0,hot:isTop?[4]:[],flow:isTop?1:false});
      vs += D.txt(+(x+dx).toFixed(1), +(y+dy).toFixed(1), p[2]+val, {c:'t2',a, s:4, n:4, hot:(isTop||p[2]==='receita de bolo')?[4]:[]});
    });
    const [qx,qy] = tip(QA,1);
    /* placar s = D q (ordenado) */
    const sc = PTS.map(p=>Math.max(0,COS(p[0]))).sort((a,b)=>b-a);
    const rowsInner = Array.from({length:5},(_,i)=>`M306 ${(122.7+i*12.7).toFixed(1)} L434 ${(122.7+i*12.7).toFixed(1)}`).join(' ');
    const M = [[.62,.48,.35,.20],[.30,.71,.25,.18],[.22,.27,.66,.41],[.15,.33,.28,.58]];
    return `
    ${D.plate({x:16,y:246,w:474,h:326,label:'BI-ENCODER',s:0,n:0,hot:[0,1]})}
    ${tower(cq,['como','funciona','QLoRA','?'],50,[.8,.2,.55,.9,.1,.4,.7,.3,.65,.15,.5,.85],'q','')}
    ${tower(cd,['QLoRA','congela','base','4 bits'],54,[.75,.25,.6,.85,.15,.35,.7,.35,.6,.2,.45,.8],sb('d','i'),'')}
    ${D.edge([[238,495],[268,495]],{s:0,n:0,dash:true,noarrow:true,flow:false})}
    ${D.txt(253,488,'=',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(253,428,'T × 384',{c:'tm',s:0,n:0,hot:[0]})}
    <!-- índice offline -->
    ${D.edge([[cd,278],[cd,190]],{s:2,n:2,flow:2})}
    ${D.tensor({x:306,y:110,w:128,h:76,d:18,s:2,n:2,inner:`<path class="sl" d="${rowsInner}"/>`})}
    ${D.txt(380,210,'índice D ∈ '+sb('ℝ','','n×384')+' · float32',{c:'t1',a:'start',s:2,n:2,hot:[2],size:12.5})}
    ${D.txt(380,228,'payload: autor · categoria · link',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    <!-- busca: s = D q -->
    ${D.edge([[cq,278],[cq,146],[234,146]],{s:3,n:3,label:'q',lx:190,ly:139})}
    ${D.edge([[306,146],[262,146]],{s:3,n:3,label:'D',lx:284,ly:139})}
    ${D.op({x:248,y:146,r:14,t:'×',s:3,n:3})}
    ${D.edge([[248,132],[248,104]],{s:3,n:3})}
    ${D.bars({x:178,y:58,w:140,h:42,vals:sc,max:1,gap:3,s:3,n:3})}
    ${D.txt(170,86,'s = D q',{c:'tmb',a:'end',s:3,n:3,hot:[3]})}
    ${D.brace({x1:178,x2:223,y:54,up:true,label:'top-3',s:3,n:3})}
    <!-- espaço vetorial: cosseno = ângulo -->
    ${D.curve(`M${vx-VR} ${vy} A${VR} ${VR} 0 1 1 ${vx+VR} ${vy} A${VR} ${VR} 0 1 1 ${vx-VR} ${vy}`,{s:4,n:4,c:'dash thin',col:'#8d99a7'})}
    ${D.edge([[vx-VR-10,vy],[vx+VR+10,vy]],{s:4,n:4,noarrow:true,flow:false,hot:[]})}
    ${D.edge([[vx,vy+VR+10],[vx,vy-VR-10]],{s:4,n:4,noarrow:true,flow:false,hot:[]})}
    ${vs}
    ${D.edge([[vx,vy],[qx,qy]],{s:4,n:4,r:0,thick:true,flow:2})}
    ${D.txt(qx+7,qy+2,'q',{c:'tx',a:'start',s:4,n:4,hot:[4],size:16})}
    <!-- treino contrastivo -->
    ${D.plate({x:520,y:300,w:424,h:270,label:'TREINO CONTRASTIVO · INFONCE',s:5,n:5,hot:[5]})}
    ${D.grid({x:590,y:346,rows:4,cols:4,cell:30,gap:3,vals:(i,j)=>M[i][j],s:5,n:5})}
    ${[0,1,2,3].map(j=>D.txt(605+j*33,338,sb('d',j+1),{c:'tx',s:5,n:5,hot:[5],size:14})).join('')}
    ${[0,1,2,3].map(i=>D.txt(580,366+i*33,sb('q',i+1),{c:'tx',a:'end',s:5,n:5,hot:[5],size:14})).join('')}
    ${M[0].map((v,j)=>D.txt(605+j*33,365,DL.util.nf(v,2),{c:'tmb',s:5,n:5,size:10.5})).join('')}
    ${D.txt(645,496,'diagonal: positivos',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(645,512,'resto: negativos do lote',{c:'t2',s:5,n:5})}
    ${D.edge([[722,361],[750,361]],{s:5,n:5})}
    ${D.box({x:752,y:347,w:118,h:28,t:'softmax(·/τ)',fs:12.5,s:5,n:5,badge:false})}
    ${D.txt(878,366,'τ = 0,1',{c:'tm',a:'start',s:5,n:5,hot:[5]})}
    ${D.edge([[811,375],[811,394]],{s:5,n:5})}
    ${D.bars({x:771,y:398,w:80,h:44,vals:[.75,.19,.05,.01],max:.8,gap:4,labels:['d₁','d₂','d₃','d₄'],lsize:11,s:5,n:5})}
    ${D.txt(860,414,'p⁺ = 0,75',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.edge([[811,460],[811,474]],{s:5,n:5})}
    ${D.box({x:721,y:476,w:180,h:30,t:'ℒ = −ln 0,75 ≈ 0,28',fs:12.5,s:5,n:5,badge:false,c:'gold'})}
    `;
  },
  steps:[
    {t:'Encoder', d:'tokens → $H\\in\\mathbb{R}^{T\\times384}$', cap:'A consulta e cada trecho passam pelo mesmo encoder Transformer (MiniLM-L6: 6 camadas, d = 384), que devolve um vetor por token. São duas torres com os mesmos pesos θ: o bi-encoder do Sentence-BERT.',
      ex:'T=4\\ \\text{tokens}\\Rightarrow H\\in\\mathbb{R}^{4\\times384}'},
    {t:'Pooling e norma L2', d:'$q=v/\\lVert v\\rVert$', cap:'A média dos vetores dos tokens (mean pooling) resume o texto num único vetor de 384 dimensões. Em seguida ele é dividido pela própria norma: com ‖q‖ = 1, só a direção carrega o significado.',
      ex:'\\lVert(3;\\,4)\\rVert=5\\Rightarrow q=(0{,}6;\\,0{,}8)'},
    {t:'Índice offline', d:'$D\\in\\mathbb{R}^{n\\times384}$', cap:'Como consulta e documento são codificados de forma independente, o corpus é embedado offline, uma única vez, e empilhado na matriz D. Ao lado de cada vetor, o payload guarda autor, categoria e link. Trocar o modelo de embedding exige reindexar tudo, porque os espaços vetoriais não são compatíveis.',
      ex:'n=10^5:\\ 10^5\\cdot384\\cdot4\\,\\text{B}\\approx154\\,\\text{MB}'},
    {t:'Produto escalar', d:'$s=D\\,q$', cap:'Na consulta, um único produto matriz-vetor s = D q pontua todos os documentos de uma vez. Ordenar s e ficar com os k maiores é a busca semântica exata, de custo O(n·d). Para milhões de vetores entra o índice aproximado (HNSW).',
      ex:'s=(0{,}99;\\,0{,}97;\\,0{,}91;\\,0{,}50;\\,\\dots)'},
    {t:'Cosseno = ângulo', d:'$\\cos\\theta=q^{\\top}d$', cap:'O cosseno mede o ângulo entre os vetores e ignora o comprimento. A consulta a 40° recupera “QLoRA 4-bit” (8° de distância, cos 0,99), “PEFT adapters” e “LoRA rank”; “receita de bolo”, do lado oposto, tem cosseno negativo.',
      ex:'\\cos(40^\\circ-32^\\circ)=\\cos8^\\circ\\approx0{,}99'},
    {t:'Treino InfoNCE', d:'negativos do próprio lote', cap:'O encoder aprendeu essa geometria com perda contrastiva: em cada lote de B pares, o par certo (diagonal) precisa vencer os outros B − 1, que servem de negativos. A temperatura τ = 0,1 afia a softmax.',
      ex:'\\tau=0{,}1:\\ p^+=0{,}75\\Rightarrow\\mathcal{L}=-\\ln0{,}75\\approx0{,}28', ms:5200}
  ],
  fm:[
    {n:0, tex:'H=\\mathrm{Enc}_\\theta(x_1,\\dots,x_T)\\in\\mathbb{R}^{T\\times384}', lbl:'encoder Transformer: um vetor de 384 dimensões por token'},
    {n:1, tex:'v=\\frac{1}{T}\\sum_{t=1}^{T}h_t,\\qquad q=\\frac{v}{\\lVert v\\rVert_2}', lbl:'mean pooling e normalização L2'},
    {n:2, tex:'D=\\big[d_1;\\,d_2;\\,\\dots;\\,d_n\\big]\\in\\mathbb{R}^{n\\times384}', lbl:'corpus embedado offline, uma única vez'},
    {n:3, tex:'s=D\\,q\\in\\mathbb{R}^{n},\\qquad \\text{top-}k=\\operatorname{argsort}(-s)_{1:k}', lbl:'um produto matriz-vetor pontua todo o corpus'},
    {n:4, tex:'\\cos(q,d)=\\frac{q\\cdot d}{\\lVert q\\rVert\\,\\lVert d\\rVert}=q^{\\top}d\\quad(\\lVert q\\rVert=\\lVert d\\rVert=1)', lbl:'similaridade de cosseno: com vetores normalizados, vira produto interno'},
    {n:5, tex:'\\mathcal{L}=-\\log\\frac{e^{\\cos(q,d^+)/\\tau}}{\\sum_{j=1}^{B}e^{\\cos(q,d_j)/\\tau}}', lbl:'InfoNCE: os outros itens do lote viram negativos'}
  ],
  charts:[
    {name:'Vizinhos por ângulo', prov:'sim', note:'Ilustração didática em 2D com os vetores do atlas: a consulta aponta para 40° e o cosseno de cada documento vem do ângulo entre eles. Os três maiores são recuperados; o comprimento das setas não importa. Passe o mouse nas barras.',
      fn: api => {
        const {ctx, W, H, TOK, SER} = api, K = 3;
        const P = PTS.map(p=>({a:p[0], r:p[1], name:p[2], c:COS(p[0])}));
        const rank = P.slice().sort((x,y)=>y.c-x.c); rank.forEach((d,i)=>{ d.top = i<K; });
        const R = Math.min(H*.40, W*.2), cx = R+22, cy = H/2+6;
        const L0 = 2*R+58, nameW = Math.min(112, W*.2), zx0 = L0+nameW, zx1 = W-44, zmid = (zx0+zx1)/2, half = (zx1-zx0)/2;
        const rowH = Math.min(24, (H-36)/rank.length), ry0 = (H-rowH*rank.length)/2+10;
        api.legend([{name:'consulta (40°)', col:SER[1], type:'ln'},{name:'top-3 recuperados', col:SER[0], type:'ln'},{name:'demais documentos', col:TOK.t3, type:'ln'}]);
        api.table(['documento','ângulo','cos(consulta, documento)'], rank.map(d=>[d.name, d.a+'°', api.nf(d.c,3)]));
        const t0 = api.now(); let hov = null;
        const arrow = (x0,y0,x1,y1,col,w) => { ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke(); const a = Math.atan2(y1-y0,x1-x0), L = 6+w*1.5; if (Math.hypot(x1-x0,y1-y0)>L){ ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-L*Math.cos(a-.42), y1-L*Math.sin(a-.42)); ctx.lineTo(x1-L*Math.cos(a+.42), y1-L*Math.sin(a+.42)); ctx.closePath(); ctx.fill(); } ctx.restore(); };
        function draw(){
          const t = (api.now()-t0)/1900, p = api.STILL ? 1 : api.ease(t);
          api.clear();
          ctx.save(); ctx.strokeStyle = TOK.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx,cy,R,0,7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx-R-8,cy); ctx.lineTo(cx+R+8,cy); ctx.moveTo(cx,cy-R-8); ctx.lineTo(cx,cy+R+8); ctx.stroke();
          ctx.globalAlpha = .12*p; ctx.fillStyle = SER[0]; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,R,-55*RAD,-15*RAD); ctx.closePath(); ctx.fill(); ctx.restore();
          P.forEach(d=>{ const top = rank.find(z=>z.name===d.name).top, L = R*d.r*p, x = cx+L*Math.cos(d.a*RAD), y = cy-L*Math.sin(d.a*RAD);
            arrow(cx,cy,x,y, top?SER[0]:TOK.t3, top?2.2:1.3); });
          const qx = cx+R*1.08*p*Math.cos(QA*RAD), qy = cy-R*1.08*p*Math.sin(QA*RAD); arrow(cx,cy,qx,qy,SER[1],2.8);
          if (p>=.99) api.text('consulta', qx+5, qy-4, {size:11, col:TOK.t1, weight:700});
          api.text('cosseno com a consulta', zmid, ry0-10, {size:10.5, col:TOK.t2, align:'center', weight:600});
          ctx.save(); ctx.strokeStyle = TOK.axis; ctx.beginPath(); ctx.moveTo(Math.round(zmid)+.5, ry0-4); ctx.lineTo(Math.round(zmid)+.5, ry0+rowH*rank.length); ctx.stroke(); ctx.restore();
          rank.forEach((d,i)=>{ const y = ry0+i*rowH, bh = rowH*.6, w = half*d.c*p, col = d.top?SER[0]:TOK.t3;
            ctx.globalAlpha = hov!=null && hov!==i ? .45 : 1;
            if (w>=0) api.rbar(zmid, y+(rowH-bh)/2, w, bh, col, true); else { ctx.fillStyle = col; ctx.fillRect(zmid+w, y+(rowH-bh)/2, -w, bh); }
            ctx.globalAlpha = 1;
            api.text(d.name, zx0-8, y+rowH/2+4, {size:10.5, col:d.top?TOK.t1:TOK.t2, weight:d.top?700:500, align:'right'});
            api.text(api.nf(d.c*p,2).replace('-','−'), w>=0 ? zmid+w+5 : zmid+5, y+rowH/2+4, {size:10.5, col:TOK.t1, weight:600, align:'left'}); });
          return t < 1.1 || hov!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hov = null; draw(); api.untip(); return; } const i = Math.floor((y-ry0)/rowH);
          if (x>L0 && i>=0 && i<rank.length){ hov = i; draw(); const d = rank[i]; api.tip(`<b>${d.name}</b><br>ângulo ${d.a}° · diferença ${Math.abs(((d.a-QA+540)%360)-180)}°<br>cos = ${api.nf(d.c,3)}${d.top?'<br>recuperado (top-3)':''}`, x, y); } else { hov = null; draw(); api.untip(); } });
        return {};
      }}
  ],
  cards:{
    oque:'Modelo <b>bi-encoder</b> (Sentence-BERT, E5, BGE, GTE) que transforma um texto num vetor denso normalizado de dimensão fixa (384 no MiniLM-L6), de modo que textos de sentido parecido fiquem próximos em ângulo.',
    intuicao:'Cada texto vira uma seta num espaço de centenas de dimensões. Perguntar “quais textos falam disso?” vira medir quais setas apontam para a mesma direção.',
    quando:'Busca semântica e RAG, deduplicação, agrupamento e classificação leve. Os documentos são embedados uma vez, offline; só a consulta é codificada na hora.',
    limite:'Falha com nomes próprios, códigos e siglas raras (aí entra o BM25); a qualidade varia por domínio e idioma (valide além do MTEB); trocar de modelo exige reindexar todo o corpus.',
    custo:'Encode de um Transformer por texto; busca exata O(n·d) por consulta; memória n·d·4 bytes em float32 (100 mil × 384 ≈ 154 MB).'
  },
  refs:[
    {k:'paper', t:'Reimers, N.; Gurevych, I. (2019). Sentence-BERT: sentence embeddings using Siamese BERT-networks. EMNLP-IJCNLP 2019. arXiv:1908.10084.', u:'https://arxiv.org/abs/1908.10084'},
    {k:'paper', t:'van den Oord, A.; Li, Y.; Vinyals, O. (2018). Representation learning with contrastive predictive coding (InfoNCE). arXiv:1807.03748.', u:'https://arxiv.org/abs/1807.03748'},
    {k:'paper', t:'Muennighoff, N.; Tazi, N.; Magne, L.; Reimers, N. (2022). MTEB: Massive Text Embedding Benchmark. arXiv:2210.07316.', u:'https://arxiv.org/abs/2210.07316'},
    {k:'paper', t:'Kusupati, A. et al. (2022). Matryoshka representation learning. NeurIPS 2022. arXiv:2205.13147.', u:'https://arxiv.org/abs/2205.13147'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt.', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[['alammar','Embeddings de texto e busca semântica'],['tunstall','Perguntas e respostas com retriever e leitor']]
});
})();
