/* Reranking com cross-encoders (LLM Engineer's Handbook; Nogueira & Cho, 2019; Järvelin & Kekäläinen, 2002).
   Exemplo ilustrativo: consulta "como o QLoRA reduz memória?", N = 8 candidatos do bi-encoder, k = 3 vão ao prompt,
   chunks de 220 tokens, 4 ms por par no cross-encoder, relevância graduada 0..3 dada por um juiz. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const sg = z => 1/(1+Math.exp(-z));
/* fonte única dos números */
const DOCS = [  /* ordem do bi-encoder: id, cosseno, relevância (juiz), logit z do cross-encoder */
  ['d7', .83, 1, .55], ['d2', .81, 0, .20], ['d12', .79, 3, 2.75], ['d5', .77, 0, -1.8],
  ['d9', .75, 2, 2.0], ['d1', .73, 0, -2.3], ['d15', .71, 2, 1.45], ['d3', .70, 1, .08]].map(d => ({id:d[0], cos:d[1], rel:d[2], z:d[3], s:sg(d[3])}));
const N = DOCS.length, K = 3, TCH = 220, TPAIR = 4, KM = 5;
const NEW = DOCS.slice().sort((a,b) => b.s - a.s);            /* ordem do cross-encoder */
const wgt = i => 1/Math.log2(i+1);                            /* i = 1,2,... */
const gain = r => Math.pow(2, r) - 1;
const dcg = (arr, k) => arr.slice(0, k).reduce((a, d, i) => a + gain(d.rel)*wgt(i+1), 0);
const IDEAL = DOCS.slice().sort((a,b) => b.rel - a.rel);
const ndcg = (arr, k) => dcg(arr, k)/dcg(IDEAL, k);
const T_ALL = N*TCH, T_K = K*TCH, SAVE = T_ALL - T_K, T_RR = N*TPAIR;
const fmtInt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
DL.model({
  id:'rerank', name:'Reranking', full:'Reranking com cross-encoders: reordenar os candidatos antes do prompt',
  year:2019, authors:'Rodrigo Nogueira & Kyunghyun Cho', venue:'arXiv 1901.04085 (BERT reranker); LLM Engineer\'s Handbook (2024)',
  fam:'rag', tipo:'arq', apps:['nlp'],
  summary:'O bi-encoder recupera rápido, mas raso. O cross-encoder lê consulta e documento juntos, reordena os candidatos e só os k melhores entram no prompt: contexto mais preciso e mais barato.',
  diaTitle:'bi-encoder, par (q, d), score σ, reordenação, corte top-k e nDCG',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* A · bi-encoder */
    let tabA = '';
    DOCS.forEach((d,i) => {
      const y = 134 + i*18;
      tabA += D.txt(34, y+11, '#'+(i+1), {c:'tm', a:'start', s:0, n:0, hot:[0]});
      tabA += D.txt(66, y+11, d.id, {c:'tmb', a:'start', s:0, n:0, hot:[0]});
      tabA += `<rect class="grx" x="104" y="${y}" width="${((d.cos-.6)/.25*110).toFixed(1)}" height="13" rx="2" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      tabA += D.txt(262, y+11, nf(d.cos), {c:'t2', a:'end', s:0, n:0, hot:[0]});
    });
    /* C · scores do cross-encoder (ordem do bi-encoder) */
    let tabC = '';
    DOCS.forEach((d,i) => {
      const y = 78 + i*24;
      tabC += D.txt(720, y+13, d.id, {c:'tmb', a:'start', s:2, n:2, hot:[2]});
      tabC += `<rect class="grx" x="764" y="${y}" width="${(d.s*130).toFixed(1)}" height="16" rx="2" fill="var(--bc)" fill-opacity="${d.s>.5?.85:.4}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      tabC += D.txt(934, y+13, nf(d.s), {c:'t2', a:'end', s:2, n:2, hot:[2]});
    });
    /* D · reordenação */
    let chips = '', links = '';
    const sh = r => [.0, .16, .34, .52][r];
    DOCS.forEach((d,i) => {
      const y = 352 + i*20, j = NEW.indexOf(d), y2 = 352 + j*20;
      chips += `<rect class="grx" x="34" y="${y}" width="100" height="17" rx="3" fill="var(--bc)" fill-opacity="${sh(d.rel)}" stroke="var(--bc)" stroke-width="1" ${D.dat({s:3,n:3,hot:[3]})}/>`;
      chips += D.txt(84, y+12.5, d.id+' · '+nf(d.cos), {c:'tmb', s:3, n:3, hot:[3]});
      links += D.edge([[134, y+8.5], [292, y2+8.5]], {s:3, n:3, noarrow:true, flow:false, thick:d.rel>=2});
    });
    NEW.forEach((d,j) => {
      const y = 352 + j*20;
      chips += `<rect class="grx" x="292" y="${y}" width="100" height="17" rx="3" fill="var(--bc)" fill-opacity="${sh(d.rel)}" stroke="var(--bc)" stroke-width="1" ${D.dat({s:3,n:3,hot:[3]})}/>`;
      chips += D.txt(342, y+12.5, d.id+' · '+nf(d.s), {c:'tmb', s:3, n:3, hot:[3]});
    });
    /* F · tabela DCG (ordem do cross-encoder) */
    let tabF = '';
    for (let i = 1; i <= KM; i++){
      const d = NEW[i-1], y = 372 + (i-1)*19;
      tabF += D.txt(726, y, String(i), {c:'tm', a:'start', s:5, n:5, hot:[5]});
      tabF += D.txt(780, y, nf(wgt(i)), {c:'t2', a:'end', s:5, n:5, hot:[5]});
      tabF += D.txt(838, y, String(d.rel), {c:'tmb', a:'end', s:5, n:5, hot:[5]});
      tabF += D.txt(930, y, nf(gain(d.rel)*wgt(i)), {c:'tmb', a:'end', s:5, n:5, hot:[5]});
    }
    return `
    <!-- 0 · retrieval com bi-encoder -->
    ${D.plate({x:14,y:34,w:270,h:250,label:'BI-ENCODER · TOP-N',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:60,w:242,h:34,t:'q · como o QLoRA reduz memória?',s:0,n:0,fs:12,badge:false})}
    ${D.vec({x:34,y:102,len:8,cell:15,gap:3,dir:'h',label:'q → vetor (calculado 1 vez)',ly:17,s:0,n:0,badge:false,vals:[.7,.2,.9,.4,.6,.1,.8,.3]})}
    ${tabA}
    ${D.txt(34,278,'cos(q, d): d já vetorizado',{c:'t2',a:'start',s:0,n:0,hot:[0]})}

    <!-- 1 · cross-encoder -->
    ${D.edge([[284,160],[304,160]],{s:1,n:1,flow:false})}
    ${D.plate({x:304,y:34,w:380,h:250,label:'CROSS-ENCODER · UM PAR (q, d12)',s:1,n:1,hot:[1,2]})}
    ${D.tokens({x:314,y:62,words:['[CLS]','QLoRA','memória','[SEP]','NF4','4 bits','[SEP]'],w:48,h:24,gap:4,s:1,n:1})}
    ${D.edge([[490,86],[490,102]],{s:1,n:1})}
    ${D.box({x:314,y:102,w:360,h:104,c:'soft',t:'',s:1,n:1,badge:false})}
    ${D.grid({x:326,y:112,rows:7,cols:7,cell:11,gap:1,s:1,n:1,badge:false,vals:(i,j)=>{ const qi=[1,2].includes(i), qj=[1,2].includes(j), di=[4,5].includes(i), dj=[4,5].includes(j); return i===j?.45:((qi&&dj)||(di&&qj))?.85:.12; }})}
    ${D.txt(430,126,'BERT · 6 camadas',{c:'tmb',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(430,148,'atenção cruzada: cada token',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(430,164,'de q olha todos os de d',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(430,186,'h_CLS ∈ ℝ³⁸⁴ resume o par',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.edge([[390,206],[390,224]],{s:2,n:2})}
    ${D.box({x:314,y:224,w:150,h:44,t:'z = wᵀ h_CLS',sub:'z = '+nf(NEW[0].z),s:2,n:2,fs:13})}
    ${D.edge([[464,246],[490,246]],{s:2,n:2})}
    ${D.op({x:506,y:246,r:16,t:'σ',s:2,n:2})}
    ${D.edge([[522,246],[546,246]],{s:2,n:2})}
    ${D.box({x:546,y:224,w:128,h:44,t:'σ(z) = '+nf(NEW[0].s),sub:'relevância de d12',c:'dark',s:2,n:2,fs:13,badge:false})}

    <!-- 2 · score dos N pares -->
    ${D.edge([[684,160],[704,160]],{s:2,n:2,flow:false})}
    ${D.plate({x:704,y:34,w:242,h:250,label:'SCORE DOS N = '+N+' PARES',s:2,n:2,hot:[2]})}
    ${tabC}
    ${D.txt(825,274,'um forward por par: '+N+' × '+TPAIR+' ms',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · reordenação -->
    ${D.plate({x:14,y:310,w:400,h:236,label:'REORDENAR POR σ',s:3,n:3,hot:[3]})}
    ${D.txt(84,344,'ordem do bi-encoder',{c:'tm',s:3,n:3,hot:[3]})}${D.txt(342,344,'ordem do cross-encoder',{c:'tm',s:3,n:3,hot:[3]})}
    ${links}
    ${chips}
    ${D.txt(214,530,'sombra = relevância do juiz · linha grossa = rel ≥ 2',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · corte top-k -->
    ${D.edge([[414,428],[434,428]],{s:4,n:4})}
    ${D.plate({x:434,y:310,w:250,h:236,label:'CORTE TOP-k · PROMPT',s:4,n:4,hot:[4]})}
    ${D.txt(450,356,'sem rerank: '+N+' × '+TCH+' = '+fmtInt(T_ALL)+' tokens',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    <rect class="grx" x="450" y="364" width="${(T_ALL/T_ALL*210).toFixed(1)}" height="18" rx="3" fill="var(--bc)" fill-opacity=".3" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(450,410,'com rerank: '+K+' × '+TCH+' = '+T_K+' tokens',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}
    <rect class="grx" x="450" y="418" width="${(T_K/T_ALL*210).toFixed(1)}" height="18" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.box({x:450,y:452,w:62,h:28,t:NEW[0].id,s:4,n:4,badge:false,fs:12.5})}${D.box({x:520,y:452,w:62,h:28,t:NEW[1].id,s:4,n:4,badge:false,fs:12.5})}${D.box({x:590,y:452,w:62,h:28,t:NEW[2].id,s:4,n:4,badge:false,fs:12.5})}
    ${D.txt(559,500,'economia: '+fmtInt(SAVE)+' tokens ('+nf(SAVE/T_ALL*100,1)+'%)',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(559,520,'custo do rerank: '+N+' × '+TPAIR+' = '+T_RR+' ms',{c:'t2',s:4,n:4,hot:[4]})}

    <!-- 5 · nDCG -->
    ${D.edge([[684,428],[704,428]],{s:5,n:5,flow:false})}
    ${D.plate({x:704,y:310,w:242,h:236,label:'nDCG@'+KM+' · DEPOIS',s:5,n:5,hot:[5]})}
    ${D.txt(726,350,'i',{c:'tm',a:'start',s:5,n:5,hot:[5]})}${D.txt(780,350,'1/log₂(i+1)',{c:'tm',a:'end',s:5,n:5,hot:[5]})}${D.txt(838,350,'rel',{c:'tm',a:'end',s:5,n:5,hot:[5]})}${D.txt(930,350,'(2^rel−1)·peso',{c:'tm',a:'end',s:5,n:5,hot:[5]})}
    ${tabF}
    ${D.txt(825,478,'DCG '+nf(dcg(NEW,KM))+' · IDCG '+nf(dcg(IDEAL,KM)),{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(825,500,'antes: DCG '+nf(dcg(DOCS,KM))+' → nDCG '+nf(ndcg(DOCS,KM),3),{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(825,522,'depois: nDCG '+nf(ndcg(NEW,KM),3),{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Bi-encoder: recall', d:'$\\cos(\\mathbf q,\\mathbf d)$', cap:'O bi-encoder compara o vetor da consulta com vetores de documentos <b>pré-calculados</b>: rápido, mas raso. Ele devolve N = 8 candidatos; o relevante d12 aparece só em 3º, com cosseno 0,79.',
      ex:'\\cos(\\mathbf q,\\mathbf d_{12})=0{,}79\\ (\\#3)'},
    {t:'Cross-encoder', d:'$[\\text{CLS}]\\,q\\,[\\text{SEP}]\\,d$', cap:'O cross-encoder concatena consulta e documento numa só sequência. A atenção cruzada deixa cada token de q olhar os de d (e vice-versa), o que um vetor pré-calculado não consegue.',
      sym:[['\\text{[CLS]}','token que resume o par'],['\\text{[SEP]}','separa q de d']]},
    {t:'Score σ', d:'$\\sigma(\\mathbf w^\\top\\mathbf h_{\\text{CLS}})$', cap:'Uma camada linear sobre h_CLS gera o logit z, e a sigmoide o transforma em relevância. Para (q, d12): z = 2,75 e σ = 0,94. São 8 forwards, um por par, uns 4 ms cada.',
      ex:`\\sigma(${nf(NEW[0].z)})=${nf(NEW[0].s)}`},
    {t:'Reordenar', d:'$\\operatorname{argsort}_d\\,s$', cap:'Ordenamos os candidatos por σ, do maior para o menor. d12 (0,94), d9 (0,88) e d15 (0,81) sobem ao topo; d7, que era o 1º pelo cosseno, cai para 4º.',
      ex:'d_{12}:\\ \\#3\\to\\#1,\\quad d_7:\\ \\#1\\to\\#4', ms:5000},
    {t:'Corte top-k', d:'$T=k\\cdot\\bar t$', cap:'Só os k = 3 melhores entram no prompt. Com chunks de 220 tokens, o contexto cai de 1.760 para 660 tokens (62,5% a menos), por 32 ms de rerank.',
      ex:`${N}\\cdot${TCH}-${K}\\cdot${TCH}=${fmtInt(SAVE)}\\ \\text{tokens}`},
    {t:'nDCG', d:'$\\mathrm{DCG}/\\mathrm{IDCG}$', cap:'O nDCG recompensa itens relevantes nas primeiras posições. Com relevância graduada, o nDCG@5 sobe de 0,505 (ordem do bi-encoder) para 0,965 (ordem do cross-encoder).',
      ex:`${nf(dcg(NEW,KM))}/${nf(dcg(IDEAL,KM))}=${nf(ndcg(NEW,KM),3)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'s_{\\text{bi}}(q,d)=\\cos\\big(\\mathbf q,\\mathbf d\\big)', lbl:'bi-encoder: q e d codificados separadamente'},
    {n:1, tex:'x=[\\text{CLS}]\\,q\\,[\\text{SEP}]\\,d\\,[\\text{SEP}]', lbl:'o cross-encoder lê o par numa só sequência'},
    {n:2, tex:'s(q,d)=\\sigma\\big(\\mathbf w^\\top\\mathbf h_{\\text{CLS}}\\big)', lbl:'score de relevância do par'},
    {n:3, tex:'\\pi=\\operatorname{argsort}_d\\ s(q,d)\\ \\downarrow', lbl:'nova ordem dos N candidatos'},
    {n:4, tex:'T_{\\text{prompt}}=k\\cdot\\bar t_{\\text{chunk}}', lbl:'tokens de contexto após o corte top-k'},
    {n:5, tex:'\\mathrm{DCG@}k=\\sum_{i=1}^{k}\\frac{2^{rel_i}-1}{\\log_2(i+1)}', lbl:'ganho acumulado com desconto por posição'},
    {n:5, tex:'\\mathrm{nDCG@}k=\\mathrm{DCG@}k\\,/\\,\\mathrm{IDCG@}k', lbl:'normalizado pela ordem ideal'}
  ],
  charts:[
    {name:'Peso de cada posição no DCG', prov:'calc', note:'Peso 1/log₂(i+1) de cada posição. A 1ª vale 1,00, a 3ª 0,50 e a 10ª 0,29: o topo concentra o valor, por isso vale pagar um reranker justamente ali.',
      fn: api => DL.C.bars({cats:['1','2','3','4','5','6','7','8','9','10'], series:[{name:'peso 1/log₂(i+1)', vals:[1,2,3,4,5,6,7,8,9,10].map(wgt)}], dec:2, xl:'peso do desconto', catHead:'Posição', hl:[0,1,2]})(api)},
    {name:'nDCG@k antes e depois', prov:'calc', note:'nDCG@k do exemplo (8 candidatos, relevância graduada 0 a 3 dada por um juiz, ilustrativa). Em k = 3 o reranker vai de 0,433 a 1,000; em k = 5, de 0,505 a 0,965.',
      fn: api => { const ks = [1,2,3,4,5,6,7,8];
        return DL.C.lines({xmin:1, xmax:8, ymin:0, ymax:1.05, xl:'k (itens considerados)', yl:'nDCG@k', xt:ks, yt:[0,.25,.5,.75,1], yf:v=>api.nf(v,2), tf:v=>api.nf(v,3),
          series:[{name:'ordem do bi-encoder', pts:ks.map(k=>[k, ndcg(DOCS,k)]), col:DL.SER[1]},{name:'ordem do cross-encoder', pts:ks.map(k=>[k, ndcg(NEW,k)]), col:DL.SER[0]}],
          marks:[{x:K, label:'k = '+K}], endLabels:false, legend:true})(api); }}
  ],
  cards:{
    oque:'Segunda etapa do RAG: um <b>cross-encoder</b> relê cada par (consulta, candidato) e reordena o topo do funil antes de montar o prompt.',
    intuicao:'O bi-encoder é a triagem pelo currículo; o cross-encoder é a entrevista: mais lenta e mais certeira, só para quem passou na triagem.',
    quando:'Quando o retrieval traz o certo, mas fora do topo: bases grandes, perguntas ambíguas, contexto caro. Recupere 20 a 50 e rerankeie para 3 a 5.',
    limite:'Latência cresce com o nº de candidatos e não escala ao corpus todo. O modelo precisa servir ao idioma e domínio; ColBERT e LLM rerankers são alternativas.',
    custo:'Um forward de transformer por par (aqui 8 × 4 ms = 32 ms), pago de volta em tokens de prompt: 1.100 a menos neste exemplo.'
  },
  refs:[
    {k:'paper', t:'Nogueira, R.; Cho, K. (2019). Passage Re-ranking with BERT. arXiv:1901.04085.', u:'https://arxiv.org/abs/1901.04085'},
    {k:'paper', t:'Khattab, O.; Zaharia, M. (2020). ColBERT: Efficient and Effective Passage Search via Contextualized Late Interaction over BERT. SIGIR 2020. arXiv:2004.12832.', u:'https://arxiv.org/abs/2004.12832'},
    {k:'paper', t:'Järvelin, K.; Kekäläinen, J. (2002). Cumulated gain-based evaluation of IR techniques. ACM TOIS 20(4).', u:'https://doi.org/10.1145/582415.582418'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
