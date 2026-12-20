/* Pré-retrieval: query expansion, HyDE e self-querying — Gao et al. (2022), HyDE; Cormack, Clarke & Buettcher (2009), RRF.
   Conteúdo: architecture_ai.html, T('query_rewrite'). Exemplo: pergunta "como funciona QLoRA?", n = 3 consultas (original + 2 variações),
   r1 = 0,45 (valor inicial do controle da página), k = 60. Os rankings das listas são ilustrativos; as contas (RRF e recall) saem das fórmulas. */
(function(){
const K = 60, R1 = .45, NQ = 3;
const RANKS = [['d1','d2','d3','d4'], ['d2','d1','d5','d3'], ['d2','d6','d1','d7']];   /* q0, q1, q2 */
const FUSED = (() => { const s = {}; RANKS.forEach(r => r.forEach((d, i) => { s[d] = (s[d] || 0) + 1 / (K + i + 1); })); return Object.entries(s).sort((a, b) => b[1] - a[1]); })();
const rec = (n, r = R1) => 1 - Math.pow(1 - r, n);
const pt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const pt4 = v => v.toFixed(4).replace('.', ',');
const edgeOf = D => (pts, o = {}) => D.edge(pts, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'query_rewrite', name:'Query rewriting', full:'Pré-retrieval: expansão, HyDE, self-querying e fusão RRF', year:2022,
  authors:'Luyu Gao, Xueguang Ma, Jimmy Lin & Jamie Callan (HyDE); Cormack, Clarke & Buettcher (RRF)', venue:'ACL 2023 (HyDE) · SIGIR 2009 (RRF)',
  fam:'rag', tipo:'gen', apps:['nlp'],
  summary:'Antes da busca, o LLM reescreve a pergunta: variações, HyDE e filtros. Com 3 consultas fundidas por RRF, o recall sobe de 0,45 para 0,83.',
  diaTitle:'expansão e HyDE, self-querying, fusão RRF e recall',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const colX = [48, 138, 228];
    const cols = RANKS.map((r, i) => D.tokens({x:colX[i], y:344, words:r.map((d, j) => `${j + 1} · ${d}`), w:64, h:24, gap:6, dir:'v', mask:[r.indexOf('d2')], s:4, n:4})).join('');
    const hdr = ['q₀', 'q₁', 'q₂'].map((t, i) => D.txt(colX[i] + 32, 336, t, {c:'tmb', s:4, n:4, hot:[4]})).join('');
    const fused = D.tokens({x:338, y:344, words:FUSED.slice(0, 5).map(([d, v]) => `${d} · ${pt4(v)}`), w:108, h:24, gap:6, dir:'v', mask:[0], s:4, n:4});
    const bw = 290 / 5 - 0;   /* barras de recall */
    const vals = [1, 2, 3, 4, 5].map(n => rec(n));
    const gx = 520, gw = 290, gap = 14, bwid = (gw - gap * 4) / 5;
    const rlabs = vals.map((v, i) => D.txt(+(gx + i * (bwid + gap) + bwid / 2).toFixed(1), +(346 + 120 - 120 * v - 5).toFixed(1), pt(v), {c:i === NQ - 1 ? 'tmb' : 't2', size:11.5, s:5, n:5, hot:[]})).join('');
    return `
    <!-- pergunta, expansão e HyDE -->
    ${D.plate({x:16,y:30,w:456,h:252,label:'EXPANSÃO · HyDE',s:0,n:0,hot:[0,1,2]})}
    ${D.box({x:30,y:70,w:130,h:54,t:'Pergunta',sub:'como funciona QLoRA?',fs:13,fs2:11,s:0,n:0})}
    ${D.txt(62,150,'usuário diz “QLoRA”',{c:'t2',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(62,168,'texto diz “quantização 4-bit”',{c:'t2',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(62,186,`uma consulta só: recall r₁ = ${pt(R1)}`,{c:'tmb',a:'start',s:0,n:0,hot:[0]})}
    ${E([[160,97],[196,97]],{s:1,n:1})}
    ${D.box({x:196,y:70,w:130,h:54,t:'LLM',sub:'expansão · n − 1 = 2',fs:13,fs2:11,s:1,n:1})}
    ${D.box({x:352,y:56,w:104,h:38,t:'q₀',sub:'pergunta original',fs:12,fs2:10.5,c:'soft',s:1,n:1,badge:false})}
    ${D.box({x:352,y:102,w:104,h:38,t:'q₁',sub:'quantização 4-bit',fs:12,fs2:10.5,s:1,n:1,badge:false})}
    ${D.box({x:352,y:148,w:104,h:38,t:'q₂',sub:'fine-tuning leve',fs:12,fs2:10.5,s:1,n:1,badge:false})}
    ${E([[326,97],[352,75]],{s:1,n:1,curve:true,flow:false})}
    ${E([[326,97],[352,121]],{s:1,n:1,curve:true,flow:false})}
    ${E([[326,97],[352,167]],{s:1,n:1,curve:true,flow:false})}
    ${D.txt(404,200,'n = 3 buscas em paralelo',{c:'t2',s:1,n:1,hot:[1]})}
    ${E([[50,124],[50,244],[196,244]],{s:2,n:2})}
    ${D.box({x:196,y:214,w:262,h:60,t:'HyDE · resposta hipotética',sub:'a resposta gerada vira a consulta',fs:13,s:2,n:2,c:'gold'})}
    <!-- self-querying -->
    ${D.plate({x:488,y:30,w:456,h:252,label:'SELF-QUERYING · FILTRO + CONSULTA',s:3,n:3,hot:[3]})}
    ${D.tokens({x:508,y:48,words:['Posts','do','Paul','sobre','RAG','em','2024'],w:54,h:24,gap:4,mask:[2,6],s:3,n:3})}
    ${E([[593,72],[593,96]],{s:3,n:3})}
    ${D.box({x:508,y:96,w:170,h:38,t:'LLM · self-query',fs:13,s:3,n:3,badge:false})}
    ${E([[593,134],[593,158]],{s:3,n:3})}
    ${D.box({x:508,y:158,w:230,h:84,t:'',c:'soft',s:3,n:3,badge:false})}
    ${D.txt(524,182,'{"author": "Paul",',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(524,202,' "year": 2024,',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(524,222,' "query": "RAG"}',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${E([[738,180],[760,170]],{s:3,n:3,curve:true,flow:false})}
    ${E([[738,220],[760,226]],{s:3,n:3,curve:true,flow:false})}
    ${D.box({x:760,y:150,w:170,h:40,t:'filtro',sub:'author=Paul ∧ year=2024',fs:12.5,c:'gold',s:3,n:3,badge:false})}
    ${D.box({x:760,y:206,w:170,h:40,t:'consulta semântica',sub:'“RAG”',fs:12.5,s:3,n:3,badge:false})}
    ${D.txt(508,266,'filtro validado contra um enum de autores',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    <!-- fusão RRF -->
    ${D.plate({x:16,y:300,w:456,h:272,label:'FUSÃO · RECIPROCAL RANK FUSION (k = 60)',s:4,n:4,hot:[4]})}
    ${hdr}
    ${cols}
    ${D.op({x:313,y:404,t:'Σ',s:4,n:4})}
    ${E([[326,404],[336,404]],{s:4,n:4,flow:false})}
    ${D.txt(392,336,'fundido',{c:'tmb',s:4,n:4,hot:[4]})}
    ${fused}
    ${D.txt(32,496,`RRF(d2) = 1/62 + 1/61 + 1/61 = ${pt4(FUSED[0][1])}`,{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(32,516,'cada lista soma 1 / (60 + posição)',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(32,534,'sem calibrar scores entre buscas',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(32,552,'em destaque: d2, presente nas 3 listas',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    <!-- recall -->
    ${D.plate({x:488,y:300,w:456,h:272,label:'RECALL COM n CONSULTAS',s:5,n:5,hot:[5]})}
    ${D.bars({x:gx,y:346,w:gw,h:120,vals,max:1,gap,labels:['n=1','n=2','n=3','n=4','n=5'],lsize:11,s:5,n:5})}
    ${rlabs}
    ${D.txt(826,372,`r₁ = ${pt(R1)}`,{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(826,396,'n = 3:',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(826,414,`1 − ${pt(1 - R1)}³`,{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(826,432,`= ${pt(rec(NQ))}`,{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${['q₀','q₁','q₂'].map((t, i) => D.box({x:520 + 104 * i, y:496, w:92, h:30, t:`busca ${t}`, fs:12, c:'soft', s:5, n:5, badge:false})).join('')}
    ${D.txt(520,552,'em paralelo: latência ≈ a de 1 busca',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Pergunta crua', d:'$\\mathrm{recall}_1=r_1$', cap:'A pergunta do usuário raramente é a melhor consulta: ele diz “QLoRA” e o texto fala em quantização 4-bit. Com uma só consulta, o recall é r₁ = 0,45.',
      ex:'r_1=0{,}45'},
    {t:'Query expansion', d:'$n$ variações (LLM)', cap:'Na query expansion, um LLM gera variações da pergunta e cada uma é buscada em paralelo: aqui n = 3 consultas, contando a original, que sempre fica no conjunto.',
      ex:'n=3\\Rightarrow\\{q_0,q_1,q_2\\}'},
    {t:'HyDE', d:'resposta hipotética', cap:'O HyDE pede ao LLM uma resposta hipotética e a usa como consulta, porque uma resposta se parece mais com um documento do que a pergunta.',
      sym:[['d_{\\text{hip}}','resposta gerada pelo LLM'],['e(\\cdot)','embedding da resposta']]},
    {t:'Self-querying', d:'filtro + consulta', cap:'No self-querying, o LLM extrai o filtro (autor = Paul, ano = 2024) e deixa a consulta semântica (“RAG”). O filtro é validado contra um enum de autores.',
      ex:'\\text{author}=\\text{Paul},\\ \\text{year}=2024'},
    {t:'Fusão RRF', d:'$\\sum 1/(k+\\mathrm{rank})$', cap:'A fusão RRF soma 1 / (k + posição) de cada ranking, com k = 60: d2 aparece em 2º, 1º e 1º e vence com 0,0489. Não exige calibrar scores entre buscas.',
      ex:'\\tfrac1{62}+\\tfrac1{61}+\\tfrac1{61}=0{,}0489'},
    {t:'Recall × n', d:'$1-(1-r_1)^n$', cap:'Com independência idealizada, recall_n ≈ 1 − (1 − r₁)ⁿ: de 0,45 com uma consulta sobe a 0,83 com três. Na prática elas são correlacionadas, e 3 a 5 expansões bastam.',
      ex:'1-0{,}55^{3}=0{,}83', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\mathrm{recall}_1=r_1', lbl:'uma consulta só recupera a fração r₁ dos relevantes'},
    {n:1, tex:'Q=\\{q_0,q_1,\\dots,q_{n-1}\\},\\quad q_i=\\mathrm{LLM}(q_0)', lbl:'o LLM gera n − 1 variações; a original fica'},
    {n:2, tex:'d_{\\text{hip}}=\\mathrm{LLM}(q),\\qquad \\text{busca}\\;e(d_{\\text{hip}})', lbl:'HyDE: embeda a resposta hipotética'},
    {n:3, tex:'(\\phi,\\,q_{\\text{sem}})=\\mathrm{LLM}(q),\\quad \\mathrm{ANN}\\big(q_{\\text{sem}};\\,\\phi\\big)', lbl:'filtro estruturado mais parte semântica'},
    {n:4, tex:'\\mathrm{RRF}(d)=\\sum_{q\\in Q}\\frac{1}{k+\\mathrm{rank}_q(d)},\\ k\\approx60', lbl:'reciprocal rank fusion'},
    {n:5, tex:'\\mathrm{recall}_n\\approx1-(1-r_1)^{n}', lbl:'recall de n consultas independentes (idealizado)'}
  ],
  charts:[
    {name:'Recall × nº de consultas', prov:'calc', note:'Calculado pela fórmula da página, recall_n = 1 − (1 − r₁)ⁿ, com consultas independentes (idealização). Com r₁ = 0,45, três consultas chegam a 0,83; na prática o ganho real é menor, porque elas são correlacionadas.',
      fn: api => {
        const ns = [1, 2, 3, 4, 5, 6, 7, 8], mk = r => ns.map(n => [n, rec(n, r)]);
        return DL.C.lines({xmin:1, xmax:8, ymin:0, ymax:1, xl:'nº de consultas geradas n', yl:'recall', l:42, endLabels:false,
          xt:ns, xf:v => String(v), yt:[0, .25, .5, .75, 1], yf:v => api.nf(v, 2), tf:v => api.nf(v, 3),
          points:[{x:NQ, y:rec(NQ), r:4.5, col:DL.SER[0], label:'0,83', dx:10, dy:14}],
          series:[{name:'r₁ = 0,30', pts:mk(.3), col:DL.SER[5], dash:[5, 4]}, {name:'r₁ = 0,45', pts:mk(.45), col:DL.SER[0], w:2.6}, {name:'r₁ = 0,60', pts:mk(.6), col:DL.SER[1]}]})(api);
      }},
    {name:'Score RRF por documento', prov:'calc', note:'Soma de 1/(60 + posição) nas três listas do exemplo (q₀, q₁, q₂). Documentos presentes em várias listas sobem: d2 e d1 lideram. As listas são ilustrativas; a soma é exata.',
      fn: api => DL.C.bars({cats:FUSED.map(f => f[0]), series:[{name:'score RRF', vals:FUSED.map(f => f[1])}], dec:4, hl:[0], xl:'score RRF (k = 60)', catHead:'Documento'})(api)}
  ],
  cards:{
    oque:'Reescrita da consulta antes da busca: expansão em variações (query expansion), resposta hipotética (HyDE), extração de filtros (self-querying) e fusão dos resultados por RRF.',
    intuicao:'É perguntar a mesma coisa de vários jeitos a um bibliotecário e, depois, ficar com os livros que aparecem em mais respostas. Quem insiste em várias listas sobe.',
    quando:'Quando o vocabulário do usuário difere do dos documentos, ou a pergunta traz filtros implícitos (autor, data, categoria). Execute as buscas expandidas em paralelo.',
    limite:'Expansões podem desviar o tema (inclua sempre a original); o ganho teórico de recall é otimista porque as consultas são correlacionadas; filtros extraídos precisam de validação.',
    custo:'Uma chamada extra ao LLM (latência e tokens) mais n buscas, que rodam em paralelo; a fusão RRF é barata, O(n · k).'
  },
  refs:[
    {k:'paper', t:'Gao, L.; Ma, X.; Lin, J.; Callan, J. (2022). Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE). ACL 2023. arXiv:2212.10496.', u:'https://arxiv.org/abs/2212.10496'},
    {k:'paper', t:'Cormack, G. V.; Clarke, C. L. A.; Buettcher, S. (2009). Reciprocal rank fusion outperforms Condorcet and individual rank learning methods. SIGIR 2009.', u:'https://doi.org/10.1145/1571941.1572114'},
    {k:'soft', t:'LangChain, Self-querying retriever.', u:'https://python.langchain.com/docs/how_to/self_query/'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt.', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
