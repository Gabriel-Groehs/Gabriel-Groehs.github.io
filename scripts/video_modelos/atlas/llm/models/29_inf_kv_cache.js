/* KV cache — Shazeer (2019) MQA; Ainslie et al. (2023) GQA; números do Llama 3.1 8B (32 camadas, 8 cabeças K/V, d_h = 128, FP16). */
(function(){
const rv = (i,j,s)=>.18+.72*(((i*7+j*13+s*5)%11)/10);
const SC = [0.4,1.1,0.2,1.6,0.9,2.3];
const EX = SC.map(Math.exp), SE = EX.reduce((a,b)=>a+b,0), AW = EX.map(v=>v/SE);
/* arestas com partículas já posicionadas no início do traço (a câmera mede o bbox antes da animação) */
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'kv_cache', name:'KV cache', full:'Memória da atenção: K e V por camada, GQA e orçamento de HBM', year:2019,
  authors:'Noam Shazeer (MQA) · Joshua Ainslie et al. (GQA)', venue:'arXiv:1911.02150 · EMNLP 2023',
  fam:'inf', tipo:'gen', apps:['nlp','gen'],
  summary:'Na geração, as chaves e os valores dos tokens anteriores não mudam. Guardá-los por camada poupa recomputar o prefixo a cada token, mas cria a maior conta de memória da inferência.',
  diaTitle:'cache de K e V por camada, atenção do token novo e GQA',
  vb:'0 0 960 560',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    /* GQA: 8 grupos de 4 cabeças de consulta → 8 cabeças K/V */
    let gqa = '';
    for (let g=0; g<8; g++){
      const gx = 340 + g*35, cx = gx + 16.25;
      gqa += D.grid({x:gx, y:398, rows:1, cols:4, cell:7, gap:1.5, s:4, n:4, vals:(i,j)=>.35+.15*j, frame:false, badge:false});
      gqa += E([[cx,409],[cx,436]], {s:4, n:4, flow:false});
      gqa += D.grid({x:cx-7, y:438, rows:1, cols:1, cell:14, s:4, n:4, vals:()=>.85, badge:g===0?undefined:false});
    }
    const bx0 = 712, gbp = 2.9;
    return `
    ${D.plate({x:16,y:30,w:402,h:290,label:'PREFILL E DECODE · UMA CAMADA',s:0,n:0,hot:[0,1]})}
    ${D.plate({x:426,y:30,w:518,h:290,label:'ATENÇÃO DO TOKEN NOVO',s:2,n:2,hot:[2]})}
    <!-- prompt e projeções -->
    ${D.txt(69,60,'prompt',{c:'tk',s:0,n:0})}
    ${D.tokens({id:'tkP',x:30,y:70,words:['O','modelo','foi','treinado','com'],w:78,h:24,gap:8,dir:'v',s:0,n:0})}
    ${D.brace({y1:70,y2:222,x:111,s:0,n:0})}
    ${E([[128,146],[142,146]],{s:0,n:0,flow:false})}
    ${D.box({x:142,y:111,w:98,h:70,t:sb('W','K')+' , '+sb('W','V'),sub:'projeções',m:true,fs:17,s:0,n:0})}
    ${D.txt(191,98,'X: 5 × 4096',{c:'tm',s:0,n:0,hot:[0]})}
    ${E([[240,132],[260,132],[260,96],[278,96]],{s:0,n:0,label:'K',lx:268,ly:88})}
    ${E([[240,160],[260,160],[260,222],[278,222]],{s:0,n:0,label:'V',lx:268,ly:240})}
    ${D.grid({x:280,y:56,rows:5,cols:8,cell:14,gap:2,s:0,n:0,vals:(i,j)=>rv(i,j,1)})}
    ${D.grid({x:280,y:182,rows:5,cols:8,cell:14,gap:2,s:0,n:0,vals:(i,j)=>rv(i,j,4)})}
    <!-- token novo -->
    ${D.tokens({id:'tkN',x:30,y:248,words:['LoRA'],w:78,h:24,s:1,n:1})}
    ${D.txt(69,292,'token gerado x₆',{c:'t2',s:1,n:1,hot:[1]})}
    ${E([[108,260],[191,260],[191,183]],{s:1,n:1})}
    ${D.grid({x:280,y:138,rows:1,cols:8,cell:14,gap:2,s:1,n:1,vals:(i,j)=>rv(5,j,2)})}
    ${D.grid({x:280,y:264,rows:1,cols:8,cell:14,gap:2,s:1,n:1,vals:(i,j)=>rv(5,j,6),badge:false})}
    ${D.txt(412,149,sb('k','6'),{c:'tx',a:'start',s:1,n:1,hot:[1],size:15})}
    ${D.txt(412,275,sb('v','6'),{c:'tx',a:'start',s:1,n:1,hot:[1],size:15})}
    ${D.txt(343,170,'K cache · t × 1024',{c:'tmb',s:0,n:0,hot:[0,1]})}
    ${D.txt(343,298,'V cache · t × 1024',{c:'tmb',s:0,n:0,hot:[0,1]})}
    <!-- atenção do token novo -->
    ${D.grid({x:442,y:56,rows:1,cols:8,cell:12,gap:2,s:2,n:2,vals:(i,j)=>rv(6,j,3)})}
    ${D.txt(560,66,sb('q','6')+' = x₆'+sb('W','Q'),{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${E([[490,70],[490,88]],{s:2,n:2})}
    ${D.op({x:490,y:102,t:'×',s:2,n:2})}
    ${E([[408,102],[477,102]],{s:2,n:2,label:'Kᵀ',lx:448,ly:95})}
    ${E([[503,102],[520,102]],{s:2,n:2,flow:false})}
    ${D.bars({x:522,y:76,w:96,h:46,vals:SC,max:2.4,gap:3,s:2,n:2})}
    ${D.txt(570,140,'escores 1 × 6',{c:'tm',s:2,n:2,hot:[2]})}
    ${E([[620,102],[636,102]],{s:2,n:2,flow:false})}
    ${D.box({x:636,y:87,w:78,h:30,t:'softmax',fs:12.5,s:2,n:2,badge:false})}
    ${E([[714,102],[730,102]],{s:2,n:2,flow:false})}
    ${D.bars({x:732,y:76,w:96,h:46,vals:AW,max:.45,gap:3,s:2,n:2})}
    ${D.txt(780,140,'pesos a',{c:'tm',s:2,n:2,hot:[2]})}
    ${E([[830,102],[871,102]],{s:2,n:2,flow:false})}
    ${D.op({x:884,y:102,t:'×',s:2,n:2})}
    ${E([[408,228],[884,228],[884,115]],{s:2,n:2,label:'V',lx:650,ly:221})}
    ${E([[884,89],[884,70]],{s:2,n:2,flow:false})}
    ${D.grid({x:830,y:56,rows:1,cols:8,cell:12,gap:2,s:2,n:2,vals:(i,j)=>rv(7,j,8),frame:false,badge:false})}
    ${D.txt(822,66,sb('o','6'),{c:'tx',a:'end',s:2,n:2,hot:[2],size:15})}
    ${D.txt(686,180,'uma linha 1 × t por token, não a matriz t × t',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(686,200,'a = (0,06; 0,13; 0,05; 0,21; 0,11; 0,43)',{c:'tm',s:2,n:2,hot:[2]})}
    ${D.txt(686,268,'saída o₆ segue para a próxima camada',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- 32 camadas -->
    ${D.plate({x:16,y:352,w:292,h:192,label:'32 CAMADAS',s:3,n:3,hot:[3]})}
    ${D.maps({x:32,y:380,w:110,h:64,k:5,off:10,label:'K, V por camada',dims:'32 × t × 8 × 128',s:3,n:3})}
    ${D.txt(208,390,'2  (K e V)',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,410,'× 8 cabeças',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,430,'× 128 dims',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,450,'× 2 bytes',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,474,'= 4 KiB',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,500,'× 32 camadas',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(208,522,'= 128 KiB/token',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    <!-- GQA -->
    ${D.plate({x:324,y:352,w:302,h:192,label:'GQA · 4 CONSULTAS POR K/V',s:4,n:4,hot:[4]})}
    ${D.txt(475,388,'32 cabeças de consulta (q)',{c:'t2',s:4,n:4,hot:[4]})}
    ${gqa}
    ${D.txt(475,476,'8 cabeças K/V no cache',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(475,502,'MHA 32 → GQA 8 → MQA 1',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(475,524,'cache ÷ 4',{c:'tmb',s:4,n:4,hot:[4]})}
    <!-- HBM -->
    ${D.plate({x:642,y:352,w:302,h:192,label:'HBM · GPU DE 80 GB',s:5,n:5,hot:[5]})}
    ${D.txt(702,404,'GQA',{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    ${D.txt(702,450,'MHA',{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    ${D.box({x:bx0,y:385,w:80*gbp,h:28,c:'ghost',s:5,n:5,hot:[],badge:false,rx:4})}
    ${D.box({x:bx0,y:431,w:80*gbp,h:28,c:'ghost',s:5,n:5,hot:[],badge:false,rx:4})}
    ${D.box({x:bx0,y:385,w:16*gbp,h:28,c:'dark',t:'pesos',fs:11,s:5,n:5,hot:[],badge:false,rx:4})}
    ${D.box({x:bx0,y:431,w:16*gbp,h:28,c:'dark',t:'pesos',fs:11,s:5,n:5,hot:[],badge:false,rx:4})}
    <rect class="grx" x="${bx0+16*gbp}" y="385" width="${(8.6*gbp).toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5})}/>
    <rect class="grx" x="${bx0+16*gbp}" y="431" width="${(34.4*gbp).toFixed(1)}" height="28" rx="3" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5})}/>
    ${D.txt(bx0+24.6*gbp+6,404,'KV 8,6 GB',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(bx0+50.4*gbp+6,450,'KV 34,4 GB',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(bx0,478,'0',{c:'tm',s:5,n:5,size:10})}${D.txt(bx0+40*gbp,478,'40',{c:'tm',s:5,n:5,size:10})}${D.txt(bx0+80*gbp-8,478,'80 GB',{c:'tm',s:5,n:5,size:10})}
    ${D.txt(793,502,'B = 8 sequências × 8k tokens',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(793,524,'cabem 14 (MHA) ou 59 (GQA)',{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Prefill', d:'$K=XW_K,\\;V=XW_V$', cap:'O prompt inteiro passa de uma vez pelo modelo (prefill). Em cada camada, as projeções W<sub>K</sub> e W<sub>V</sub> geram chaves e valores de todos os tokens, que ficam gravados no cache em vez de descartados.',
      ex:'X\\in\\mathbb{R}^{5\\times4096}\\;\\to\\;K,V\\in\\mathbb{R}^{5\\times1024}'},
    {t:'Decode: só o novo', d:'anexa $k_t$ e $v_t$', cap:'Na decodificação, só o token recém-gerado passa pelas projeções: ele produz q<sub>t</sub>, k<sub>t</sub> e v<sub>t</sub>, e uma linha nova entra no cache. Sem cache, o prefixo inteiro seria reprojetado a cada token, custo O(n²).',
      ex:'K_6=[K_5;\\,k_6]\\in\\mathbb{R}^{6\\times1024}'},
    {t:'Atenção no cache', d:'$q_tK_t^\\top$, 1 × t', cap:'A consulta q<sub>t</sub> do token novo é comparada com todas as chaves guardadas, e a softmax dos escores pondera os valores V. Cada passo calcula uma linha 1 × t de atenção, nunca a matriz t × t.',
      ex:'a=\\operatorname{softmax}(0{,}4;\\dots;2{,}3)=(0{,}06;\\dots;0{,}43)'},
    {t:'Uma por camada', d:'$\\times32$ camadas', cap:'Cada uma das 32 camadas guarda seu próprio K e V. No modelo de 8B com GQA, um token ocupa 2 × 8 × 128 × 2 bytes = 4 KiB por camada, ou 128 KiB no modelo inteiro.',
      ex:'32\\times4\\,\\text{KiB}=128\\,\\text{KiB por token}'},
    {t:'GQA', d:'32 consultas, 8 K/V', cap:'Na atenção de consultas agrupadas (GQA, grouped-query attention), cada grupo de 4 cabeças de consulta compartilha uma cabeça K/V. O cache encolhe 4×, de 32 para 8 cabeças, com perda pequena de qualidade; a MQA usa uma só.',
      ex:'n_{kv}=n_q/g=32/4=8'},
    {t:'Orçamento de HBM', d:'cache × pesos', cap:'A memória cresce linear no contexto e no lote: 8 sequências de 8k tokens ocupam 8,6 GB com GQA e 34,4 GB sem ela, mais que os 16 GB de pesos. É esse orçamento que limita quantas sequências cabem juntas.',
      ex:'\\text{MHA }34{,}4\\text{ GB}\\;\\text{vs.}\\;\\text{GQA }8{,}6\\text{ GB}', ms:5200}
  ],
  fm:[
    {n:0, tex:'K=XW_K,\\qquad V=XW_V', lbl:'prefill: chaves e valores de todo o prompt'},
    {n:1, tex:'K_t=\\big[K_{t-1};\\,k_t\\big],\\quad V_t=\\big[V_{t-1};\\,v_t\\big]', lbl:'decode: uma linha nova por token gerado'},
    {n:2, tex:'o_t=\\operatorname{softmax}\\!\\Big(\\frac{q_tK_t^{\\top}}{\\sqrt{d_h}}\\Big)V_t', lbl:'atenção do token novo sobre o cache'},
    {n:3, tex:'M_{KV}=2\\,n_{\\ell}\\,n_{kv}\\,d_h\\,L\\,B\\cdot\\text{bytes}', lbl:'memória do KV cache (o 2 conta K e V)'},
    {n:4, tex:'n_{kv}=\\frac{n_q}{g}=\\frac{32}{4}=8\\;\\Rightarrow\\;M_{KV}\\div4', lbl:'GQA: g cabeças de consulta por cabeça K/V'},
    {n:5, tex:'2\\cdot32\\cdot8\\cdot128\\cdot8192\\cdot8\\cdot2\\,\\text{B}\\approx8{,}6\\,\\text{GB}', lbl:'8B com GQA, B = 8 sequências de 8k tokens, FP16'}
  ],
  charts:[
    {name:'KV cache × contexto', prov:'calc', note:'Memória do cache pela fórmula M<sub>KV</sub> para um modelo de 8B (32 camadas, d<sub>h</sub> = 128, FP16) com lote de 8 sequências. Com contexto acima de ~15k tokens, o cache GQA já passa dos 16 GB de pesos; sem GQA, isso ocorre antes de 4k.',
      fn: api => {
        const xs = []; for (let x=512; x<=32768; x+=512) xs.push(x);
        const gb = (h,x)=>2*32*h*128*x*8*2/1e9;
        return DL.C.lines({xmin:0, xmax:32768, ymin:0, ymax:140, xl:'contexto L (tokens), lote B = 8', yl:'GB', l:46,
          xt:[0,8192,16384,24576,32768], xf:v=>v?(v/1024)+'k':'0', yt:[0,35,70,105,140], endLabels:true, tf:v=>api.nf(v,1)+' GB',
          series:[{name:'MHA · 32 K/V', pts:xs.map(x=>[x, gb(32,x)]), col:DL.SER[1], dash:[5,4]},
                  {name:'GQA · 8 K/V', pts:xs.map(x=>[x, gb(8,x)]), col:DL.SER[0]},
                  {name:'pesos FP16', pts:xs.map(x=>[x, 16]), col:'#8a96a3', w:1.5, ldy:12}],
          marks:[{x:8192, label:'8k'}]})(api);
      }},
    {name:'Sequências por GPU', prov:'calc', note:'Quantas sequências de 8k tokens cabem nos 64 GB que sobram numa GPU de 80 GB depois dos 16 GB de pesos (ignorando ativações e fragmentação). GQA multiplica por 4 e KV em FP8 dobra de novo.',
      fn: api => {
        const per = (h,b)=>2*32*h*128*8192*b/1e9, free = 64;
        const v = [Math.floor(free/per(32,2)), Math.floor(free/per(8,2)), Math.floor(free/per(8,1))];
        return DL.C.bars({cats:['MHA · FP16','GQA · FP16','GQA · KV FP8'], series:[{name:'sequências de 8k', vals:v}], dec:0, hl:[2], xl:'sequências simultâneas', catHead:'Configuração'})(api);
      }}
  ],
  cards:{
    oque:'Memória que guarda, em cada camada, as chaves K e os valores V de todos os tokens já processados, para que cada token novo só calcule a própria projeção e consulte o resto.',
    intuicao:'É como anotar as contas já feitas: o token novo faz só a própria conta e consulta as anotações. O preço é o caderno, que cresce a cada token e a cada usuário.',
    quando:'Sempre na geração autoregressiva. O dimensionamento pesa em contextos longos, lotes grandes e prompts de sistema repetidos (prefix caching).',
    limite:'Cresce linear em contexto e lote e disputa a HBM com os pesos; sem paginação há fragmentação; KV em FP8 pode custar um pouco de qualidade.',
    custo:'2·n<sub>ℓ</sub>·n<sub>kv</sub>·d<sub>h</sub>·bytes por token (128 KiB no 8B com GQA). O cache inteiro é lido a cada token: o decode é limitado por banda.'
  },
  refs:[
    {k:'paper', t:'Shazeer, N. (2019). Fast Transformer Decoding: One Write-Head is All You Need. arXiv:1911.02150.', u:'https://arxiv.org/abs/1911.02150'},
    {k:'paper', t:'Ainslie, J.; Lee-Thorp, J.; de Jong, M.; Zemlyanskiy, Y.; Lebrón, F.; Sanghai, S. (2023). GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints. EMNLP 2023. arXiv:2305.13245.', u:'https://arxiv.org/abs/2305.13245'},
    {k:'paper', t:'Kwon, W. et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'paper', t:'Pope, R. et al. (2022). Efficiently Scaling Transformer Inference. MLSys 2023. arXiv:2211.05102.', u:'https://arxiv.org/abs/2211.05102'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
