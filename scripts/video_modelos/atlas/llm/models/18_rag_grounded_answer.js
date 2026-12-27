/* Resposta fundamentada e citações (LLM Engineer's Handbook; Gao et al., 2023 ALCE; Es et al., 2023 RAGAS).
   Exemplo ilustrativo: k = 3 fontes numeradas, resposta de 6 sentenças com 6 citações; [4] não existe; um verificador de
   entailment (NLI) dá p(suporta) por citação, limiar τ = 0,5. */
(function(){
/* partículas ainda não animadas ficam em (0,0) e puxariam o enquadramento da câmera: começam no início do traço */
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
/* fonte única dos números */
const K = 3, TAU = .5;
const SRC = [['[1] doc 7','congela o base em 4 bits (NF4)'],['[2] doc 12','NF4: ótimo p/ pesos normais'],['[3] doc 3','paged optimizers: picos de RAM']];
const SENT = [   /* texto curto, fonte citada, p(suporta) do verificador (null = fonte inexistente) */
  {t:'QLoRA congela o base em 4 bits', n:1, p:.95},
  {t:'NF4 foi feito p/ pesos normais', n:2, p:.91},
  {t:'Só os adaptadores LoRA treinam', n:1, p:.88},
  {t:'Paged optimizers evitam picos', n:3, p:.79},
  {t:'65B cabem em 24 GB', n:3, p:.22},
  {t:'Roda em qualquer GPU', n:4, p:null}];
const M = SENT.length;                                         /* 6 citações, 1 por sentença */
const EXIST = SENT.filter(s => s.n >= 1 && s.n <= K);          /* 5 existem */
const SUP = EXIST.filter(s => s.p >= TAU);                     /* 4 suportadas */
const CITPREC = SUP.length/M, EXRATE = EXIST.length/M, CITPREC_AFTER = SUP.length/SUP.length;
const CITED = [...new Set(SENT.map(s => s.n))].sort();         /* {1,2,3,4} */
const HALL = [['sem RAG',.31],['RAG simples',.17],['RAG + "só use o contexto"',.11],['RAG + citações + verificação',.05]];
DL.model({
  id:'grounded_answer', name:'Resposta fundamentada', full:'Resposta fundamentada: citações [n] verificáveis e abstenção',
  year:2023, authors:'Tianyu Gao et al.', venue:'ALCE, EMNLP 2023 (citações em LLMs); LLM Engineer\'s Handbook (2024)',
  fam:'rag', tipo:'arq', apps:['nlp'],
  summary:'Um RAG só é confiável se cada afirmação aponta uma fonte. Instrução de grounding, citações [n] e verificação (a fonte existe? ela suporta?) trocam "confie no modelo" por "confira a fonte".',
  diaTitle:'instrução, fontes numeradas, resposta com [n], existência, suporte e filtro',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    /* C · sentenças */
    let sC = '';
    SENT.forEach((s,i) => {
      const y = 76 + i*28;
      sC += D.txt(666, y+16, 's'+(i+1), {c:'tm', a:'start', s:2, n:2, hot:[2]});
      sC += D.txt(686, y+16, s.t+' ['+s.n+']', {c:'tmb', a:'start', s:2, n:2, hot:[2]});
    });
    /* D · existência */
    const chip = (n, x) => D.box({x, y:392, w:56, h:36, t:'['+n+']', c:(n<=K?'soft':'ghost'), s:3, n:3, badge:false, fs:13});
    /* E · suporte */
    let tE = '';
    SENT.forEach((s,i) => {
      const y = 360 + i*23;
      tE += D.txt(350, y+12, 's'+(i+1)+' → ['+s.n+']', {c:'tmb', a:'start', s:4, n:4, hot:[4]});
      if (s.p == null) tE += D.txt(430, y+12, 'fonte inexistente', {c:'t2', a:'start', s:4, n:4, hot:[4]});
      else {
        tE += `<rect class="grx" x="430" y="${y}" width="${(s.p*150).toFixed(1)}" height="15" rx="2" fill="var(--bc)" fill-opacity="${s.p>=TAU?.75:.25}" ${D.dat({s:4,n:4,hot:[4]})}/>`;
        tE += D.txt(594, y+12, nf(s.p), {c:'t2', a:'start', s:4, n:4, hot:[4]});
      }
      tE += D.txt(700, y+12, s.p == null ? '✗' : (s.p >= TAU ? '✓' : '✗'), {c:'tmb', a:'end', s:4, n:4, hot:[4]});
    });
    const xt = 430 + TAU*150;
    return `
    <!-- 0 · instrução de grounding -->
    ${D.plate({x:14,y:34,w:300,h:250,label:'INSTRUÇÃO DE GROUNDING',s:0,n:0,hot:[0]})}
    ${D.box({x:28,y:62,w:272,h:52,t:'só o contexto',sub:'nada de memória paramétrica',s:0,n:0,fs:13})}
    ${D.box({x:28,y:122,w:272,h:52,t:'cite cada afirmação [n]',sub:'rastreável a uma fonte',s:0,n:0,badge:false,fs:13})}
    ${D.box({x:28,y:182,w:272,h:52,t:'admita a lacuna',sub:'"Não encontrei nas fontes."',s:0,n:0,badge:false,fs:13})}
    ${D.txt(164,262,'p(y | instrução, contexto, pergunta)',{c:'t2',s:0,n:0,hot:[0]})}

    <!-- 1 · fontes numeradas -->
    ${D.edge([[314,160],[334,160]],{s:1,n:1})}
    ${D.plate({x:334,y:34,w:300,h:250,label:'CONTEXTO NUMERADO · k = '+K,s:1,n:1,hot:[1]})}
    ${SRC.map((s,i) => D.box({x:348,y:62+i*58,w:272,h:48,t:s[0],sub:s[1],s:1,n:1,badge:false,fs:13})).join('')}
    ${D.txt(484,262,'IDs estáveis: a base da citação',{c:'t2',s:1,n:1,hot:[1]})}

    <!-- 2 · resposta com citações -->
    ${D.edge([[634,160],[654,160]],{s:2,n:2})}
    ${D.plate({x:654,y:34,w:292,h:250,label:'RESPOSTA · '+M+' SENTENÇAS',s:2,n:2,hot:[2]})}
    ${sC}
    ${D.txt(800,262,'cada sentença termina com [n]',{c:'t2',s:2,n:2,hot:[2]})}

    <!-- 3 · a fonte existe? -->
    ${D.plate({x:14,y:310,w:300,h:236,label:'1 · A FONTE EXISTE?',s:3,n:3,hot:[3]})}
    ${D.txt(164,356,'cited = {'+CITED.join(', ')+'}',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(164,376,'válido = {1, …, k} = {1, 2, 3}',{c:'t2',s:3,n:3,hot:[3]})}
    ${chip(1,34)}${chip(2,98)}${chip(3,162)}${chip(4,226)}
    ${D.edge([[254,428],[254,452]],{s:3,n:3,flow:false,noarrow:true})}
    ${D.txt(164,474,'cited ⊆ {1, …, k} ?  não: [4] é fantasma',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(164,498,EXIST.length+' de '+M+' citações existem ('+nf(EXRATE*100,1)+'%)',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(164,518,'regex \\[(\\d+)\\] sobre a resposta',{c:'t2',s:3,n:3,hot:[3]})}

    <!-- 4 · a fonte suporta? -->
    ${D.edge([[314,428],[334,428]],{s:4,n:4})}
    ${D.plate({x:334,y:310,w:392,h:236,label:'2 · A FONTE SUPORTA? · p(entail)',s:4,n:4,hot:[4]})}
    ${tE}
    <line x1="${xt}" y1="354" x2="${xt}" y2="500" stroke="var(--bc)" stroke-width="1.4" stroke-dasharray="5 4" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.txt(xt,348,'τ = '+nf(TAU,1),{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(530,522,'CitPrec = '+SUP.length+'/'+M+' = '+nf(CITPREC,3)+' · existir ≠ suportar',{c:'tmb',s:4,n:4,hot:[4]})}

    <!-- 5 · filtro e saída -->
    ${D.edge([[726,428],[746,428]],{s:5,n:5})}
    ${D.plate({x:746,y:310,w:200,h:236,label:'FILTRO · SAÍDA',s:5,n:5,hot:[5]})}
    ${D.box({x:758,y:342,w:176,h:46,t:'existe e p ≥ τ',sub:'senão remove ou refaz',s:5,n:5,fs:12.5})}
    ${D.edge([[846,388],[846,408]],{s:5,n:5})}
    ${D.box({x:758,y:408,w:176,h:46,t:'resposta final',sub:SUP.length+' sentenças com fonte',c:'dark',s:5,n:5,badge:false,fs:12.5})}
    ${D.box({x:758,y:464,w:176,h:44,t:'"Não encontrei"',sub:'se nenhuma restar',c:'ghost',s:5,n:5,badge:false,fs:12.5})}
    ${D.txt(846,528,'CitPrec depois: '+SUP.length+'/'+SUP.length+' = '+nf(CITPREC_AFTER,3),{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Instrução', d:'$p(y\\mid I,\\mathcal C,q)$', cap:'O prompt manda responder <b>apenas com o contexto</b>, citar cada afirmação como [n] e admitir a lacuna: "Não encontrei nas fontes". Isso troca "confie no modelo" por "confira a fonte".',
      sym:[['I','instrução de grounding'],['\\mathcal C','contexto numerado']]},
    {t:'Fontes numeradas', d:'$[1]c_1,\\ldots,[k]c_k$', cap:'Os k = 3 chunks chegam com IDs estáveis: [1] doc 7, [2] doc 12 e [3] doc 3. O ID é o que o modelo escreve na resposta e o que o verificador depois confere.',
      ex:'k=3,\\quad \\text{IDs}=\\{1,2,3\\}'},
    {t:'Resposta com [n]', d:'$y=(s_1,\\ldots,s_m)$', cap:'O modelo escreve 6 sentenças, cada uma com uma citação. Cinco apontam fontes reais; a s6 cita [4], que não existe, e a s5 ("65B cabem em 24 GB") cita [3], que não diz isso.',
      ex:'m=6,\\quad R=(1,2,1,3,3,4)'},
    {t:'A fonte existe?', d:'$\\mathrm{cited}\\subseteq\\{1..k\\}$', cap:'Uma regex extrai os [n] da resposta e checa se todos estão entre 1 e k. Aqui cited = {1, 2, 3, 4} e o [4] é uma <b>citação fantasma</b>: 5 de 6 citações existem (83,3%).',
      ex:`\\mathrm{cited}=\\{1,2,3,4\\}\\not\\subseteq\\{1,2,3\\}`},
    {t:'A fonte suporta?', d:'$p(\\text{entail})\\ge\\tau$', cap:`Citação existente não é citação correta. Um verificador de entailment (NLI) dá p(suporta) por par: 4 passam de τ = 0,5; a s5 tem só 0,22. A precisão de citação é ${SUP.length}/${M} = ${nf(CITPREC,3)}.`,
      ex:`\\mathrm{CitPrec}=\\frac{${SUP.length}}{${M}}=${nf(CITPREC,3)}`},
    {t:'Filtro e saída', d:'$y^{\\star}=\\{s_j:\\text{ok}\\}$', cap:'Sentenças sem fonte válida são removidas ou regeradas. A resposta final guarda as 4 sentenças suportadas (CitPrec 1,000); se nenhuma sobrar, a saída é "Não encontrei nas fontes".',
      ex:`\\mathrm{CitPrec}^{\\star}=\\frac{${SUP.length}}{${SUP.length}}=${nf(CITPREC_AFTER,3)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'y\\sim p_\\theta\\big(\\cdot\\mid I,\\ \\mathcal C,\\ q\\big)', lbl:'resposta condicionada à instrução e ao contexto'},
    {n:1, tex:'\\mathcal C=\\{[1]\\,c_1,\\ \\ldots,\\ [k]\\,c_k\\}', lbl:'contexto com IDs estáveis'},
    {n:2, tex:'y=(s_1,\\ldots,s_m),\\quad s_j\\to R_j', lbl:'cada sentença carrega suas citações R_j'},
    {n:3, tex:'\\mathrm{valid}(n)=\\mathbf 1\\big[\\,1\\le n\\le k\\,\\big]', lbl:'a citação aponta uma fonte que existe'},
    {n:4, tex:'a_{jn}=P\\big(\\text{entail}\\mid c_n,\\ s_j\\big)\\ge\\tau', lbl:'o trecho citado suporta a sentença'},
    {n:4, tex:'\\mathrm{CitPrec}=\\dfrac{|\\{\\text{citações que suportam}\\}|}{|\\{\\text{citações}\\}|}', lbl:'precisão de citação (fórmula do atlas)'},
    {n:5, tex:'y^{\\star}=\\{s_j:\\exists\\,n\\in R_j,\\ a_{jn}\\ge\\tau\\}', lbl:'só ficam as sentenças com fonte que suporta'}
  ],
  charts:[
    {name:'Efeito do grounding', prov:'sim', note:'Taxa de alucinação por camada de grounding, ilustrativa (da página do atlas): cada camada reduz erros, mas os valores variam muito por domínio e modelo. Não são resultados de um artigo.',
      fn: api => DL.C.bars({cats:HALL.map(h=>h[0]), series:[{name:'taxa de alucinação', vals:HALL.map(h=>h[1]*100)}], dec:0, unit:'%', xl:'alucinação (%, ilustrativa)', catHead:'Configuração', hl:[3]})(api)},
    {name:'Suporte por citação', prov:'calc', note:'p(suporta) do verificador para cada citação do exemplo (τ = 0,5). A s5 (0,22) existe mas não é suportada; a s6 cita uma fonte inexistente e fica em zero.',
      fn: api => DL.C.bars({cats:SENT.map((s,i)=>'s'+(i+1)+' → ['+s.n+']'), series:[{name:'p(suporta)', vals:SENT.map(s=>s.p==null?0:s.p)}], dec:2, xl:'probabilidade de entailment', catHead:'Citação', ref:{v:TAU, label:'τ = 0,5'}, hl:[4,5]})(api)}
  ],
  cards:{
    oque:'Saída de RAG verificável: instrução de <b>grounding</b>, citações [n] por afirmação e uma checagem automática de existência e de suporte.',
    intuicao:'Um artigo com notas de rodapé: o leitor pode ir até a fonte, e um revisor confere se cada nota realmente diz o que a frase afirma.',
    quando:'Quando erro custa caro (jurídico, saúde, crédito) ou o usuário precisa auditar: assistentes corporativos, busca com respostas e post com estilo do autor.',
    limite:'Citação existente não é citação correta; o verificador NLI também erra, e o modelo pode ignorar a instrução. Perguntas fora da base pedem abstenção.',
    custo:'Uma passada extra de verificação por citação (NLI ou juiz LLM) e mais tokens de saída para os [n]; o filtro pode obrigar a regerar.'
  },
  refs:[
    {k:'paper', t:'Gao, T.; Yen, H.; Yu, J.; Chen, D. (2023). Enabling Large Language Models to Generate Text with Citations (ALCE). EMNLP 2023. arXiv:2305.14627.', u:'https://arxiv.org/abs/2305.14627'},
    {k:'paper', t:'Es, S. et al. (2023). RAGAS: Automated Evaluation of Retrieval Augmented Generation. arXiv:2309.15217.', u:'https://arxiv.org/abs/2309.15217'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
