/* Engines de inferência e métricas de latência — architecture_ai.html, T('serving_engine').
   Mecanismo: batching contínuo (Orca), KV cache paginado (vLLM/PagedAttention), prefill × decode,
   TTFT/TPOT. Exemplo do livro: TwinLlama-3.1-8B no container TGI, ml.g5.2xlarge (1 GPU A10G de 24 GB). */
(function(){
const TP = b => b/(1+b/28)/24;                       /* throughput relativo (curva ilustrativa da página) */
const TT = b => .2+.8*Math.pow(b/128,1.3);           /* TPOT relativo (idem) */
const BS = [1,2,4,8,16,32,64,128];
/* slots do lote × iterações: .95 prefill, .5 decode, .06 vazio */
const SL = [[.95,.5,.5,.5,.5,.5,.5,.5],[.95,.5,.5,.95,.5,.5,.5,.5],[.06,.95,.5,.5,.5,.5,.5,.5],[.06,.06,.06,.95,.5,.5,.5,.5]];
/* blocos físicos do KV cache: 0 livre, 1..4 sequência dona do bloco */
const KV = [[1,1,3,0,2,4,1,0,3,3,2,0,1,4,0],[2,0,1,3,4,0,2,1,0,3,1,4,0,2,3],[0,3,2,1,0,1,4,0,2,0,3,1,2,0,4],[4,1,0,2,3,0,0,3,1,2,0,0,4,1,0]];
const KO = [.06,.92,.7,.5,.32];

DL.model({
  id:'serving_engine', name:'Engine de inferência', full:'vLLM · TGI · TensorRT-LLM: prefill, decode, TTFT e TPOT', year:2023,
  authors:'Woosuk Kwon et al. (vLLM) · Iusztin & Labonne', venue:'SOSP 2023 · LLM Engineer’s Handbook (2024)',
  fam:'inf', tipo:'gen', apps:['nlp'],
  summary:'Um servidor de LLM tem duas fases com gargalos opostos: o prefill lê o prompt de uma vez e é limitado por computação (TTFT); o decode gera token a token e é limitado pela banda de memória (TPOT).',
  diaTitle:'engine de serving: fila, batching contínuo, prefill, KV cache paginado e decode',
  vb:'0 0 960 480',
  legend:['box','edge','ten'],
  diagram: D => {
    const BW = (150-7*3)/8;
    let bars = '', curve = '';
    BS.forEach((b,i)=>{ const h = Math.max(1, 70*TP(b)), x = 684+i*(BW+3);
      bars += `<rect class="gr" x="${x.toFixed(1)}" y="${(360-h).toFixed(1)}" width="${BW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".8" ${D.dat({s:5,n:5,style:`transition-delay:${i*55}ms`})}/>`;
      bars += D.txt((x+BW/2).toFixed(1), 374, String(b), {c:'tm', size:10, s:5, n:5});
      curve += (i?' L':'M')+(x+BW/2).toFixed(1)+' '+(360-70*TT(b)).toFixed(1); });
    return `
    <!-- CLIENTES E LIMITES -->
    ${D.plate({x:14,y:40,w:162,h:416,label:'FILA HTTP',s:0,n:0,hot:[0]})}
    ${D.tokens({x:26,y:58,dir:'v',words:['R1 · 1 800 tok','R2 · 420 tok','R3 · 3 000 tok','R4 · 950 tok'],w:138,h:22,gap:6,s:0,n:0})}
    ${D.edge([[95,164],[95,180]],{s:0,n:0})}
    ${D.box({x:26,y:180,w:138,h:48,t:'Router TGI',sub:'HTTP · SSE',s:0,n:0})}
    ${D.box({x:26,y:256,w:138,h:184,t:'',c:'soft',s:0,n:0,badge:false})}
        ${D.txt(95,282,'TwinLlama-3.1-8B',{c:'t1',size:12.5,s:0,n:0,hot:[0]})}
    ${D.txt(95,312,'MAX_INPUT_TOKENS',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(95,329,'3 072',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(95,358,'MAX_TOTAL_TOKENS',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(95,375,'4 096',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(95,404,'MAX_BATCH_TOTAL',{c:'tm',size:10.5,s:0,n:0})}
    ${D.txt(95,421,'16 384',{c:'tmb',s:0,n:0,hot:[0,1]})}
    <!-- SCHEDULER -->
    ${D.txt(268,62,'SLOTS DO LOTE',{c:'tk',size:10.5,s:1,n:1})}
    ${D.grid({x:214,y:74,rows:4,cols:8,cell:13,gap:2,vals:SL,opf:v=>v,s:1,n:1})}
    ${['R1','R2→R5','R3','R4'].map((t,i)=>D.txt(208,84+i*15,t,{c:'tm',a:'end',size:10,s:1,n:1})).join('')}
    ${D.txt(273,150,'iterações →',{c:'tm',size:10.5,s:1,n:1})}
    ${D.edge([[164,204],[196,204]],{s:1,n:1})}
    ${D.box({x:196,y:180,w:138,h:48,t:'Scheduler',sub:'batching contínuo',s:1,n:1})}
    ${D.txt(265,254,'tokens no lote',{c:'t2',s:1,n:1})}
    <rect x="202" y="264" width="126" height="14" rx="3" fill="none" stroke="#7d8b9b" stroke-width="1" ${D.dat({s:1,n:1,hot:[]})}/>
    <rect class="grx" x="203" y="265" width="85" height="12" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:1,n:1})}/>
    ${D.txt(265,296,'11 200 / 16 384',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.tokens({x:202,y:316,words:['R6','R7','R8'],w:38,h:22,gap:6,mask:[0,1,2],s:1,n:1})}
    ${D.txt(265,358,'aguardam vaga',{c:'tm',size:10.5,s:1,n:1})}
    <!-- GPU -->
    ${D.plate({x:344,y:40,w:304,h:416,label:'GPU A10G · 24 GB',s:2,n:2,hot:[2,3,4]})}
    ${D.tensor({x:372,y:78,w:206,h:34,d:14,slices:8,s:2,n:2,hot:[2,4]})}
    ${D.txt(475,100,'pesos BF16 · 16 GB',{c:'t1',size:12.5,s:2,n:2,hot:[2,4]})}
    ${D.edge([[420,112],[420,180]],{s:2,n:2,dash:true,label:'lê pesos',lx:426,ly:150,la:'start'})}
    ${D.edge([[576,112],[576,180]],{s:4,n:4,dash:true,label:'16 GB / passo',lx:570,ly:150,la:'end'})}
    ${D.edge([[334,204],[356,204]],{s:2,n:2})}
    ${D.box({x:356,y:180,w:128,h:48,t:'Prefill',sub:'compute-bound',s:2,n:2})}
    ${D.edge([[484,204],[512,204]],{s:4,n:4})}
    ${D.box({x:512,y:180,w:128,h:48,t:'Decode',sub:'memory-bound',s:4,n:4})}
    ${D.edge([[420,228],[420,296]],{s:3,n:3,label:'grava K, V',lx:426,ly:266,la:'start'})}
    ${D.edge([[566,296],[566,228]],{s:4,n:4,label:'lê K, V',lx:560,ly:266,la:'end'})}
    ${D.edge([[590,228],[590,296]],{s:4,n:4,flow:false})}
    ${D.grid({x:360,y:300,rows:4,cols:15,cell:14,gap:3,vals:KV,opf:v=>KO[v],s:3,n:3})}
    ${D.txt(486,388,'KV CACHE PAGINADO',{c:'tk',size:10.5,s:3,n:3,hot:[3]})}
    ${D.txt(486,407,'blocos de 16 tokens · 128 KiB/token',{c:'tm',size:10.5,s:3,n:3,hot:[3]})}
    ${D.txt(486,425,'tabela: R1 → blocos 0, 1, 6, 12',{c:'tm',size:10.5,s:3,n:3})}
    ${D.txt(486,443,'16 384 tok × 128 KiB = 2 GiB',{c:'tm',size:10.5,s:3,n:3})}
    <!-- STREAM DO CLIENTE -->
    ${D.txt(668,62,'STREAM DE R1 NO CLIENTE',{c:'tk',a:'start',size:10.5,s:2,n:2})}
    ${D.brace({x1:668,x2:756,y:108,up:true,label:'0,35 s',s:2,n:2})}
    ${D.box({x:668,y:114,w:88,h:26,t:'TTFT',c:'gold',fs:12.5,s:2,n:2,badge:false})}
    ${D.tokens({x:762,y:114,words:['O','SLA','é','99%','4 s'],w:30,h:26,gap:5,s:4,n:4})}
    ${D.brace({x1:797,x2:827,y:108,up:true,label:'TPOT 30 ms',s:4,n:4})}
    ${D.edge([[668,150],[936,150]],{s:4,n:4,hot:[],flow:false})}
    ${D.txt(944,154,'t',{c:'tx',a:'start',s:4,n:4})}
    ${D.edge([[640,204],[917,204],[917,140]],{s:4,n:4,label:'stream SSE',lx:780,ly:198})}
    ${D.txt(668,180,'T(n) = TTFT + (n − 1) · TPOT',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    <!-- MÉTRICAS -->
    ${D.box({x:668,y:248,w:276,h:192,t:'',c:'soft',s:5,n:5,badge:false})}
    ${D.txt(680,272,'THROUGHPUT × LOTE B',{c:'tk',a:'start',size:10.5,s:5,n:5})}
    ${bars}
    ${D.curve(curve,{s:5,n:5,c:'dash'})}
    ${D.txt(772,396,'barras: tokens/s · linha: TPOT',{c:'tm',size:10,s:5,n:5})}
    ${D.txt(890,306,'B = 32',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(890,326,'TPOT 45 ms',{c:'tm',size:10.5,s:5,n:5})}
    ${D.txt(890,344,'≈ 711 tok/s',{c:'tm',size:10.5,s:5,n:5})}
    ${D.txt(806,424,'SLOs separados: TTFT p95 e TPOT p95',{c:'t2',size:11,s:5,n:5,hot:[5]})}
    `;
  },
  onStep:(k,svg)=>{ /* partículas ainda sem posição ficariam em (0,0) e puxariam a câmera */
    svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); });
  },
  steps:[
    {t:'Requisições', d:'limites do contêiner', cap:'Prompts de tamanhos muito diferentes chegam ao contêiner TGI (Text Generation Inference) no SageMaker, que serve o TwinLlama-3.1-8B. Cada requisição tem limite: 3 072 tokens de entrada e 4 096 no total.',
      ex:'n_{\\text{in}}=1\\,800\\;\\Rightarrow\\;n_{\\text{out}}\\le 4\\,096-1\\,800=2\\,296'},
    {t:'Batching contínuo', d:'$\\sum_i(p_i+g_i)\\le 16\\,384$', cap:'O scheduler remonta o lote a cada iteração (batching contínuo, do sistema Orca): quando R2 termina, R5 entra no slot na hora. A admissão respeita o orçamento de tokens do lote, 16 384.',
      ex:'11\\,200\\,/\\,16\\,384\\approx 68\\%\\text{ do orçamento em uso}'},
    {t:'Prefill', d:'TTFT, limitado por FLOPs', cap:'O prefill processa o prompt inteiro em paralelo, como uma grande multiplicação de matrizes, e domina o TTFT (time to first token). Custa cerca de 2 FLOPs por parâmetro por token do prompt.',
      ex:'2\\times 8\\cdot10^{9}\\times 1\\,800\\approx 2{,}9\\cdot10^{13}\\text{ FLOPs}'},
    {t:'KV cache paginado', d:'blocos de 16 tokens', cap:'Cada token guarda chaves e valores (K, V) de todas as camadas: no Llama 3.1 8B são 128 KiB por token. O PagedAttention, do vLLM, aloca essa memória em blocos fixos, como páginas de memória virtual.',
      ex:'2\\cdot 32\\cdot 8\\cdot 128\\cdot 2\\,\\text{B}=128\\text{ KiB por token}'},
    {t:'Decode', d:'TPOT, limitado por banda', cap:'No decode, cada passo gera um token por sequência e relê os 16 GB de pesos e o KV cache: o gargalo é a banda de memória, não a computação. Esse tempo por passo é o TPOT (time per output token).',
      ex:'\\text{TPOT}\\gtrsim \\tfrac{16\\text{ GB}}{600\\text{ GB/s}}\\approx 27\\text{ ms}'},
    {t:'Latência × throughput', d:'$T(n)=\\text{TTFT}+(n-1)\\,\\text{TPOT}$', cap:'Uma resposta de n tokens leva TTFT + (n − 1) × TPOT. Lotes maiores elevam o throughput agregado, mas pioram o TPOT de cada usuário: o SLA (acordo de nível de serviço) escolhe o ponto de operação.',
      ex:'T(256)=0{,}35+255\\times 0{,}03\\approx 8{,}0\\text{ s}', ms:5200}
  ],
  fm:[
    {n:0, tex:'n_{\\text{in}}\\le 3\\,072,\\qquad n_{\\text{in}}+n_{\\text{out}}\\le 4\\,096', lbl:'limites por requisição (MAX_INPUT e MAX_TOTAL_TOKENS)'},
    {n:1, tex:'\\sum_{i\\in\\mathcal{B}}\\big(p_i+g_i\\big)\\le 16\\,384', lbl:'orçamento do lote: prompt + gerados'},
    {n:2, tex:'\\mathrm{TTFT}\\approx t_{\\text{fila}}+\\frac{2\\,P\\,n_{\\text{in}}}{\\text{FLOP/s}}', lbl:'prefill: limitado por computação'},
    {n:3, tex:'M_{KV}=2\\,L\\,n_{kv}\\,d_h\\,b\\cdot n_{\\text{tok}}', lbl:'memória do KV cache (K e V em cada camada)'},
    {n:4, tex:'\\mathrm{TPOT}\\gtrsim\\frac{\\text{bytes de pesos}+\\text{bytes de KV}}{\\text{banda de memória}}', lbl:'decode: limitado por banda'},
    {n:5, tex:'T(n)=\\mathrm{TTFT}+(n-1)\\cdot\\mathrm{TPOT}', lbl:'latência fim a fim'},
    {n:5, tex:'\\text{tokens/s}=\\frac{\\sum_i n_i}{\\Delta t}\\approx\\frac{B}{\\mathrm{TPOT}(B)}', lbl:'throughput agregado'}
  ],
  charts:[
    {name:'Latência × throughput', prov:'sim', note:'Curvas ilustrativas, não medidas: throughput relativo ∝ B/(1 + B/28) e TPOT relativo = 0,2 + 0,8·(B/128)^1,3. O throughput satura enquanto o TPOT de cada usuário piora, e o SLA define o ponto de operação.',
      fn: api => { const xs = Array.from({length:64},(_,i)=>Math.pow(128, i/63));
        return DL.C.lines({xmin:1, xmax:128, ymin:0, ymax:1.15, xlog:true, xt:[1,2,4,8,16,32,64,128], xf:v=>String(Math.round(v)), yt:[0,.25,.5,.75,1], xl:'lote B (sequências simultâneas)', yl:'valor relativo', endLabels:false, legend:true,
          series:[{name:'throughput', pts:xs.map(b=>[b, TP(b)]), ldy:12},{name:'TPOT', pts:xs.map(b=>[b, TT(b)]), dash:[6,4], col:DL.SER[1], ldy:-8}],
          marks:[{x:32, label:'B = 32'}], dur:2200})(api); }},
    {name:'Memória do KV cache', prov:'calc', note:'Llama 3.1 8B: 32 camadas, 8 cabeças KV de dimensão 128, BF16, logo 2·32·8·128·2 B = 128 KiB por token. Pesos de 8,03 bilhões de parâmetros ocupam ≈ 16 GB; o que sobra dos 24 GB da A10G limita os tokens no lote.',
      fn: api => { const KiB = 131072, Ns = Array.from({length:65},(_,i)=>i*1024);
        return DL.C.lines({xmin:0, xmax:65536, ymin:0, ymax:10, xl:'tokens no lote (prompt + gerados)', yl:'GiB', xt:[0,16384,32768,49152,65536], xf:v=>v?api.nf(v/1024,0)+'k':'0', yt:[0,2,4,6,8,10], tf:v=>api.nf(v,2)+' GiB', endLabels:true,
          series:[{name:'KV cache', pts:Ns.map(n=>[n, n*KiB/Math.pow(2,30)])},{name:'livre na GPU', pts:[[0,(24e9-16.06e9)/Math.pow(2,30)],[65536,(24e9-16.06e9)/Math.pow(2,30)]], dash:[5,4], col:DL.SER[5]}],
          marks:[{x:16384, label:'16 384 → 2 GiB'}]})(api); }}
  ],
  cards:{
    oque:'Servidor de inferência (vLLM, TGI, TensorRT-LLM) que junta batching contínuo, KV cache paginado, kernels otimizados e quantização, e mede a latência em duas fases: prefill (TTFT) e decode (TPOT).',
    intuicao:'Ler o prompt é fotocopiar um livro inteiro de uma vez: muita conta, pouco tempo. Responder é ditar letra por letra, buscando o livro todo na memória a cada letra.',
    quando:'Sempre que um LLM é servido a vários usuários: APIs de chat, RAG, agentes. A escolha do engine e dos limites (tokens por lote, quantização) define custo por token e SLA.',
    limite:'Lotes grandes elevam o throughput e pioram a latência individual; prompts longos de RAG inflam o TTFT; a memória do KV cache limita a concorrência.',
    custo:'Prefill ≈ 2·P·n FLOPs; decode lê ≈ 2·P bytes (BF16) por passo; KV cache = 2·L·n_kv·d_h·b bytes por token.'
  },
  refs:[
    {k:'paper', t:'Kwon, W.; Li, Z.; Zhuang, S.; Sheng, Y.; Zheng, L.; Yu, C. H.; Gonzalez, J. E.; Zhang, H.; Stoica, I. (2023). Efficient memory management for large language model serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'paper', t:'Yu, G.-I.; Jeong, J. S.; Kim, G.-W.; Kim, S.; Chun, B.-G. (2022). Orca: a distributed serving system for transformer-based generative models. OSDI 2022.', u:'https://www.usenix.org/conference/osdi22/presentation/yu'},
    {k:'read', t:'Iusztin, P.; Labonne, M. (2024). LLM Engineer’s Handbook. Packt (caps. 8 e 10).', u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'vLLM documentation.', u:'https://docs.vllm.ai/'},
    {k:'soft', t:'Hugging Face Text Generation Inference (TGI).', u:'https://huggingface.co/docs/text-generation-inference'},
    {k:'soft', t:'NVIDIA TensorRT-LLM.', u:'https://github.com/NVIDIA/TensorRT-LLM'}
  ],
  books:[]
});
})();
