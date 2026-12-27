/* Paralelismo — Shoeybi et al. (2019, Megatron-LM: tensor parallel), Huang et al. (2018, GPipe: pipeline) e réplicas (data parallel).
   Exemplo: Llama 3.1 70B em FP16 (80 camadas, d_model = 8192), GPUs de 80 GB; TP = 4 dentro do nó, PP = 2 entre nós, DP = 2 réplicas
   (16 GPUs). Bolha do pipeline (p − 1)/(m + p − 1); all-reduce em anel 2(t − 1)/t · B · L · d · bytes. Tudo sai das constantes abaixo. */
(function(){
const P = 70e9, BYTES = 2, WGB = P*BYTES/1e9;               // 140 GB
const HBM = 80, TP = 4, PP = 2, DP = 2, NG = TP*PP*DP;       // 16 GPUs
const PERGPU = WGB/(TP*PP);                                   // 17,5 GB
const DM = 8192, TOK = 32;                                    // d_model e tokens por all-reduce
const AR = (t,tok)=>2*(t-1)/t*tok*DM*BYTES;                   // bytes por all-reduce
const M = 4;                                                  // micro-batches do exemplo
const bub = (p,m)=>(p-1)/(m+p-1);
const f1 = v => v.toFixed(1).replace('.',','), f0 = v => String(Math.round(v));
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const rv = (i,j,s)=>.15+.75*(((i*7+j*13+s*5)%11)/10);

DL.model({
  id:'parallelism', name:'Paralelismo', full:'Dados, tensor e pipeline: três cortes do mesmo modelo', year:2019,
  authors:'Mohammad Shoeybi, Mostofa Patwary, Raul Puri, Patrick LeGresley, Jared Casper & Bryan Catanzaro (Megatron-LM)', venue:'arXiv:1909.08053',
  fam:'inf', tipo:'gen', apps:['nlp','gen'],
  summary:'Quando o modelo ou o tráfego não cabem em uma GPU, divide-se o trabalho: réplicas escalam o throughput, tensor e pipeline cortam o modelo. Na prática, combinam-se os três.',
  diaTitle:'por que dividir, réplicas, matriz cortada, all-reduce, bolha do pipeline e grade 3D',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    /* DP: fatias de requisições */
    /* TP: matriz W em 4 fatias */
    let tp = '';
    for (let i=0;i<TP;i++){
      const cx = 692+i*68;
      tp += D.grid({x:cx-20, y:76, rows:6, cols:3, cell:12, gap:2, s:2, n:2, vals:(r,c)=>.3+.18*i+.1*rv(r,c,i), badge:i===0?undefined:false});
      tp += D.txt(cx, 172, sb('W',i+1), {c:'tm', s:2, n:2, hot:[2]});
      tp += D.box({x:cx-28, y:182, w:56, h:26, c:'soft', t:'GPU '+i, fs:12, rx:5, s:2, n:2, badge:false});
    }
    /* TP: all-reduce em anel */
    let ar = '';
    for (let i=0;i<TP;i++){
      ar += D.box({x:508+i*92, y:322, w:60, h:28, c:i===0?'':'soft', t:'GPU '+i, fs:12, rx:5, s:3, n:3, badge:i===0?undefined:false});
      if (i<TP-1) ar += E([[568+i*92,336],[600+i*92,336]],{s:3,n:3,flow:false});
    }
    ar += E([[816,350],[816,360],[538,360],[538,352]],{s:3,n:3,flow:false});
    /* PP: linha do tempo */
    let pp = '';
    const cx0 = 108, cw = 64, cs = 70, ry = [346,388];
    for (let r=0;r<PP;r++){
      pp += D.txt(98, ry[r]+22, 'estágio '+(r+1), {c:'t2', a:'end', s:4, n:4, hot:[4]});
      for (let t=0;t<M+PP-1;t++){
        const mb = t-r, idle = mb<0 || mb>=M;
        pp += D.box({x:cx0+t*cs, y:ry[r], w:cw, h:34, c:idle?'ghost':'dark', t:idle?'bolha':'mb'+(mb+1), fs:12, rx:5, s:4, n:4, badge:(r===0&&t===0)?undefined:false});
      }
    }
    return `
    <!-- por que dividir -->
    ${D.plate({x:16,y:30,w:300,h:250,label:'POR QUE DIVIDIR',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:66,w:HBM*1.6,h:30,c:'ghost',t:'1 GPU · '+HBM+' GB',fs:13,s:0,n:0})}
    ${D.box({x:32,y:106,w:WGB*1.6,h:30,c:'dark',t:'70B em FP16 · '+WGB+' GB',fs:13,s:0,n:0,badge:false})}
    ${D.txt(150,164,'140 GB > 80 GB: não cabe',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.grid({x:56,y:182,rows:1,cols:8,cell:20,gap:4,s:0,n:0,vals:()=>.8,badge:false})}
    ${D.txt(150,226,'8 GPUs: 140 / 8 = '+f1(PERGPU)+' GB cada',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(150,250,'sobra HBM para o KV cache',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- data parallel -->
    ${D.plate({x:332,y:30,w:300,h:250,label:'DATA PARALLEL · RÉPLICAS',s:1,n:1,hot:[1]})}
    ${D.box({x:372,y:62,w:220,h:34,t:'balanceador',fs:13,s:1,n:1})}
    ${E([[410,96],[410,112]],{s:1,n:1})}${E([[554,96],[554,112]],{s:1,n:1})}
    ${D.tokens({id:'r1',x:348,y:114,words:['r1','r3','r5'],w:38,h:22,gap:5,s:1,n:1})}
    ${D.tokens({id:'r2',x:492,y:114,words:['r2','r4','r6'],w:38,h:22,gap:5,s:1,n:1})}
    ${E([[410,136],[410,152]],{s:1,n:1})}${E([[554,136],[554,152]],{s:1,n:1})}
    ${D.box({x:348,y:154,w:124,h:54,t:'réplica 1',sub:'TP4 × PP2 · 8 GPUs',fs:13,s:1,n:1,badge:false})}
    ${D.box({x:492,y:154,w:124,h:54,t:'réplica 2',sub:'TP4 × PP2 · 8 GPUs',fs:13,s:1,n:1,badge:false})}
    ${D.txt(482,236,DP+' réplicas: throughput × '+DP,{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(482,258,'não ajuda se o modelo não cabe',{c:'t2',s:1,n:1,hot:[1]})}
    <!-- tensor parallel -->
    ${D.plate({x:648,y:30,w:296,h:250,label:'TENSOR PARALLEL · t = '+TP,s:2,n:2,hot:[2]})}
    ${D.txt(796,64,'W cortada em '+TP+' colunas',{c:'t2',s:2,n:2,hot:[2]})}
    ${tp}
    ${D.txt(796,236,'cada GPU guarda 1/4 dos pesos',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(796,258,'e calcula 1/4 da saída',{c:'t2',s:2,n:2,hot:[2]})}
    <!-- all-reduce -->
    ${D.plate({x:492,y:292,w:452,h:124,label:'TENSOR PARALLEL · ALL-REDUCE POR CAMADA',s:3,n:3,hot:[3]})}
    ${ar}
    ${D.txt(718,384,'2·(3/4)·'+TOK+'·'+DM+'·2 B = '+f0(AR(TP,TOK)/1024)+' KiB',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(718,406,'por all-reduce · 2 por camada · exige NVLink',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- pipeline -->
    ${D.plate({x:16,y:292,w:460,h:252,label:'PIPELINE PARALLEL · p = '+PP+', m = '+M,s:4,n:4,hot:[4]})}
    ${D.txt(246,330,'cada estágio guarda 40 das 80 camadas',{c:'t2',s:4,n:4,hot:[4]})}
    ${pp}
    ${D.txt(246,452,'10 células, 2 ociosas (as bolhas)',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(246,476,'bolha = (p − 1)/(m + p − 1) = 1/5 = '+f0(bub(PP,M)*100)+'%',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(246,500,'com m = 16: 1/17 = '+f1(bub(PP,16)*100)+'%',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(246,524,'comunicação só ponto a ponto entre estágios',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- 3D -->
    ${D.plate({x:492,y:428,w:452,h:116,label:'PARALELISMO 3D · '+NG+' GPUS',s:5,n:5,hot:[5]})}
    ${D.grid({x:512,y:464,rows:4,cols:4,cell:14,gap:3,s:5,n:5,vals:(i,j)=>(i<2?.9:.5)-(i%2)*.18})}
    ${D.txt(600,474,'colunas: TP = 4, NVLink dentro do nó',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(600,492,'linhas: PP = 2 estágios, entre nós',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(600,510,'blocos: DP = 2 réplicas, no balanceador',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(600,530,'4 × 2 × 2 = 16 GPUs · '+f1(PERGPU)+' GB de pesos cada',{c:'tmb',a:'start',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Por que dividir', d:'140 GB > 80 GB', cap:'O Llama 3.1 70B em FP16 ocupa 140 GB, mais que os 80 GB de uma GPU. Quando o modelo ou o tráfego não cabem em uma GPU, divide-se o trabalho em eixos diferentes.',
      ex:'70\\cdot10^{9}\\times2\\,\\text{B}=140\\,\\text{GB}'},
    {t:'Data parallel', d:'réplicas + balanceador', cap:'No paralelismo de dados, cada réplica tem o modelo inteiro e atende uma fatia das requisições atrás de um balanceador. Escala o throughput, mas não ajuda se o modelo não cabe.',
      ex:'T_{\\text{total}}=2\\times T_{\\text{réplica}}'},
    {t:'Tensor parallel', d:'W cortada em colunas', cap:'No paralelismo de tensor (Megatron) cada matriz de pesos é cortada entre t GPUs. Com t = 4, cada uma guarda 1/4 dos pesos e calcula 1/4 da saída da camada.',
      ex:'140\\,\\text{GB}/4=35\\,\\text{GB por GPU}'},
    {t:'All-reduce', d:'soma parcial por camada', cap:'As saídas parciais precisam ser somadas: um all-reduce por bloco, dois por camada (atenção e MLP). Com 32 tokens são 768 KiB cada, o que exige NVLink dentro do nó.',
      ex:'2\\cdot\\tfrac34\\cdot32\\cdot8192\\cdot2\\,\\text{B}=768\\,\\text{KiB}'},
    {t:'Pipeline parallel', d:'estágios e micro-batches', cap:'No paralelismo de pipeline, grupos de camadas ficam em GPUs diferentes e micro-batches fluem entre elas. O estágio 2 espera no início e o 1 fica livre no fim: é a bolha.',
      ex:'\\frac{p-1}{m+p-1}=\\frac{1}{5}=20\\%'},
    {t:'Paralelismo 3D', d:'TP × PP × DP', cap:'Na prática combinam-se os três: TP = 4 dentro do nó, PP = 2 entre nós e DP = 2 réplicas, 16 GPUs no total. Cada GPU guarda só 17,5 GB de pesos e sobra HBM para o KV cache.',
      ex:'4\\times2\\times2=16\\;\\text{GPUs}', ms:5200}
  ],
  fm:[
    {n:0, tex:'M_{\\text{pesos}}=P\\cdot\\text{bytes}=140\\,\\text{GB}>80\\,\\text{GB}', lbl:'o modelo não cabe em uma GPU'},
    {n:1, tex:'T_{\\text{total}}\\approx d_{\\text{DP}}\\cdot T_{\\text{réplica}}', lbl:'data parallel: o throughput soma as réplicas'},
    {n:2, tex:'W=[W_1\\,|\\,W_2\\,|\\,W_3\\,|\\,W_4],\\quad Y_i=XW_i', lbl:'tensor parallel: cada GPU calcula uma fatia da saída'},
    {n:3, tex:'b=2\\,\\frac{t-1}{t}\\cdot B\\cdot L\\cdot d_{\\text{model}}\\cdot\\text{bytes}', lbl:'all-reduce em anel: bytes por camada (B·L tokens)'},
    {n:4, tex:'f_{\\text{bolha}}=\\frac{p-1}{m+p-1}', lbl:'pipeline: fração ociosa com m micro-batches'},
    {n:5, tex:'N_{\\text{GPU}}=t\\cdot p\\cdot d_{\\text{DP}}=4\\cdot2\\cdot2=16', lbl:'paralelismo 3D'},
    {n:5, tex:'M_{\\text{GPU}}=\\frac{140\\,\\text{GB}}{t\\cdot p}=17{,}5\\,\\text{GB}', lbl:'pesos por GPU (DP replica, não divide)'}
  ],
  charts:[
    {name:'Bolha × micro-batches', prov:'calc', note:'Fração ociosa do pipeline, (p − 1)/(m + p − 1), para 2, 4 e 8 estágios. Com p = 2 e m = 4 são 20%; com m = 32 cai para 3%. Mais micro-batches diluem a bolha, ao custo de mais memória de ativação.',
      fn: api => { const ms = Array.from({length:32},(_,i)=>i+1);
        return DL.C.lines({xmin:1, xmax:32, ymin:0, ymax:.9, xl:'micro-batches m', yl:'fração ociosa', l:46,
          xt:[1,4,8,16,24,32], yt:[0,.2,.4,.6,.8], yf:v=>Math.round(v*100)+'%', endLabels:false, tf:v=>api.nf(v*100,1)+'%',
          series:[2,4,8].map((p,i)=>({name:'p = '+p, pts:ms.map(m=>[m,bub(p,m)]), col:DL.SER[i]})),
          points:[{x:4, y:bub(2,4), col:DL.SER[0], label:'20%', dy:-9}]})(api); }},
    {name:'Pesos por GPU', prov:'calc', note:'Memória de pesos por GPU do 70B em FP16 (140 GB) para cada divisão; DP não reduz nada, só replica. A linha de 80 GB é a HBM: sem dividir, não cabe, e a sobra vira KV cache.',
      fn: api => DL.C.bars({cats:['1 GPU','TP = 2','TP = 4','TP = 8','TP = 4 × PP = 2'], series:[{name:'GB de pesos por GPU', vals:[WGB,WGB/2,WGB/4,WGB/8,WGB/8]}], dec:1, unit:' GB', xl:'GB de pesos por GPU (70B, FP16)', catHead:'Divisão', ref:{v:HBM, label:'HBM 80 GB'}, hl:[4]})(api)}
  ],
  cards:{
    oque:'Três formas de repartir um LLM entre GPUs: réplicas (dados), matrizes cortadas (tensor) e grupos de camadas (pipeline), combináveis em paralelismo 3D.',
    intuicao:'Uma cozinha: dados é abrir mais cozinhas iguais; tensor é vários cozinheiros cortando o mesmo prato; pipeline é uma linha de montagem, uma estação por etapa.',
    quando:'Tensor parallel dentro do nó (NVLink) para latência de modelos grandes; pipeline entre nós; réplicas atrás de um balanceador para throughput.',
    limite:'Tensor parallel sobre PCIe ou Ethernet pode ficar mais lento que 1 GPU; pipeline tem bolha; réplicas exigem que o modelo (ou o grupo TP × PP) caiba.',
    custo:'TP comunica a cada camada (2(t − 1)/t · B · L · d bytes); PP tem a bolha (p − 1)/(m + p − 1); DP multiplica o custo de hardware, sem ganho de latência.'
  },
  refs:[
    {k:'paper', t:'Shoeybi, M.; Patwary, M.; Puri, R.; LeGresley, P.; Casper, J.; Catanzaro, B. (2019). Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism. arXiv:1909.08053.', u:'https://arxiv.org/abs/1909.08053'},
    {k:'paper', t:'Huang, Y. et al. (2018). GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism. NeurIPS 2019. arXiv:1811.06965.', u:'https://arxiv.org/abs/1811.06965'},
    {k:'paper', t:'Rajbhandari, S.; Rasley, J.; Ruwase, O.; He, Y. (2019). ZeRO: Memory Optimizations Toward Training Trillion Parameter Models. SC 2020. arXiv:1910.02054.', u:'https://arxiv.org/abs/1910.02054'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
