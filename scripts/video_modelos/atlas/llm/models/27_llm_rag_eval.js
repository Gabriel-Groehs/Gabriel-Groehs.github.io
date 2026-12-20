/* Avaliação de RAG — Ragas (Es, James, Espinosa-Anke & Schockaert, 2023) e ARES (Saad-Falcon et al., 2023).
   Exemplo único e ilustrativo (pergunta de política de reembolso): K = 5 chunks com relevância v = (1,0,0,1,1),
   referência com 5 afirmações (3 cobertas), resposta com 7 afirmações (6 apoiadas), 3 perguntas regeneradas.
   Todas as métricas saem das constantes abaixo (fórmulas do Ragas). */
(function(){
const V = [1,0,0,1,1];                                  // chunk k é relevante?
const PK = V.map((_,k)=>V.slice(0,k+1).reduce((a,b)=>a+b,0)/(k+1));   // Precision@k
const NREL = V.reduce((a,b)=>a+b,0);
const CP = V.reduce((s,v,k)=>s+PK[k]*v,0)/NREL;         // context precision@5
const REFC = [1,1,0,1,0], CR = REFC.reduce((a,b)=>a+b,0)/REFC.length;   // context recall
const ANS = [1,1,1,1,0,1,1], FA = ANS.reduce((a,b)=>a+b,0)/ANS.length;  // faithfulness
const COS = [.91,.89,.90], AR = COS.reduce((a,b)=>a+b,0)/COS.length;    // answer relevancy
const f2 = v => v.toFixed(2).replace('.',',');
const cpOf = v => { const p = v.map((_,k)=>v.slice(0,k+1).reduce((a,b)=>a+b,0)/(k+1)); const n = v.reduce((a,b)=>a+b,0); return v.reduce((s,x,k)=>s+p[k]*x,0)/n; };
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'rag_eval', name:'Avaliação de RAG', full:'Recuperação × geração: quatro métricas, dois componentes', year:2023,
  authors:'Shahul Es, Jithin James, Luis Espinosa-Anke & Steven Schockaert (Ragas)', venue:'EACL 2024 (demos) · arXiv:2309.15217',
  fam:'llm', tipo:'gen', apps:['nlp','gen'],
  summary:'Um RAG falha em dois lugares: recuperou o contexto errado ou gerou mal com o contexto certo. Quatro métricas separadas apontam qual componente consertar.',
  diaTitle:'pipeline RAG e as quatro métricas do Ragas, uma por pergunta de diagnóstico',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    /* painel A: context precision */
    let a = '';
    V.forEach((v,k)=>{ const x = 32+k*86;
      a += D.box({x, y:176, w:78, h:34, c:v?'dark':'ghost', t:'d'+(k+1), fs:13, s:1, n:1, badge:k===0?undefined:false, hot:[1]});
      a += D.txt(x+39, 232, 'v = '+v, {c:v?'tmb':'tm', s:1, n:1, hot:[1]});
      a += D.txt(x+39, 254, f2(PK[k]), {c:v?'tmb':'tm', s:1, n:1, hot:[1]}); });
    /* painel B: context recall */
    let b = '';
    REFC.forEach((v,j)=>{ const x = 500+j*88;
      b += D.box({x, y:176, w:80, h:34, c:'soft', t:'g'+(j+1), fs:13, s:2, n:2, badge:j===0?undefined:false, hot:[2]});
      b += E([[x+40,210],[x+40,226]],{s:2,n:2,flow:false});
      b += D.txt(x+40, 244, v?'✓ coberta':'✗ ausente', {c:v?'tmb':'tm', s:2, n:2, hot:[2], size:11.5}); });
    /* painel C: faithfulness */
    let c = '';
    ANS.forEach((v,i)=>{ c += D.box({x:32+i*40, y:380, w:34, h:34, c:v?'dark':'ghost', t:'a'+(i+1), fs:11.5, s:3, n:3, badge:i===0?undefined:false, hot:[3]}); });
    return `
    <!-- pipeline RAG -->
    ${D.plate({x:16,y:30,w:928,h:100,label:'PIPELINE RAG · ONDE AVALIAR',s:0,n:0,hot:[0]})}
    ${D.box({x:34,y:62,w:100,h:40,t:'pergunta q',fs:13,s:0,n:0})}
    ${E([[134,82],[158,82]],{s:0,n:0,flow:false})}
    ${D.box({x:158,y:62,w:112,h:40,t:'retriever',sub:'top-K, K = 5',fs:13,s:0,n:0,badge:false})}
    ${E([[270,82],[294,82]],{s:0,n:0,flow:false})}
    ${D.box({x:294,y:62,w:112,h:40,t:'contexto C',sub:'5 chunks',fs:13,s:0,n:0,badge:false})}
    ${E([[406,82],[430,82]],{s:0,n:0,flow:false})}
    ${D.box({x:430,y:62,w:112,h:40,t:'LLM',sub:'gerador',fs:13,s:0,n:0,badge:false})}
    ${E([[542,82],[566,82]],{s:0,n:0,flow:false})}
    ${D.box({x:566,y:62,w:112,h:40,t:'resposta a',fs:13,s:0,n:0,badge:false})}
    ${D.box({x:730,y:62,w:130,h:40,t:'referência g',sub:'5 afirmações',c:'soft',fs:13,s:0,n:0,badge:false})}
    ${D.txt(282,122,'RETRIEVAL: precision e recall',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(554,122,'GERAÇÃO: faithfulness e relevancy',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(795,122,'juiz: LLM fixo',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- A: context precision -->
    ${D.plate({x:16,y:142,w:456,h:192,label:'CONTEXT PRECISION@5 · RETRIEVAL',s:1,n:1,hot:[1,5]})}
    ${a}
    ${D.txt(244,282,'v = chunk relevante · linha de baixo: Precision@k',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(244,308,'CP@5 = (1,00 + 0,50 + 0,60) / 3 = '+f2(CP),{c:'tmb',s:1,n:1,hot:[1,5]})}
    <!-- B: context recall -->
    ${D.plate({x:484,y:142,w:460,h:192,label:'CONTEXT RECALL · RETRIEVAL',s:2,n:2,hot:[2,5]})}
    ${b}
    ${D.txt(714,282,'o contexto C cobre g1, g2 e g4, mas não g3 e g5',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(714,308,'CR = 3 / 5 = '+f2(CR),{c:'tmb',s:2,n:2,hot:[2,5]})}
    <!-- C: faithfulness -->
    ${D.plate({x:16,y:346,w:456,h:192,label:'FAITHFULNESS · GERAÇÃO',s:3,n:3,hot:[3,5]})}
    ${D.txt(160,372,'resposta a: 7 afirmações',{c:'t2',s:3,n:3,hot:[3]})}
    ${c}
    ${E([[160,414],[160,432]],{s:3,n:3,flow:false})}
    ${D.box({x:60,y:434,w:200,h:34,t:'juiz: afirmação ⊨ C ?',fs:12.5,s:3,n:3,badge:false})}
    ${D.txt(360,402,'a5 sem apoio',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(360,422,'no contexto:',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(360,442,'alucinação',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(244,500,'F = 6 / 7 = '+f2(FA),{c:'tmb',s:3,n:3,hot:[3,5]})}
    <!-- D: answer relevancy -->
    ${D.plate({x:484,y:346,w:460,h:192,label:'ANSWER RELEVANCY · GERAÇÃO',s:4,n:4,hot:[4,5]})}
    ${D.box({x:500,y:378,w:94,h:40,t:'resposta a',fs:12.5,s:4,n:4})}
    ${E([[594,398],[616,398]],{s:4,n:4,flow:false})}
    ${D.box({x:616,y:378,w:122,h:40,t:sb('q','i')+' geradas',sub:'N = 3',fs:12.5,s:4,n:4,badge:false})}
    ${E([[738,398],[760,398]],{s:4,n:4,flow:false})}
    ${D.box({x:760,y:378,w:168,h:40,t:'cos(E('+sb('q','i')+'), E(q))',fs:12.5,s:4,n:4,badge:false})}
    ${D.bars({x:790,y:432,w:108,h:34,vals:COS,max:1,gap:8,labels:COS.map(f2),s:4,n:4})}
    ${D.txt(640,452,'similaridade com a q original',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(714,500,'AR = (0,91 + 0,89 + 0,90) / 3 = '+f2(AR),{c:'tmb',s:4,n:4,hot:[4,5]})}
    <!-- diagnóstico -->
    ${D.box({x:16,y:548,w:928,h:28,c:'dark',t:'menor nota: context recall = '+f2(CR)+' → o defeito está no retriever (chunking, query expansion), não no LLM',fs:12.5,s:5,n:5})}
    `;
  },
  steps:[
    {t:'Dois pontos de falha', d:'retriever × gerador', cap:'Um RAG pode recuperar o contexto errado, ou receber o certo e gerar mal. Por isso as métricas são separadas por componente, e um LLM juiz fixo decompõe e verifica afirmações.',
      ex:'\\text{4 métricas, 2 por componente}'},
    {t:'Context precision', d:'relevantes no topo?', cap:'Dos 5 chunks recuperados, 3 são relevantes (d1, d4, d5). A Precision@k é lida só nas posições relevantes e tira-se a média: chunks bons enterrados no fim derrubam a nota.',
      ex:'\\frac{1{,}00+0{,}50+0{,}60}{3}=0{,}70'},
    {t:'Context recall', d:'o contexto cobre g?', cap:'A resposta de referência tem 5 afirmações e o contexto sustenta só 3 delas. Recall baixo quer dizer que a informação necessária nunca chegou ao LLM.',
      ex:'\\frac{3}{5}=0{,}60'},
    {t:'Faithfulness', d:'afirmações apoiadas', cap:'O juiz decompõe a resposta em 7 afirmações e confere cada uma contra o contexto: 6 têm apoio e a a5 foi inventada. É a métrica anti-alucinação.',
      ex:'F=\\frac{6}{7}=0{,}86'},
    {t:'Answer relevancy', d:'a resposta trata de q?', cap:'O LLM gera 3 perguntas a partir da resposta; se elas se parecem com a pergunta original (cosseno alto), a resposta tratou do assunto, mesmo sem referência humana.',
      ex:'\\frac{0{,}91+0{,}89+0{,}90}{3}=0{,}90'},
    {t:'Diagnóstico', d:'a menor nota manda', cap:'Faithfulness e relevancy estão boas (0,86 e 0,90), mas o context recall é 0,60: o gargalo é o retriever. Ajuste chunking e consulta antes de mexer no gerador.',
      ex:'\\min(0{,}70;\\,0{,}60;\\,0{,}86;\\,0{,}90)=\\text{CR}', ms:5200}
  ],
  fm:[
    {n:0, tex:'C=\\operatorname{retrieve}(q,K),\\quad a=\\operatorname{LLM}(q,C)', lbl:'dois componentes, duas famílias de métricas'},
    {n:1, tex:'\\text{CP@}K=\\frac{\\sum_k P@k\\,v_k}{\\sum_k v_k}', lbl:'context precision: média das precisões nas posições relevantes'},
    {n:2, tex:'\\text{CR}=\\frac{|\\{g_j\\text{ apoiadas por }C\\}|}{|\\{g_j\\}|}', lbl:'context recall: afirmações da referência cobertas pelo contexto'},
    {n:3, tex:'F=\\frac{|\\{\\text{afirm. apoiadas por }C\\}|}{|\\{\\text{afirm. de }a\\}|}', lbl:'faithfulness: fração da resposta suportada pelo contexto'},
    {n:4, tex:'\\text{AR}=\\frac{1}{N}\\sum_{i=1}^{N}\\cos\\big(E(q_i),E(q)\\big)', lbl:'answer relevancy: perguntas regeneradas × pergunta original'},
    {n:5, tex:'\\text{componente a corrigir}=\\arg\\min\\{\\text{CP},\\text{CR},F,\\text{AR}\\}', lbl:'diagnóstico pela menor nota'}
  ],
  charts:[
    {name:'Diagnóstico por métrica', prov:'calc', note:'As quatro métricas do exemplo, calculadas pelas fórmulas da página: CP = 0,70, CR = 0,60, F = 0,86 e AR = 0,90. A linha de 0,80 é uma meta ilustrativa; o recall de contexto, abaixo dela, aponta para o retriever.',
      fn: api => DL.C.bars({cats:['context precision','context recall','faithfulness','answer relevancy'], series:[{name:'nota (0 a 1)', vals:[CP,CR,FA,AR]}], dec:2, max:1, xl:'nota da métrica (0 a 1)', catHead:'Métrica', ref:{v:.8, label:'meta 0,80'}, hl:[1]})(api)},
    {name:'Posição dos chunks', prov:'calc', note:'Context precision@5 com os mesmos 3 chunks relevantes em posições diferentes: no topo vale 1,00, espalhados 0,70 e no fim 0,48. A ordem do retrieval importa, não só o que foi recuperado.',
      fn: api => DL.C.bars({cats:['relevantes no topo (1 1 1 0 0)','espalhados (1 0 0 1 1)','no fim (0 0 1 1 1)'], series:[{name:'CP@5', vals:[cpOf([1,1,1,0,0]),cpOf([1,0,0,1,1]),cpOf([0,0,1,1,1])]}], dec:2, max:1, xl:'context precision@5', catHead:'Posições dos relevantes', hl:[1]})(api)}
  ],
  cards:{
    oque:'Conjunto de métricas que separa a falha de recuperação (context precision e recall) da falha de geração (faithfulness e answer relevancy), usando um LLM juiz.',
    intuicao:'É como corrigir uma prova em duas notas: o aluno foi à biblioteca certa e achou o livro certo? E, com o livro na mão, respondeu só o que está nele?',
    quando:'Antes de trocar modelo ou prompt: avalie o retriever sozinho, depois o sistema, e rastreie as notas por versão de índice, prompt e modelo.',
    limite:'Métricas com LLM juiz variam com o juiz: fixe modelo e versão, e confira com uma amostra revisada por humanos (o ARES dá intervalos de confiança).',
    custo:'Cada métrica gasta chamadas ao juiz: decompor afirmações, verificar cada uma e gerar perguntas; o custo cresce com o tamanho do conjunto de avaliação.'
  },
  refs:[
    {k:'paper', t:'Es, S.; James, J.; Espinosa-Anke, L.; Schockaert, S. (2023). RAGAS: Automated Evaluation of Retrieval Augmented Generation. EACL 2024 (System Demonstrations). arXiv:2309.15217.', u:'https://arxiv.org/abs/2309.15217'},
    {k:'paper', t:'Saad-Falcon, J.; Khattab, O.; Potts, C.; Zaharia, M. (2023). ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems. arXiv:2311.09476.', u:'https://arxiv.org/abs/2311.09476'},
    {k:'soft', t:'Ragas documentation.', u:'https://docs.ragas.io/'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
