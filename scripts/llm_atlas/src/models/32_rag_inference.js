/* RAG Inference Pipeline — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 9 (query expansion, self-querying,
   busca vetorial filtrada, reranking, montagem do contexto e geração). Origem do RAG: Lewis et al. (2020), NeurIPS.
   Reranking com cross-encoder: Nogueira & Cho (2019). O diagrama segue um exemplo didático com 10 documentos.
   Gráficos: SIMULAÇÃO na página com embeddings sintéticos (d = 24, 400 documentos, 5 autores, 8 relevantes por consulta,
   120 consultas, semente fixa). Mede recall@k e precisão do contexto para quatro variantes do pipeline. */
(function(){
const U = DL.util, nf = U.nf;
/* ---------- exemplo do diagrama ---------- */
const DOCS = [
  {id:'d1',au:'PI',s:.82,ce:.88},{id:'d2',au:'ML',s:.79},{id:'d3',au:'PI',s:.74,ce:.91},{id:'d4',au:'PI',s:.41},{id:'d5',au:'ML',s:.71},
  {id:'d6',au:'PI',s:.69,ce:.52},{id:'d7',au:'AB',s:.33},{id:'d8',au:'PI',s:.58,ce:.30},{id:'d9',au:'AB',s:.62},{id:'d10',au:'PI',s:.22}];
/* ---------- simulação ---------- */
const SIM = (function(){
  const r = U.rng(20240917), g = () => U.gauss(r), Dm = 24, N = 400, NA = 5, NREL = 8, NQ = 120;
  const norm = v => { const n = Math.hypot(...v); return v.map(x => x / n); };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const mix = (a, b, w) => norm(a.map((x, i) => x + w * b[i]));
  const rnd = () => norm(Array.from({length:Dm}, g));
  const KMAX = 20, acc = {base:new Array(KMAX).fill(0), filt:new Array(KMAX).fill(0), exp:new Array(KMAX).fill(0), rr:new Array(KMAX).fill(0)};
  const prec = {exp:new Array(10).fill(0), rr:new Array(10).fill(0)};
  for (let qn = 0; qn < NQ; qn++){
    const v = rnd(), au = qn % NA, docs = [];
    for (let i = 0; i < NREL; i++) docs.push({e:mix(v, rnd(), 1.15), au, rel:1});              // relevantes: perto da intenção, autor certo
    for (let i = 0; i < 30; i++) docs.push({e:mix(v, rnd(), 1.0), au:(au + 1 + i % (NA - 1)) % NA, rel:0}); // parecidos, outro autor
    for (let i = 0; i < 24; i++) docs.push({e:mix(v, rnd(), 2.2), au, rel:0});              // mesmo autor, tema vizinho
    while (docs.length < N) docs.push({e:rnd(), au:Math.floor(r() * NA), rel:0});
    const q0 = mix(v, rnd(), 1.25), qs = [q0, mix(v, rnd(), 1.25), mix(v, rnd(), 1.25), mix(v, rnd(), 1.25)];
    docs.forEach(d => { d.s0 = dot(q0, d.e); d.sx = Math.max(...qs.map(q => dot(q, d.e))); d.ce = dot(v, d.e) + .08 * g(); });
    const recall = (list, k) => list.slice(0, k).filter(d => d.rel).length / NREL;
    const L0 = [...docs].sort((a, b) => b.s0 - a.s0);
    const LF = L0.filter(d => d.au === au);
    const LX = docs.filter(d => d.au === au).sort((a, b) => b.sx - a.sx);
    const cand = LX.slice(0, 20), LR = [...cand].sort((a, b) => b.ce - a.ce);
    for (let k = 1; k <= KMAX; k++){ acc.base[k-1] += recall(L0, k); acc.filt[k-1] += recall(LF, k); acc.exp[k-1] += recall(LX, k); acc.rr[k-1] += recall(LR, k); }
    for (let K = 1; K <= 10; K++){ prec.exp[K-1] += LX.slice(0, K).filter(d => d.rel).length / K; prec.rr[K-1] += LR.slice(0, K).filter(d => d.rel).length / K; }
  }
  Object.keys(acc).forEach(k => acc[k] = acc[k].map(x => x / NQ));
  Object.keys(prec).forEach(k => prec[k] = prec[k].map(x => x / NQ));
  return {acc, prec, NQ};
})();
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'rag_inference', name:'RAG Inference Pipeline', full:'Pré-retrieval, busca vetorial filtrada, reranking, montagem do contexto e geração ancorada',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 9 (Packt)",
  tipo:'livro', apps:['dados','serving'],
  summary:`RAG é uma cadeia, não uma chamada: a consulta é expandida e vira filtro de metadados, a busca vetorial traz candidatos, um cross-encoder reordena, só os melhores trechos entram no prompt e o LLM responde citando-os. Na simulação, expandir e filtrar eleva o recall@5 de ${nf(SIM.acc.base[4]*100,0)}% para ${nf(SIM.acc.exp[4]*100,0)}%, e o rerank leva a ${nf(SIM.acc.rr[4]*100,0)}%.`,
  diaTitle:'consulta → expansão + self-query → busca vetorial filtrada → fusão e rerank → contexto → LLM',
  vb:'0 0 960 560',
  legend:['box','ten','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const chip = (x,y,w,t,n,o={})=>`<g ${D.dat({s:n,n,hot:o.hot||[n]})}><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${o.fill||'#fff'}" stroke="var(--bc)" stroke-width="1.1"/><text class="tm" x="${x+w/2}" y="${y+12.5}" text-anchor="middle" style="font-size:10px">${t}</text></g>`;
    const vecs = (x,y,n,seed)=>{ const r = U.rng(seed); return D.vec({x,y,len:8,cell:9,gap:1,dir:'h',vals:Array.from({length:8},()=>.15+.8*r()),s:n,n,frame:false,badge:false}); };
    let g = '';
    /* 1 · consulta */
    g += D.plate({x:18,y:18,w:200,h:250,label:'CONSULTA',tw:tw('CONSULTA'),s:0,n:0,hot:[0]});
    g += D.tokens({x:32,y:44,words:['“Sou Paul','Iusztin.','Escreva um','post sobre','sistemas','RAG.”'],w:172,h:22,gap:5,dir:'v',s:0,n:0});
    g += T(32,226,'x: texto livre, curto e ambíguo',0,{c:'t2',size:10});
    g += T(32,242,'E(x) ∈ ℝ'+D.sb('','','d')+': embedding do bi-encoder',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    /* 2-3 · pré-retrieval */
    g += D.plate({x:236,y:18,w:300,h:250,label:'PRÉ-RETRIEVAL',tw:tw('PRÉ-RETRIEVAL'),s:1,n:1,hot:[1,2]});
    g += D.box({x:252,y:40,w:116,h:40,t:'LLM',sub:'expansão',s:1,n:1,badge:false,fs:13,fs2:10});
    ['x','q₁','q₂','q₃'].forEach((q,i)=>{ const y = 96 + i * 22; g += T(252,y+8,q,1,{c:'tmb'}) + vecs(272,y,1,11+i); });
    g += T(252,190,'n variações ampliam o recall',1,{c:'t2',size:10});
    g += D.edge([[310,80],[310,92]],{s:1,n:1,flow:false});
    g += D.box({x:398,y:40,w:124,h:40,t:'LLM',sub:'self-query',s:2,n:2,badge:false,fs:13,fs2:10});
    g += `<g ${D.dat({s:2,n:2,hot:[2]})}><rect x="398" y="96" width="124" height="66" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/><text class="tm" x="406" y="114" style="font-size:10px">{ "author_full_name":</text><text class="tmb" x="414" y="132" style="font-size:10.5px">"Paul Iusztin" }</text><text class="tm" x="406" y="152" style="font-size:9.5px">→ filtro φ(d)</text></g>`;
    g += D.edge([[460,80],[460,96]],{s:2,n:2,flow:false});
    g += T(398,190,'a intenção vira estrutura:',2,{c:'t2',size:10}) + T(398,204,'autor, data, categoria',2,{c:'t2',size:10});
    g += T(252,236,'pré: melhora o que se pergunta',1,{c:'t1',size:10.5,hot:[1,2]}) + T(252,252,'antes de buscar',1,{c:'t1',size:10.5,hot:[1,2]});
    g += D.edge([[218,96],[236,96],[236,60],[252,60]],{s:1,n:1});
    g += D.edge([[218,150],[227,150],[227,30],[460,30],[460,40]],{s:2,n:2,dash:true});
    g += Bd(236,18,1);
    /* 4 · busca vetorial filtrada */
    g += D.plate({x:554,y:18,w:388,h:250,label:'BUSCA VETORIAL FILTRADA',tw:tw('BUSCA VETORIAL FILTRADA'),s:3,n:3,hot:[3]});
    g += T(570,46,'doc',3,{c:'tmb',size:10}) + T(606,46,'embedding E(d)',3,{c:'tmb',size:10}) + T(704,46,'autor',3,{c:'tmb',size:10}) + T(748,46,'cos(E(q), E(d))',3,{c:'tmb',size:10});
    const top = DOCS.filter(d=>d.au==='PI').sort((a,b)=>b.s-a.s).slice(0,3).map(d=>d.id);
    DOCS.forEach((d,i)=>{ const y = 54 + i * 19, keep = d.au === 'PI', hit = top.includes(d.id);
      if (hit) g += rc(562,y-1,372,17,3,'var(--bc)',.12);
      g += T(570,y+12,d.id,3,{c:hit?'tmb':'tm',size:10}) + vecs(600,y+3,3,100+i);
      g += T(712,y+12,d.au,3,{a:'middle',c:keep?'tmb':'t2',size:10});
      g += rc(748,y+3,d.s*130,10,3,keep?'var(--bc)':'#c7ced6',keep?.85:.7);
      g += T(748+d.s*130+5,y+12,nf(d.s,2),3,{size:9.5,c:keep?'tm':'t2'});
      if (!keep) g += ln(566,y+8,930,y+8,3,{col:'#c2416b',dash:'4 3',hot:[3]}); });
    g += T(570,256,'φ: autor = PI corta d2, d5 (parecidos, outro autor) · top-3 por consulta',3,{c:'t2',size:9.5});
    g += D.edge([[536,96],[554,96]],{s:3,n:3});
    g += Bd(554,18,3);
    /* 5-6 · fusão e rerank */
    g += D.plate({x:18,y:292,w:300,h:250,label:'FUSÃO E RERANK',tw:tw('FUSÃO E RERANK'),s:4,n:4,hot:[4,5]});
    g += T(32,320,'C = ∪ top-k(q) sem duplicatas',4,{c:'tmb',size:10.5});
    const C = ['d1','d3','d6','d8','d11'];
    C.forEach((id,i)=>{ g += chip(32+i*55,330,48,id,4); });
    g += T(32,366,'d8, d11 vieram das variações q₂, q₃',4,{c:'t2',size:10});
    g += D.box({x:32,y:378,w:272,h:36,t:'cross-encoder  [CLS] x [SEP] d',sub:'lê consulta e trecho juntos',s:5,n:5,badge:false,fs:12,fs2:9.5});
    const CE = [['d3',.91],['d1',.88],['d11',.63],['d6',.52],['d8',.30]];
    CE.forEach(([id,v],i)=>{ const y = 426 + i * 21, inK = i < 3;
      g += T(32,y+11,id,5,{c:inK?'tmb':'t2',size:10}) + rc(62,y+2,v*170,12,5,inK?'var(--bc)':'#c7ced6',inK?.85:.7) + T(62+v*170+6,y+12,nf(v,2),5,{size:9.5}); });
    g += ln(28,488,306,488,5,{dash:'3 3',col:'#5f6b78',hot:[5]}) + T(304,484,'K = 3',5,{a:'end',c:'tmb',size:10});
    g += D.edge([[748,268],[748,280],[168,280],[168,292]],{s:4,n:4});
    g += Bd(18,292,4);
    /* 7 · contexto */
    g += D.plate({x:336,y:292,w:300,h:250,label:'MONTAGEM DO CONTEXTO',tw:tw('MONTAGEM DO CONTEXTO'),s:6,n:6,hot:[6]});
    const seg = [['sistema: responda só com o contexto e cite [n]','#5f6b78',.18],['[1] d3 · trecho sobre RAG avançado','var(--bc)',.22],['[2] d1 · trecho sobre retrieval','var(--bc)',.22],['[3] d11 · trecho sobre LinkedIn','var(--bc)',.22],['pergunta x','#2f6db5',.18]];
    seg.forEach(([t,c,o],i)=>{ const y = 318 + i * 34; g += rc(352,y,268,28,6,c,o) + T(360,y+18,t,6,{c:'t1',size:10.5}); });
    g += T(352,496,'Σ |trechos| ≤ orçamento de tokens do prompt',6,{c:'t2',size:10});
    g += T(352,512,'ordem e ids permitem citar a fonte',6,{c:'t2',size:10});
    g += D.edge([[318,450],[336,450]],{s:6,n:6});
    g += Bd(336,292,6);
    /* 8 · geração */
    g += D.plate({x:654,y:292,w:288,h:250,label:'GERAÇÃO ANCORADA',tw:tw('GERAÇÃO ANCORADA'),s:7,n:7,hot:[7]});
    g += D.box({x:672,y:318,w:252,h:48,t:'LLM',sub:'p(y | x, contexto) token a token',s:7,n:7,badge:false,c:'dark',fs:15,fs2:10});
    g += D.tokens({x:672,y:386,words:['RAG une busca','e geração [1],'],w:122,h:22,gap:6,s:7,n:7}) + D.tokens({x:672,y:414,words:['citando as','fontes [2]'],w:122,h:22,gap:6,s:7,n:7});
    g += T(672,462,'resposta apoiada em trechos recuperados;',7,{c:'t2',size:10}) + T(672,476,'a qualidade depende de toda a cadeia acima',7,{c:'t2',size:10});
    g += T(672,500,'medir: fidelidade ao contexto, relevância,',7,{c:'t2',size:10}) + T(672,514,'recall do retrieval (cap. 7 do livro)',7,{c:'t2',size:10});
    g += D.edge([[636,342],[672,342]],{s:7,n:7});
    g += Bd(654,292,7);
    return g;
  },
  steps:[
    {t:'Consulta', d:'$x \\mapsto E(x)$', cap:`Tudo começa com o texto do usuário, quase sempre curto e ambíguo. No exemplo do livro (LLM Twin), o usuário se apresenta e pede um post sobre sistemas RAG. Um <b>bi-encoder</b> E(·) transforma consultas e trechos em vetores do mesmo espaço, para que a proximidade geométrica aproxime significado.`,
      sym:[['x','consulta do usuário'],['E(\\cdot)','modelo de embedding (bi-encoder)'],['d','dimensão do embedding']]},
    {t:'Expansão', d:'$Q=\\{x,q_1,\\dots,q_n\\}$', cap:`Uma pergunta é uma única amostra da intenção. A <b>query expansion</b> pede ao LLM n reformulações; cada uma busca por conta própria, e um documento perdido por uma formulação pode ser achado por outra. Ganha-se <b>recall</b> ao custo de n buscas e uma chamada de LLM a mais.`,
      sym:[['q_i','i-ésima reformulação gerada pelo LLM'],['n','número de variações']]},
    {t:'Self-query', d:'$\\varphi(d)=\\mathbb{1}[\\mathrm{autor}(d)=a(x)]$', cap:`A consulta também carrega <b>estrutura</b>: aqui, o autor. O self-querying usa o LLM para extrair metadados (no livro, o nome completo do autor) e transformá-los num filtro φ aplicado junto com a busca vetorial, em vez de confiar só na similaridade semântica.`,
      sym:[['a(x)','metadado extraído da consulta'],['\\varphi(d)','filtro: 1 se o documento passa']]},
    {t:'Busca filtrada', d:'$\\mathrm{top}\\text{-}k\\ \\cos(E(q),E(d))$', cap:`Para cada consulta, o banco vetorial devolve os k trechos de maior <b>similaridade de cosseno</b> entre os que passam no filtro. No diagrama, d2 e d5 são parecidos com a pergunta mas de outro autor e saem; ficam d1, d3 e d6. Na prática a busca é aproximada (índices como HNSW), não uma varredura completa.`,
      sym:[['\\cos(u,v)','u·v / (‖u‖‖v‖)'],['k','candidatos por consulta']], ex:'\\cos=0{,}82\\ (d_1),\\ 0{,}74\\ (d_3),\\ 0{,}69\\ (d_6)'},
    {t:'Fusão', d:'$C=\\bigcup_q S_k(q)$', cap:`Os resultados das n + 1 consultas são unidos sem duplicatas. A expansão trouxe d8 e d11, que a consulta original não alcançava. O conjunto C é maior e mais completo, mas também mais ruidoso: é a hora de ganhar <b>precisão</b>.`,
      sym:[['C','conjunto de candidatos'],['S_k(q)','top-k da consulta q']]},
    {t:'Rerank', d:'$s_{CE}(x,d)$', cap:`O bi-encoder compara vetores calculados separadamente; o <b>cross-encoder</b> lê consulta e trecho juntos ([CLS] x [SEP] d) e dá uma nota de relevância mais fina, só que cara demais para o corpus inteiro, por isso roda só sobre C. A nova ordem põe d3 na frente e d11 acima de d6; ficam os K = 3 melhores.`,
      sym:[['s_{CE}','nota do cross-encoder'],['K','trechos que entram no prompt']], ex:'s_{CE}:\\ d_3=0{,}91,\\ d_1=0{,}88,\\ d_{11}=0{,}63'},
    {t:'Contexto', d:'$\\sum|d_j|\\le B$', cap:`Os trechos escolhidos são numerados e empacotados no prompt com a instrução de sistema (responder só com o contexto e citar) e a pergunta, respeitando o <b>orçamento de tokens</b>. A numeração é o que permite citar a fonte e auditar a resposta.`,
      sym:[['B','orçamento de tokens do contexto'],['|d_j|','tamanho do trecho j em tokens']]},
    {t:'Geração', d:'$p(y\\mid x,C_K)$', cap:`O LLM gera a resposta token a token <b>condicionado</b> ao contexto recuperado. A resposta só é tão boa quanto a cadeia anterior: um trecho relevante perdido no retrieval não volta na geração. Por isso o livro avalia retrieval e geração separadamente (cap. 7).`,
      sym:[['y_t','t-ésimo token da resposta'],['C_K','contexto com os K trechos']], ms:5200}
  ],
  fm:[
    {n:0, tex:'e_x=E(x)\\in\\mathbb{R}^{d},\\quad \\|e_x\\|=1', lbl:'embedding da consulta (bi-encoder)'},
    {n:1, tex:'Q=\\{x,\\,q_1,\\dots,q_n\\},\\quad q_i\\sim \\mathrm{LLM}(\\cdot\\mid \\text{expandir},\\,x)', lbl:'query expansion'},
    {n:2, tex:'\\varphi(d)=\\mathbb{1}\\big[\\mathrm{meta}(d)=a(x)\\big],\\quad a(x)=\\mathrm{LLM}_{extrair}(x)', lbl:'self-querying: filtro de metadados'},
    {n:3, tex:'S_k(q)=\\underset{d:\\,\\varphi(d)=1}{\\mathrm{top}\\text{-}k}\\ \\frac{E(q)\\cdot E(d)}{\\|E(q)\\|\\,\\|E(d)\\|}', lbl:'busca vetorial filtrada'},
    {n:4, tex:'C=\\bigcup_{q\\in Q} S_k(q)', lbl:'fusão sem duplicatas'},
    {n:5, tex:'C_K=\\underset{d\\in C}{\\mathrm{top}\\text{-}K}\\ s_{CE}(x,d),\\quad s_{CE}=w^{\\top}h_{[CLS]}([x;d])', lbl:'rerank com cross-encoder'},
    {n:6, tex:'\\mathrm{prompt}=[\\,\\text{sistema};\\ d_{(1)},\\dots,d_{(K)};\\ x\\,],\\quad \\textstyle\\sum_j|d_{(j)}|\\le B', lbl:'montagem do contexto'},
    {n:7, tex:'p(y\\mid x,C_K)=\\prod_{t} p_\\theta(y_t\\mid y_{<t},x,C_K)', lbl:'geração ancorada'},
    {n:3, tex:'\\mathrm{recall@}k=\\frac{|S_k\\cap R|}{|R|},\\quad \\mathrm{precisão@}K=\\frac{|C_K\\cap R|}{K}', lbl:'como medir o retrieval (R = relevantes)', hot:[3,4,5]}
  ],
  charts:[
    {name:'Recall@k', prov:'sim', note:`<b>Simulação didática</b> com embeddings sintéticos: ${SIM.NQ} consultas, 400 documentos, 8 relevantes por consulta e 30 “parecidos de outro autor”. Recall@k médio de quatro variantes: só a consulta; com filtro de autor; com filtro e 3 variações (máximo de similaridade); e com rerank dos 20 primeiros por uma nota menos ruidosa (o cross-encoder). Os níveis dependem dos parâmetros; a ordem entre as variantes é o que importa.`,
      fn: api => { const ks = Array.from({length:20},(_,i)=>i+1), A = SIM.acc;
        return DL.C.lines({series:[
          {name:'só a consulta', pts:ks.map(k=>[k, A.base[k-1]*100]), col:DL.SER[5], w:2, dash:[5,4]},
          {name:'+ filtro (self-query)', pts:ks.map(k=>[k, A.filt[k-1]*100]), col:DL.SER[0], w:2},
          {name:'+ expansão', pts:ks.map(k=>[k, A.exp[k-1]*100]), col:DL.SER[2], w:2.2},
          {name:'+ rerank', pts:ks.map(k=>[k, A.rr[k-1]*100]), col:DL.SER[1], w:2.6}],
          xmin:1, xmax:20, ymin:0, ymax:100, xt:[1,5,10,15,20], xl:'k (trechos recuperados)', yl:'recall@k', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', marks:[{x:3, label:'K = 3'}]})(api); }},
    {name:'Precisão do contexto', prov:'sim', note:`<b>Simulação didática</b>, mesmas consultas: fração de trechos relevantes entre os K que entram no prompt, sem e com rerank (ambos com filtro e expansão). O rerank vale mais quando K é pequeno, que é justamente quando cada trecho do prompt custa caro.`,
      fn: api => DL.C.bars({cats:[1,2,3,4,5,6,7,8,9,10].map(K=>'K='+K), series:[{name:'sem rerank', vals:SIM.prec.exp.map(v=>v*100), col:'#b9c3ce'},{name:'com rerank', vals:SIM.prec.rr.map(v=>v*100), col:DL.SER[1]}],
        horiz:false, dec:0, unit:'%', max:100, catHead:'Trechos no prompt', yl:'precisão@K', thick:12})(api)}
  ],
  cards:{
    oque:'O pipeline de inferência do RAG do livro: técnicas de pré-retrieval (query expansion e self-querying), busca vetorial filtrada, pós-retrieval (reranking), montagem do prompt e geração pelo LLM, servido como uma API.',
    intuicao:'Cada etapa ataca um erro diferente: a expansão combate a pergunta mal formulada (recall), o filtro combate o “parecido mas errado” (estrutura), o rerank combate o ruído (precisão) e o orçamento de contexto combate o custo e a diluição da atenção.',
    quando:'Sempre que a resposta depende de conhecimento privado, recente ou extenso demais para o prompt e precisa ser auditável. É a camada de inferência que consome o que o RAG Feature Pipeline indexou.',
    limite:'Cada chamada extra de LLM (expansão, self-query) soma latência e custo; o filtro errado zera o recall; o cross-encoder é caro e limita o número de candidatos; trechos mal cortados na indexação não são salvos pelo rerank.',
    custo:'Latência ≈ expansão + self-query (LLM) + n buscas ANN + rerank de |C| pares + geração. As chamadas de pré-retrieval podem rodar em paralelo; o rerank cresce linearmente com o número de candidatos.'
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 9: RAG Inference Pipeline. Packt."},
    {k:'paper', t:'Lewis, P. et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS 2020. arXiv:2005.11401.', u:'https://arxiv.org/abs/2005.11401'},
    {k:'read', t:'Nogueira, R.; Cho, K. (2019). Passage Re-ranking with BERT. arXiv:1901.04085.', u:'https://arxiv.org/abs/1901.04085'},
    {k:'read', t:'Malkov, Y. A.; Yashunin, D. A. (2018). Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs. IEEE TPAMI. arXiv:1603.09320.', u:'https://arxiv.org/abs/1603.09320'},
    {k:'soft', t:'Repositório do livro: LLM Engineers Handbook (código do LLM Twin).', u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[['llmhb','Cap. 9 — RAG Inference Pipeline'],['aips','Busca híbrida, vetores densos e reranking'],['iir','Avaliação de recuperação: precisão e recall']],
  flow:'rag_inference'
});
})();
