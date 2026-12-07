/* Transformer — Vaswani et al. (2017), "Attention Is All You Need". */
DL.model({
  id:'transformer', name:'Transformer', full:'Attention Is All You Need', year:2017,
  authors:'Ashish Vaswani, Noam Shazeer, Niki Parmar et al.', venue:'NeurIPS 2017',
  fam:'tf', tipo:'sup', apps:['nlp','mm'], parent:'seq2seq',
  summary:'Troca a recorrência por atenção: cada posição consulta todas as outras de uma vez, em paralelo. Encoder e decoder empilham blocos de atenção multi-cabeça, conexões residuais, normalização e redes feed-forward.',
  diaTitle:'encoder–decoder com zoom na atenção por produto escalar',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const cE = 185, cD = 505, BW = 210;
    const sub = (cx, y, h, t, s2, o) => D.box(Object.assign({x:cx-BW/2, y, w:BW, h, t, sub:s2}, o));
    const an = (cx, y, o) => D.box(Object.assign({x:cx-BW/2, y, w:BW, h:26, t:'Add & Norm', c:'gold', fs:12.5, badge:false}, o));
    const qkv = (cx, yTop, y0, o) => `${D.edge([[cx,y0],[cx,yTop+10]],Object.assign({noarrow:true,flow:false},o))}${[-45,0,45].map(dx=>D.edge([[cx,yTop+10],[cx+dx,yTop+10],[cx+dx,yTop]],Object.assign({r:4},o))).join('')}`;
    return `
    <!-- ENCODER -->
    ${D.plate({x:50,y:150,w:270,h:282,label:'ENCODER',rep:'× N = 6',s:1,n:1,hot:[1,2]})}
    ${D.tokens({id:'tkE',x:83,y:518,words:['o','gato','dorme'],w:64,h:26,gap:9,s:0,n:0})}
    ${D.edge([[cE,518],[cE,503]],{s:0,n:0})}
    ${D.box({x:cE-BW/2,y:474,w:BW,h:29,t:'Embedding de entrada',fs:12.5,s:0,n:0,badge:false})}
    ${D.edge([[cE,474],[cE,465]],{s:0,n:0})}
    ${D.op({x:cE,y:452,r:12,t:'+',s:0,n:0})}
    ${D.curve('M86 452 C94 438 102 438 110 452 S126 466 134 452 S150 438 158 452',{s:0,n:0,hot:[0],w:1.8})}
    ${D.txt(122,474,'posição',{c:'t2',s:0,n:0,size:10.5})}
    ${D.edge([[158,452],[172,452]],{s:0,n:0,flow:false})}
    ${qkv(cE,406,440,{s:1,n:1})}
    ${D.txt(cE-45,423,'Q',{c:'tmb',s:1,n:1,hot:[1],size:10.5,a:'end'})}${D.txt(cE-8,423,'K',{c:'tmb',s:1,n:1,hot:[1],size:10.5,a:'end'})}${D.txt(cE+38,423,'V',{c:'tmb',s:1,n:1,hot:[1],size:10.5,a:'end'})}
    ${sub(cE,362,44,'Atenção multi-cabeça','autoatenção · Q = K = V = X',{s:1,n:1})}
    ${D.edge([[cE,362],[cE,346]],{s:2,n:2})}
    ${an(cE,320,{s:2,n:2})}
    ${D.edge([[cE,436],[64,436],[64,333],[80,333]],{s:2,n:2,dash:true,label:'residual',lx:58,ly:390,la:'end'})}
    ${D.edge([[cE,320],[cE,290]],{s:2,n:2})}
    ${sub(cE,246,44,'Feed-forward','ReLU · posição a posição',{s:2,n:2,badge:false})}
    ${D.edge([[cE,246],[cE,230]],{s:2,n:2})}
    ${an(cE,204,{s:2,n:2})}
    ${D.edge([[cE,312],[64,312],[64,217],[80,217]],{s:2,n:2,dash:true})}
    ${D.edge([[cE,204],[cE,128],[345,128],[345,268],[400,268]],{s:4,n:4,thick:true,label:'K, V da memória do encoder',lx:262,ly:120,flow:2})}
    <!-- DECODER -->
    ${D.plate({x:370,y:60,w:270,h:372,label:'DECODER',rep:'× N = 6',s:3,n:3,hot:[3,4]})}
    ${D.tokens({id:'tkD',x:403,y:518,words:['⟨s⟩','the','cat'],w:64,h:26,gap:9,s:0,n:0})}
    ${D.edge([[cD,518],[cD,503]],{s:0,n:0})}
    ${D.box({x:cD-BW/2,y:474,w:BW,h:29,t:'Embedding de saída (deslocada)',fs:12.5,s:0,n:0,badge:false})}
    ${D.edge([[cD,474],[cD,465]],{s:0,n:0})}
    ${D.op({x:cD,y:452,r:12,t:'+',s:0,n:0})}
    ${qkv(cD,406,440,{s:3,n:3})}
    ${sub(cD,362,44,'Atenção mascarada','causal · só olha o passado',{s:3,n:3})}
    ${D.edge([[cD,362],[cD,346]],{s:3,n:3})}
    ${an(cD,320,{s:3,n:3})}
    ${D.edge([[cD,436],[626,436],[626,333],[610,333]],{s:3,n:3,dash:true})}
    ${D.edge([[cD,320],[cD,290]],{s:4,n:4,label:'Q',lx:cD+12,ly:308,la:'start'})}
    ${sub(cD,246,44,'Atenção cruzada','Q do decoder · K, V do encoder',{s:4,n:4})}
    ${D.edge([[cD,246],[cD,230]],{s:4,n:4})}
    ${an(cD,204,{s:4,n:4})}
    ${D.edge([[cD,312],[626,312],[626,217],[610,217]],{s:4,n:4,dash:true})}
    ${D.edge([[cD,204],[cD,174]],{s:4,n:4})}
    ${sub(cD,130,44,'Feed-forward','ReLU · posição a posição',{s:4,n:4,badge:false})}
    ${D.edge([[cD,130],[cD,114]],{s:4,n:4})}
    ${an(cD,88,{s:4,n:4})}
    ${D.edge([[cD,196],[626,196],[626,101],[610,101]],{s:4,n:4,dash:true})}
    <!-- SAÍDA -->
    ${D.edge([[cD,88],[cD,40],[680,40]],{s:5,n:5})}
    ${D.box({x:680,y:22,w:86,h:36,t:'Linear',s:5,n:5,fs:13})}
    ${D.edge([[766,40],[786,40]],{s:5,n:5})}
    ${D.box({x:786,y:22,w:86,h:36,t:'Softmax',s:5,n:5,badge:false,fs:13})}
    ${D.edge([[872,40],[888,40]],{s:5,n:5})}
    ${D.bars({x:892,y:18,w:50,h:42,vals:[.08,.71,.12,.05,.04],max:.8,gap:2,s:5,n:5})}
    ${D.txt(917,76,'“sleeps”',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(828,94,'P(próximo token | anteriores, fonte)',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    <!-- ZOOM: atenção por produto escalar -->
    ${D.plate({x:672,y:150,w:270,h:390,label:'ZOOM · ATENÇÃO',s:1,n:1,hot:[1,3]})}
    ${D.box({x:688,y:488,w:42,h:32,t:'Q',m:true,fs:16,s:1,n:1,badge:false})}
    ${D.box({x:744,y:488,w:42,h:32,t:'K',m:true,fs:16,s:1,n:1,badge:false})}
    ${D.box({x:868,y:488,w:42,h:32,t:'V',m:true,fs:16,s:1,n:1,badge:false})}
    ${D.edge([[709,488],[709,454],[725,454]],{s:1,n:1})}
    ${D.edge([[765,488],[765,454],[750,454]],{s:1,n:1,label:'Kᵀ',lx:781,ly:470})}
    ${D.op({x:737,y:454,r:12,t:'×',s:1,n:1})}
    ${D.txt(800,458,'QKᵀ',{c:'tm',s:1,n:1,hot:[1],a:'start'})}
    ${D.edge([[737,442],[737,426]],{s:1,n:1})}
    ${D.box({x:705,y:400,w:64,h:26,t:'÷ √dₖ',fs:12.5,s:1,n:1,badge:false})}
    ${D.edge([[737,400],[737,384]],{s:1,n:1})}
    ${D.box({x:705,y:358,w:64,h:26,t:'máscara',fs:12,s:1,n:3,c:'ghost',hot:[3]})}
    ${D.edge([[737,358],[737,342]],{s:1,n:1})}
    ${D.box({x:701,y:314,w:72,h:28,t:'softmax',fs:12.5,s:1,n:1,badge:false})}
    ${D.edge([[737,314],[737,298]],{s:1,n:1})}
    ${D.grid({x:702,y:222,rows:5,cols:5,cell:13,gap:1.5,s:1,n:1,hot:[1,3],id:'attG',vals:(i,j)=>[[.9,.05,.02,.02,.01],[.2,.6,.1,.05,.05],[.05,.15,.65,.1,.05],[.02,.1,.2,.6,.08],[.05,.05,.15,.25,.5]][i][j]})}
    ${D.txt(737,212,'pesos A',{c:'tm',s:1,n:1,hot:[1]})}
    ${D.edge([[775,258],[825,258]],{s:1,n:1})}
    ${D.edge([[889,488],[889,258],[851,258]],{s:1,n:1})}
    ${D.op({x:838,y:258,r:13,t:'×',s:1,n:1})}
    ${D.edge([[838,245],[838,186]],{s:1,n:1})}
    ${D.txt(838,178,'Z = A·V',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(906,236,'h cabeças',{c:'t2',s:1,n:1,hot:[1],size:10.5})}${D.txt(906,250,'em paralelo',{c:'t2',s:1,n:1,hot:[1],size:10.5})}
    `;
  },
  onStep:(k,svg)=>{ /* máscara causal: no passo 4 (k=3) a parte acima da diagonal apaga */
    const g = svg.querySelector('#attG'); if (!g) return;
    g.querySelectorAll('rect.gc').forEach((r,idx)=>{ const i = Math.floor(idx/5), j = idx%5; r.style.transition = 'fill-opacity .5s'; if (j>i) r.style.fillOpacity = k===3 ? '0.03' : ''; });
  },
  steps:[
    {t:'Embeddings + posição', d:'$X=E+PE$', cap:'Cada token vira um vetor (embedding, d = 512). Como a atenção não tem noção de ordem, soma-se uma <b>codificação posicional</b> senoidal: frequências diferentes em cada dimensão, de modo que posições relativas viram funções lineares das codificações. A entrada do decoder é a saída deslocada uma posição à direita.', sym:[['d_{\\text{model}}=512','dimensão do modelo'],['PE','código posicional']], ex:'PE_{(p,0)}=\\sin(p)\\;,\\;PE_{(p,1)}=\\cos(p)'},
    {t:'Autoatenção', d:'$\\mathrm{softmax}(QK^\\top/\\sqrt{d_k})V$', cap:'Cada posição gera uma consulta <b>Q</b>, uma chave <b>K</b> e um valor <b>V</b> por projeções lineares. O produto QKᵀ mede afinidades entre todas as posições; dividir por √d<sub>k</sub> impede que a softmax sature; a matriz de pesos A mistura os valores V. Oito cabeças fazem isso em paralelo, cada uma em um subespaço de 64 dimensões.', sym:[['Q,K,V','consultas, chaves, valores'],['\\sqrt{d_k}','escala estabilizadora'],['h=8','cabeças']], ex:'d_k=d_{\\text{model}}/h=512/8=64'},
    {t:'Residual + FFN', d:'Add & Norm', cap:'Cada subcamada é envolvida por uma <b>conexão residual</b> e por <b>normalização de camada</b>: LayerNorm(x + Sublayer(x)). Depois vem uma rede feed-forward aplicada a cada posição separadamente (512 → 2048 → 512, ReLU). O bloco se repete N = 6 vezes.', sym:[['\\text{LayerNorm}','normaliza cada vetor'],['d_{ff}=2048','largura do FFN']]},
    {t:'Atenção mascarada', d:'máscara causal', cap:'No decoder, a autoatenção recebe uma <b>máscara</b>: −∞ nas posições futuras antes da softmax, que vira peso zero. Assim a previsão da posição i só depende das posições anteriores, e o treino pode processar a frase inteira em paralelo (teacher forcing) sem “colar”. No zoom, o triângulo superior apaga.', sym:[['M_{ij}=-\\infty','se j > i'],['\\text{teacher forcing}','treino paralelo']]},
    {t:'Atenção cruzada', d:'Q do decoder, K,V do encoder', cap:'A segunda atenção do decoder usa <b>consultas do decoder</b> e <b>chaves e valores da saída do encoder</b>: é aqui que a tradução “olha” a frase de origem, o papel que o alinhamento de Bahdanau cumpria nas RNNs. Segue-se outra FFN, com residual e normalização.', sym:[['K_{\\text{enc}},V_{\\text{enc}}','memória da fonte'],['Q_{\\text{dec}}','o que o decoder procura']]},
    {t:'Próximo token', d:'Linear + softmax', cap:'O vetor final passa por uma camada linear (com pesos compartilhados com os embeddings) e uma softmax sobre o vocabulário. Na inferência a geração é autorregressiva: o token escolhido volta como entrada do decoder.', sym:[['P(y_t\\mid y_{<t},x)','distribuição do próximo token']], ms:5000}
  ],
  fm:[
    {n:0, tex:'X=E[w]+PE,\\quad PE_{(p,2i)}=\\sin\\!\\big(p/10000^{2i/d}\\big)', lbl:'embedding + codificação posicional (cos nas dimensões ímpares)'},
    {n:1, tex:'Q=XW^{Q},\\;K=XW^{K},\\;V=XW^{V}', lbl:'projeções lineares por cabeça'},
    {n:1, tex:'\\operatorname{Attention}(Q,K,V)=\\operatorname{softmax}\\!\\Big(\\frac{QK^{\\top}}{\\sqrt{d_k}}\\Big)V', lbl:'atenção por produto escalar com escala', hot:[1,3,4]},
    {n:1, tex:'\\operatorname{MultiHead}=\\operatorname{Concat}(\\text{head}_1,\\dots,\\text{head}_h)\\,W^{O}', lbl:'h = 8 cabeças concatenadas e projetadas'},
    {n:2, tex:'\\tilde X=\\operatorname{LayerNorm}\\big(X+\\operatorname{Sublayer}(X)\\big),\\;\\; \\operatorname{FFN}(x)=\\max(0,xW_1+b_1)W_2+b_2', lbl:'residual + normalização e feed-forward por posição', hot:[2,4]},
    {n:3, tex:'M_{ij}=\\begin{cases}0 & j\\le i\\\\-\\infty & j>i\\end{cases},\\quad \\operatorname{softmax}\\!\\Big(\\tfrac{QK^\\top}{\\sqrt{d_k}}+M\\Big)V', lbl:'máscara causal do decoder'},
    {n:4, tex:'\\operatorname{softmax}\\!\\Big(\\frac{Q_{\\text{dec}}K_{\\text{enc}}^{\\top}}{\\sqrt{d_k}}\\Big)V_{\\text{enc}}', lbl:'atenção cruzada encoder → decoder'},
    {n:5, tex:'P(y_t\\mid y_{<t},x)=\\operatorname{softmax}\\big(h_tW_{\\text{out}}\\big)', lbl:'distribuição sobre o vocabulário'}
  ],
  charts:[
    {name:'Mapa de atenção', prov:'sim', note:'Pesos de autoatenção de uma cabeça para a frase de exemplo, calculados com softmax sobre escores <b>construídos à mão</b> (viés de vizinhança + afinidades sintáticas), como na Fig. 3 do artigo. Note “ele” consultando “gato”: a atenção resolve a correferência. Passe o mouse nas células.',
      fn: api => {
        const T = ['o','gato','não','cruzou','a','rua','porque','ele','estava','cansado'], n = T.length;
        const S = Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>-.55*Math.abs(i-j) + (i===j?1.2:0)));
        const link = (a,b,v)=>{ S[a][b] += v; };
        link(7,1,4.2); link(7,0,1.2); link(9,7,3); link(9,1,2.2); link(8,7,2.4); link(3,1,2.6); link(3,5,2.2); link(5,3,1.8); link(2,3,2.4); link(6,3,1.4); link(6,9,1.6); link(1,3,1.6); link(4,5,2.2); link(0,1,2.4);
        const A = S.map(row=>{ const m = Math.max(...row), e = row.map(v=>Math.exp(v-m)), s = e.reduce((a,b)=>a+b,0); return e.map(v=>v/s); });
        return DL.C.heat({rows:T, cols:T, vals:A, col:DL.SER[3], fmt:v=>api.nf(v,2), vl:'peso de atenção', top:58})(api);
      }},
    {name:'BLEU · WMT 2014', prov:'paper', note:'BLEU no conjunto newstest2014 (Tabela 2 de Vaswani et al., 2017, versão final). O Transformer “big” superou os melhores modelos anteriores, inclusive comitês (ensembles), com uma fração do custo de treino; o base já superava todos em EN→DE.',
      fn: api => DL.C.bars({cats:['ByteNet','GNMT + RL','ConvS2S','MoE','Transformer base','Transformer big'],
        series:[{name:'inglês → alemão', vals:[23.75,24.6,25.16,26.03,27.3,28.4]},{name:'inglês → francês', vals:[null,39.92,40.46,40.56,38.1,41.8]}],
        dec:1, min:0, max:45, hl:[4,5], xl:'BLEU (maior é melhor)', catHead:'Modelo', labelAll:true, fmt:v=>api.nf(v, v%1&&String(v).split('.')[1].length>1?2:1)})(api)},
    {name:'Custo × comprimento', prov:'calc', note:'Operações por camada (Tabela 1 do artigo) com d = 512: autoatenção O(n²·d) contra recorrência O(n·d²). Abaixo de n = d a atenção é mais barata, e ainda paraleliza todas as posições e liga quaisquer duas posições em um único passo (caminho máximo O(1) contra O(n)).',
      fn: api => { const d = 512, ns = Array.from({length:60},(_,i)=>Math.round(16*Math.pow(1.11,i))).filter((v,i,a)=>a.indexOf(v)===i&&v<=8192);
        return DL.C.lines({xmin:16, xmax:8192, ymin:1e5, ymax:1e11, xlog:true, ylog:true, xl:'comprimento da sequência n', yl:'operações por camada', l:52, endLabels:true,
          xt:[16,64,256,1024,4096], xf:v=>v>=1000?(v/1024)+'k':String(v), yt:[1e5,1e7,1e9,1e11], yf:v=>'10'+String(Math.round(Math.log10(v))).replace(/\d/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]),
          tf:v=>v.toExponential(1).replace('.',','), marks:[{x:512, label:'n = d'}],
          series:[{name:'autoatenção n²d', pts:ns.map(n=>[n, n*n*d]), col:DL.SER[3]},{name:'recorrente n·d²', pts:ns.map(n=>[n, n*d*d]), col:DL.SER[2], ldy:10}]})(api); }}
  ],
  cards:{
    oque:'Arquitetura encoder–decoder baseada apenas em <b>atenção</b>: blocos de atenção multi-cabeça e redes feed-forward, com conexões residuais e LayerNorm, sem recorrência nem convolução.',
    intuicao:'Em vez de passar a informação de mão em mão ao longo da frase, cada palavra pergunta diretamente a todas as outras “quem é relevante para mim?” e mistura as respostas na proporção da relevância.',
    quando:'Tradução, sumarização e qualquer tarefa sequência-para-sequência; é a base de BERT (só encoder), GPT (só decoder), ViT (imagens), TFT (séries) e dos modelos multimodais.',
    limite:'Custo quadrático no comprimento (memória n²), exige muitos dados e cuidados de treino (warmup, normalização); a ordem só entra pela codificação posicional.',
    custo:'Base: ~65 milhões de parâmetros, 12 h em 8 GPUs P100; big: ~213 milhões, 3,5 dias. Autoatenção O(n²·d) por camada, totalmente paralela.'
  },
  refs:[
    {k:'paper', t:'Vaswani, A.; Shazeer, N.; Parmar, N.; Uszkoreit, J.; Jones, L.; Gomez, A. N.; Kaiser, Ł.; Polosukhin, I. (2017). Attention is all you need. NeurIPS 30. arXiv:1706.03762.', u:'https://arxiv.org/abs/1706.03762'},
    {k:'paper', t:'Ba, J. L.; Kiros, J. R.; Hinton, G. E. (2016). Layer normalization. arXiv:1607.06450.', u:'https://arxiv.org/abs/1607.06450'},
    {k:'read', t:'Alammar, J. (2018). The Illustrated Transformer.', u:'https://jalammar.github.io/illustrated-transformer/'},
    {k:'soft', t:'Rush, A. et al. The Annotated Transformer (Harvard NLP) — implementação comentada em PyTorch.', u:'https://nlp.seas.harvard.edu/annotated-transformer/'}
  ],
  books:[['prince','Cap. 12 — Transformers'],['bishop','Cap. 12 — Transformers'],['tunstall','Cap. 3 — Transformer Anatomy'],['raschka','Cap. 3 — Coding attention mechanisms'],['d2l','Attention Mechanisms and Transformers']]
});
