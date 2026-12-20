/* Chunking — a unidade de recuperação do RAG (Lewis et al., 2020; Günther et al., 2024, late chunking).
   Conteúdo: architecture_ai.html, T('chunking'). Exemplo: documento de L = 1.800 tokens, s = 512, o = 64 (valores do código da página),
   janela do LLM C = 8.192 e prompt-base de 600 tokens (ilustrativos). Todos os números saem das constantes abaixo. */
(function(){
const L = 1800, S = 512, O = 64, STR = S - O, K = 5, CTX = 8192, BASE = 600;
const NCH = Math.ceil((L - O) / STR);                       /* 4 chunks */
const STARTS = Array.from({length:NCH}, (_, i) => i * STR);   /* 0, 448, 896, 1344 */
const OVH = NCH * S / L - 1;                                  /* 13,8 % */
const PARS = [520, 340, 780, 160];                            /* parágrafos do documento (tokens) */
const PIECES = [300, 220, 340, 410, 370, 160];                /* pedaços após o corte recursivo (¶1 e ¶3 desceram) */
const SIM = [.82, .79, .74, .41, .77, .81, .38, .72, .80], TH = .5;   /* cosseno entre frases vizinhas (ilustrativo) */
const nCount = s => Math.ceil((L - O) / (s - O));
const fmtN = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const edgeOf = D => (pts, o = {}) => D.edge(pts, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'chunking', name:'Chunking', full:'Dividir para recuperar: janela, separadores e semântica', year:2020,
  authors:'Patrick Lewis et al. (RAG); Michael Günther et al. (late chunking)', venue:'NeurIPS 2020',
  fam:'rag', tipo:'rep', apps:['nlp'],
  summary:'O chunk é a unidade que o RAG recupera: grande dilui o sentido, pequeno perde o raciocínio. Um texto de 1.800 tokens vira 4 chunks de 512 com 64 de sobreposição.',
  diaTitle:'janela com sobreposição, corte recursivo, semântico, overhead e prompt',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D), SC = 878.8 / L, X0 = 40;
    const hv = (i, j) => .22 + .6 * (((i * 7 + j * 13) % 11) / 10);
    const px = t => +(X0 + t * SC).toFixed(1);
    /* centros dos parágrafos e fronteiras */
    let acc = 0; const bnd = [], ctr = [];
    PARS.forEach(p => { ctr.push(acc + p / 2); acc += p; bnd.push(acc); });
    const chunkRows = STARTS.map((st, i) => {
      const en = Math.min(st + S, L), y = 128 + i * 20;
      return D.box({x:px(st), y, w:+((en - st) * SC).toFixed(1), h:16, t:`chunk ${i+1} · ${fmtN(st)}–${fmtN(en)}`, fs:11.5, c:i % 2 ? 'soft' : '', rx:4, s:1, n:1, badge:false});
    }).join('');
    const overlaps = STARTS.slice(1).map((st, i) =>
      D.box({x:px(st), y:128 + i * 20, w:+(O * SC).toFixed(1), h:36, t:'', c:'gold', rx:3, s:1, n:1, badge:false})).join('');
    /* barras de similaridade: centradas entre as frases */
    const simBars = D.bars({x:531, y:292, w:372, h:70, vals:SIM, max:1, gap:24, s:3, n:3});
    const vl = (x0, pitch, bw, y0, h, mx, vals, txts, o = {}) => vals.map((v, i) =>
      D.txt(+(x0 + i * pitch + bw / 2).toFixed(1), o.below ? o.below : +(y0 + h - h * v / mx - 5).toFixed(1), txts[i], Object.assign({c:'t2', size:11}, o.o))).join('');
    const cutX = i => 541 + 44 * i;
    const budget = [1, 2, 3, 4, 5].map(i => D.box({x:716 + 14 * (i - 1), y:496, w:14, h:26, t:'', rx:2, c:'soft', s:5, n:5, badge:false})).join('');
    return `
    <!-- documento -->
    ${D.plate({x:16,y:30,w:928,h:208,label:'DOCUMENTO · L = 1.800 TOKENS',s:0,n:0,hot:[0,1]})}
    ${D.grid({x:X0,y:66,rows:3,cols:88,cell:8.8,gap:1.2,vals:hv,s:0,n:0,frame:false})}
    ${bnd.slice(0, 3).map(b => E([[px(b), 58], [px(b), 98]], {s:0, n:0, dash:true, noarrow:true, flow:false, r:0})).join('')}
    ${ctr.map((c, i) => D.txt(px(c), 56, `¶${i+1} · ${PARS[i]}`, {c:'t2', s:0, n:0, hot:[0]})).join('')}
    ${D.txt(480, 116, `${NCH} chunks de s = ${S} tokens, avanço s − o = ${STR}`, {c:'tmb', s:1, n:1, hot:[1]})}
    ${chunkRows}
    ${overlaps}
    ${D.txt(480, 226, `faixas douradas: o = ${O} tokens repetidos · o último chunk tem ${L - STARTS[NCH-1]} tokens`, {c:'t2', s:1, n:1, hot:[1]})}
    <!-- recursivo -->
    ${D.plate({x:16,y:256,w:456,h:190,label:'RECURSIVO POR SEPARADORES',s:2,n:2,hot:[2]})}
    ${[['parágrafo','\\n\\n'],['linha','\\n'],['frase','. '],['palavra','␣']].map(([a, b], i) =>
      D.box({x:30 + 110 * i, y:282, w:88, h:40, t:a, sub:b, fs:13, s:2, n:2, badge:i === 0}) +
      (i < 3 ? E([[118 + 110 * i, 302], [140 + 110 * i, 302]], {s:2, n:2, flow:false}) : '')).join('')}
    ${D.bars({x:34,y:352,w:300,h:56,vals:PIECES,max:S,gap:10,labels:['¶1a','¶1b','¶2','¶3a','¶3b','¶4'],lsize:10.5,s:2,n:2})}
    ${vl(34, 51.67, 41.67, 352, 56, S, PIECES, PIECES.map(String), {o:{s:2, n:2, hot:[]}})}
    ${E([[30,352],[342,352]], {s:2, n:2, dash:true, noarrow:true, flow:false, r:0})}
    ${D.txt(348,356,'s = 512',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(352,380,'¶1 = 520 > 512',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(352,398,'¶3 = 780 > 512',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(352,416,'→ próximo separador',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(244,438,'Σ = 1.800 tokens, todos os pedaços ≤ 512',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- semântico -->
    ${D.plate({x:488,y:256,w:456,h:190,label:'SEMÂNTICO · COSSENO ENTRE FRASES',s:3,n:3,hot:[3]})}
    ${D.txt(500,282,'barra = cosseno entre frases vizinhas; corta onde < θ = 0,5',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    ${simBars}
    ${vl(531, 44, 20, 292, 70, 1, SIM, SIM.map(v => String(v).replace('0.', '0,')), {below:374, o:{s:3, n:3, hot:[]}})}
    ${E([[520,327],[922,327]], {s:3, n:3, dash:true, noarrow:true, flow:false, r:0})}
    ${D.txt(934,331,'θ',{c:'tmb',s:3,n:3,hot:[3],size:14})}
    ${D.tokens({x:500,y:380,words:Array.from({length:10}, (_, i) => 's' + (i + 1)),w:38,h:22,gap:6,mask:[3,6],s:3,n:3})}
    ${[3, 6].map(i => E([[cutX(i), 366], [cutX(i), 408]], {s:3, n:3, dash:true, noarrow:true, flow:false, r:0, thick:true})).join('')}
    ${D.brace({x1:500,x2:670,y:410,label:'chunk A · 4 frases',s:3,n:3,hot:[3]})}
    ${D.brace({x1:676,x2:802,y:410,label:'B · 3 frases',s:3,n:3,hot:[3]})}
    ${D.brace({x1:808,x2:934,y:410,label:'C · 3 frases',s:3,n:3,hot:[3]})}
    <!-- overhead -->
    ${D.plate({x:16,y:466,w:456,h:106,label:'OVERHEAD DA SOBREPOSIÇÃO',s:4,n:4,hot:[4]})}
    ${D.bars({x:40,y:490,w:196,h:44,vals:[0, .1/.9, O/STR, .25/.75],max:.35,gap:14,labels:['0%','10%','12,5%','25%'],lsize:10.5,s:4,n:4})}
    ${vl(40, 52.5, 38.5, 490, 44, .35, [0, .1/.9, O/STR, .25/.75], ['0%','+11%','+14%','+33%'], {o:{s:4, n:4, hot:[]}})}
    ${D.txt(40,562,'o / s (sobreposição relativa)',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(262,498,`armazena N·s = ${NCH} × ${S} = ${fmtN(NCH*S)} tk`,{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(262,518,`documento L = ${fmtN(L)} tk`,{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(262,542,`overhead ${String((OVH*100).toFixed(1)).replace('.', ',')}% ≈ ${String((O/STR*100).toFixed(1)).replace('.', ',')}%`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:13})}
    <!-- metadados e orçamento -->
    ${D.plate({x:488,y:466,w:456,h:106,label:'METADADOS · ORÇAMENTO DO PROMPT',s:5,n:5,hot:[5]})}
    ${D.box({x:504,y:488,w:170,h:46,t:'chunk 3 / 4',sub:'doc_id · seção · posição',fs:13,s:5,n:5})}
    ${D.txt(504,556,'o payload viaja com o vetor',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(700,484,`janela do LLM C = ${fmtN(CTX)} tokens`,{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.box({x:700,y:496,w:16,h:26,t:'',rx:2,c:'dark',s:5,n:5,badge:false})}
    ${budget}
    ${D.box({x:786,y:496,w:138,h:26,t:'livre',fs:12,c:'ghost',rx:2,s:5,n:5,badge:false})}
    ${D.txt(700,542,`${K} × ${S} = ${fmtN(K*S)} tk + ${BASE} de base`,{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(700,560,`livre: ${fmtN(CTX - BASE - K*S)} tokens`,{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Unidade de busca', d:'$|c|\\le W_{\\text{enc}}$', cap:'O chunk é a unidade de recuperação do RAG: grande demais dilui o sentido, pequeno demais perde o raciocínio. O texto aqui tem L = 1.800 tokens.',
      ex:'s=512\\le W_{\\text{enc}}=512\\ \\text{(ex.)}'},
    {t:'Sobreposição', d:'$N=\\lceil\\frac{L-o}{s-o}\\rceil$', cap:'A janela de 512 tokens avança 448 por vez e repete 64 entre vizinhos, então uma ideia na fronteira aparece inteira em dois chunks. N = ⌈1.736 / 448⌉ = 4.',
      ex:'N=\\lceil1736/448\\rceil=4'},
    {t:'Recursivo', d:'separadores em cascata', cap:'O corte recursivo tenta separadores do mais forte ao mais fraco: parágrafos de 520 e 780 tokens passam de 512 e descem para linha e frase.',
      ex:'\\textstyle\\sum=1800,\\ \\max=410\\le512'},
    {t:'Semântico', d:'corte onde o cosseno cai', cap:'O corte semântico embeda cada frase e quebra onde o cosseno entre vizinhas cai abaixo de θ = 0,5: 0,41 e 0,38 geram 2 cortes e 3 chunks.',
      ex:'0{,}41<0{,}5,\\ 0{,}38<0{,}5\\Rightarrow2\\ \\text{cortes}'},
    {t:'Overhead', d:'$Ns/L-1\\approx o/(s-o)$', cap:'A sobreposição custa armazenamento: com 64 de 512 são 2.048 tokens indexados para 1.800 de texto, +13,8%; com 25% de sobreposição seria +33%.',
      ex:'4\\cdot512/1800-1=13{,}8\\%'},
    {t:'Metadados · prompt', d:'$k\\,s+t_0\\le C$', cap:'Cada chunk leva metadados (doc_id, seção, posição), e k chunks × s precisam caber no prompt: 5 × 512 = 2.560 de 8.192 tokens.',
      ex:'5\\cdot512+600=3160\\le8192', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\lvert c\\rvert\\le W_{\\text{enc}},\\qquad s\\le W_{\\text{enc}}', lbl:'chunk maior que a janela do encoder é truncado'},
    {n:1, tex:'\\text{avanço}=s-o,\\qquad 0\\le o<s', lbl:'a janela avança s − o tokens por vez'},
    {n:1, tex:'N=\\Big\\lceil\\frac{L-o}{s-o}\\Big\\rceil', lbl:'número de chunks de um documento de L tokens'},
    {n:2, tex:'\\lvert\\text{pedaço}\\rvert>s\\ \\Rightarrow\\ \\text{próximo separador}', lbl:'recursivo: desce enquanto o pedaço passar de s'},
    {n:3, tex:'\\text{corte}_i\\iff\\cos(e_i,e_{i+1})<\\theta', lbl:'semântico: quebra onde a similaridade cai'},
    {n:4, tex:'\\text{overhead}=\\frac{N\\,s}{L}-1\\approx\\frac{o}{s-o}', lbl:'custo de armazenamento da sobreposição'},
    {n:5, tex:'k\\cdot s+t_{0}\\le C', lbl:'k chunks mais o prompt-base cabem na janela do LLM'}
  ],
  charts:[
    {name:'Overhead × sobreposição', prov:'calc', note:'Calculado pela fórmula da página: overhead = o/(s − o), em função de r = o/s. Sobreposição de 10% custa +11% de armazenamento e 25% custa +33%; nosso exemplo (64 de 512) fica em +14%.',
      fn: api => {
        const pts = []; for (let r = 0; r <= .5001; r += .01) pts.push([r, r / (1 - r)]);
        return DL.C.lines({xmin:0, xmax:.5, ymin:0, ymax:1.05, xl:'sobreposição relativa o/s', yl:'overhead', l:46, endLabels:false,
          xt:[0,.1,.2,.3,.4,.5], xf:v => Math.round(v*100) + '%', yt:[0,.25,.5,.75,1], yf:v => Math.round(v*100) + '%', tf:v => api.nf(v*100,1) + '%',
          points:[{x:.125, y:.125/.875, r:4.5, col:DL.SER[1], label:'+14%', dx:10, dy:-10},
                  {x:.25, y:.25/.75, r:4.5, col:DL.SER[0], label:'+33%', dx:10, dy:-10}],
          series:[{name:'overhead = o/(s − o)', pts, col:DL.SER[0], w:2.4}]})(api);
      }},
    {name:'Chunks × tamanho', prov:'calc', note:'Número de chunks N = ⌈(L − o)/(s − o)⌉ para L = 1.800 e o = 64. Chunks pequenos multiplicam vetores no índice (28 com s = 128); chunks grandes diluem o sentido do embedding.',
      fn: api => DL.C.bars({cats:[128,256,512,1024].map(s => 's = ' + fmtN(s)), series:[{name:'chunks', vals:[128,256,512,1024].map(nCount)}], dec:0, horiz:false, yl:'chunks no índice', hl:[2]})(api)}
  ],
  cards:{
    oque:'Divisão do documento em trechos (chunks) que serão embedados e recuperados. Combina tamanho em tokens, sobreposição, separadores recursivos e, opcionalmente, corte semântico.',
    intuicao:'Como fatiar um livro para um índice remissivo: páginas inteiras diluem o assunto, frases soltas perdem o contexto. O meio-termo, com um pouco de repetição, acha e explica.',
    quando:'Toda ingestão de RAG. Perguntas factuais pedem chunks menores; analíticas, maiores. Código respeita fronteiras sintáticas e artigos respeitam seções e parágrafos.',
    limite:'Chunk acima da janela do encoder é truncado em silêncio; cortes ruins separam a resposta do contexto. Meça o tamanho em tokens do modelo de embedding, não em caracteres.',
    custo:'Overhead de armazenamento ≈ o/(s − o) (+14% aqui); mais chunks, mais vetores e mais buscas. O corte semântico exige embeddar cada frase na ingestão.'
  },
  refs:[
    {k:'paper', t:'Lewis, P. et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS 2020. arXiv:2005.11401.', u:'https://arxiv.org/abs/2005.11401'},
    {k:'paper', t:'Günther, M. et al. (2024). Late Chunking: Contextual Chunk Embeddings Using Long-Context Embedding Models. arXiv:2409.04701.', u:'https://arxiv.org/abs/2409.04701'},
    {k:'soft', t:'LangChain, Text splitters (RecursiveCharacterTextSplitter).', u:'https://python.langchain.com/docs/concepts/text_splitters/'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt.', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
