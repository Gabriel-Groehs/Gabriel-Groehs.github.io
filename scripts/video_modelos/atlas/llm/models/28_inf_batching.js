/* Continuous batching — Orca (Yu et al., OSDI 2022) e vLLM/PagedAttention (Kwon et al., SOSP 2023); Lei de Little (1961).
   Exemplo ilustrativo: 3 slots e 20 iterações. Estático: A = 6, B = 9, D = 20 iterações. Contínuo: os slots são reocupados
   (A,E,G,I · B,F,H · D). KV: 128 KiB por token (Llama 3.1 8B com GQA, ver o modelo kv_cache); reserva contígua de 4096 tokens
   por sequência contra blocos de 16 tokens para comprimentos reais 1000, 600 e 1400. Tudo sai das constantes abaixo. */
(function(){
const ST = [[[0,6,'A']],[[0,9,'B']],[[0,20,'D']]];
const CO = [[[0,6,'A'],[6,11,'E'],[11,17,'G'],[17,20,'I']],[[0,9,'B'],[9,15,'F'],[15,20,'H']],[[0,20,'D']]];
const NIT = 20, NS = 3;
const USED = ST.reduce((a,r)=>a+r.reduce((b,s)=>b+s[1]-s[0],0),0);          // 35
const CONT = CO.reduce((a,r)=>a+r.reduce((b,s)=>b+s[1]-s[0],0),0);          // 60
const NREQ = CO.reduce((a,r)=>a+r.length,0);                                // 8
const U_ST = USED/(NS*NIT);
const LAM = 20, W = 3, LIT = LAM*W;                                          // L = 60
const KVTOK = 131072, MAXLEN = 4096, BLK = 16, LENS = [1000,600,1400];
const RES = LENS.length*MAXLEN*KVTOK/1e9;                                    // 1,61 GB
const BLKS = LENS.map(n=>Math.ceil(n/BLK)), PAG = BLKS.reduce((a,b)=>a+b,0)*BLK*KVTOK/1e9;   // 0,40 GB
const f2 = v => v.toFixed(2).replace('.',',');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'batching', name:'Continuous batching', full:'Escalonamento por iteração: slots reocupados e KV cache paginado', year:2022,
  authors:'Gyeong-In Yu, Joo Seong Jeong, Geon-Woo Kim, Soojeong Kim & Byung-Gon Chun (Orca)', venue:'OSDI 2022',
  fam:'inf', tipo:'gen', apps:['nlp','gen'],
  summary:'Cada requisição gera um número diferente de tokens. O lote estático espera a mais longa e desperdiça a GPU; o continuous batching reocupa cada slot assim que ele libera.',
  diaTitle:'slots da GPU: lote estático × contínuo, escalonador, Lei de Little e KV paginado',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    const x0 = 128, u = 20.4, rowY = [62,88,114,176,202,228];
    let g = '';
    const seg = (r,[a,b,t],i,kind) => {
      const x = x0+a*u+1, w = (b-a)*u-2, y = rowY[r], first = (r===0||r===3) && i===0;
      return D.box({x, y, w, h:22, c:kind==='st'?'dark':'soft', t, fs:11.5, rx:4, s:kind==='st'?0:2, n:kind==='st'?0:2, badge:first?undefined:false});
    };
    ST.forEach((row,r)=>{ row.forEach((sg,i)=>{ g += seg(r,sg,i,'st'); });
      const [,b] = row[row.length-1];
      if (b<NIT) g += D.box({x:x0+b*u+1, y:rowY[r], w:(NIT-b)*u-2, h:22, c:'ghost', t:'ocioso · '+(NIT-b)+' it.', fs:11.5, rx:4, s:1, n:1, badge:r===0?undefined:false});
    });
    CO.forEach((row,r)=>{ row.forEach((sg,i)=>{ g += seg(r+3,sg,i,'co'); }); });
    const lab = (t,r,s) => D.txt(120,rowY[r]+15,t,{c:'t2',a:'end',s,n:s,hot:[s]});
    const ticks = [0,5,10,15,20].map(k=>D.txt(x0+k*u,291,String(k),{c:'tm',s:0,n:0,hot:[0],size:10})).join('');
    /* painel: KV contíguo × paginado */
    const kw = 190, ky = [362,388,414];
    let kv = '';
    LENS.forEach((n,i)=>{
      kv += D.box({x:500, y:ky[i], w:kw, h:20, c:'ghost', rx:3, s:5, n:5, hot:[5], badge:i===0?undefined:false});
      kv += D.box({x:500, y:ky[i], w:kw*n/MAXLEN, h:20, c:'dark', rx:3, s:5, n:5, hot:[5], badge:false});
      kv += D.box({x:726, y:ky[i], w:kw*BLKS[i]*BLK/MAXLEN, h:20, c:'dark', rx:3, s:5, n:5, hot:[5], badge:false});
      kv += D.txt(500+kw*n/MAXLEN+6, ky[i]+14, n+' tok', {c:'t2', a:'start', s:5, n:5, hot:[5], size:11.5});
    });
    /* little */
    return `
    <!-- slots × iterações -->
    ${D.plate({x:16,y:30,w:600,h:270,label:'SLOTS DA GPU × ITERAÇÕES DE DECODIFICAÇÃO',s:0,n:0,hot:[0,1,2]})}
    ${lab('estático · slot 1',0,0)}${lab('estático · slot 2',1,0)}${lab('estático · slot 3',2,0)}
    ${lab('contínuo · slot 1',3,2)}${lab('contínuo · slot 2',4,2)}${lab('contínuo · slot 3',5,2)}
    ${g}
    ${D.txt(326,160,'U = (6 + 9 + 20) / (3 · 20) = '+f2(U_ST),{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(326,270,'U = '+CONT+' / '+(NS*NIT)+' = '+f2(CONT/(NS*NIT))+' · '+NREQ+' requisições em 20 it., não 3',{c:'tmb',s:2,n:2,hot:[2]})}
    ${ticks}${D.txt(x0+NIT*u+10,291,'it.',{c:'tm',a:'start',s:0,n:0,size:10})}
    <!-- escalonador -->
    ${D.plate({x:632,y:30,w:312,h:270,label:'ESCALONADOR · A CADA ITERAÇÃO',s:3,n:3,hot:[3]})}
    ${D.txt(788,68,'fila de espera',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.tokens({id:'fila',x:648,y:78,words:['E','F','G','H','I'],w:50,h:26,gap:6,s:3,n:3})}
    ${E([[788,104],[788,130]],{s:3,n:3})}
    ${D.box({x:648,y:132,w:280,h:44,t:'escalonador',sub:'slot livre? admite da fila',fs:13,s:3,n:3})}
    ${E([[788,176],[788,200]],{s:3,n:3})}
    ${D.tokens({id:'lote',x:668,y:202,words:['slot 1','slot 2','slot 3'],w:80,h:26,gap:8,s:3,n:3,hot:[3]})}
    ${D.txt(788,250,'1 token por sequência a cada iteração',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(788,272,'EOS libera o slot na mesma hora',{c:'tmb',s:3,n:3,hot:[3]})}
    <!-- Little -->
    ${D.plate({x:16,y:312,w:456,h:232,label:'LEI DE LITTLE · SEQUÊNCIAS EM VOO',s:4,n:4,hot:[4]})}
    ${D.box({x:32,y:352,w:116,h:44,t:'chegam',sub:'λ = '+LAM+' req/s',fs:13,s:4,n:4})}
    ${E([[148,374],[186,374]],{s:4,n:4})}
    ${D.grid({x:192,y:342,rows:6,cols:10,cell:11,gap:3,s:4,n:4,vals:()=>.8,badge:false})}
    ${E([[336,374],[372,374]],{s:4,n:4})}
    ${D.box({x:374,y:352,w:84,h:44,t:'saem',sub:LAM+' req/s',fs:13,s:4,n:4,badge:false})}
    ${D.txt(262,438,'W = '+W+' s no sistema · 60 sequências',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(244,476,'L = λ · W = '+LAM+' · '+W+' = '+LIT,{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(244,502,'o servidor precisa de KV cache para as 60',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(244,524,'ao mesmo tempo, não para 1',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- KV paginado -->
    ${D.plate({x:484,y:312,w:460,h:232,label:'KV CACHE · CONTÍGUO × PAGEDATTENTION',s:5,n:5,hot:[5]})}
    ${D.txt(595,352,'reserva de 4096 tok/seq',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(821,352,'blocos de 16 tok, sob demanda',{c:'t2',s:5,n:5,hot:[5]})}
    ${kv}
    ${D.txt(595,462,f2(RES)+' GB reservados',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(821,462,f2(PAG)+' GB em blocos',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(595,486,'usa só 24%: 75% de desperdício',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(821,486,'sobra < 1 bloco por sequência',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(714,522,'a mesma carga cabe em 4× menos memória',{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Tamanhos diferentes', d:'$n=(6,\\,9,\\,20)$', cap:'Cada requisição gera um número diferente de tokens: no exemplo, A termina em 6 iterações, B em 9 e a longa D em 20. O lote tem 3 slots, um por sequência.',
      ex:'n_i=(6;\\,9;\\,20)\\;\\text{iterações}'},
    {t:'Lote estático', d:'espera a mais longa', cap:'No batching estático o lote só fecha quando a mais longa termina: os slots de A e B ficam ociosos por 14 e 11 iterações e as requisições novas esperam. A GPU opera com 58% de utilização.',
      ex:'U=\\frac{35}{60}=0{,}58'},
    {t:'Lote contínuo', d:'reagenda por iteração', cap:'No continuous batching (Orca) o escalonador decide a cada iteração: quando uma sequência termina, o slot é reocupado na hora. Em 20 iterações saem 8 requisições em vez de 3.',
      ex:'U=\\frac{60}{60}=1{,}00,\\;\\;8\\text{ req. contra }3'},
    {t:'Escalonador', d:'fila → slot livre', cap:'A fila de espera (E a I) alimenta o escalonador: a cada iteração, cada sequência ganha 1 token e, ao emitir o fim (EOS), libera o slot para a próxima da fila.',
      sym:[['n_{\\max}','max_num_seqs: sequências em voo'],['\\text{EOS}','token de fim: libera o slot']]},
    {t:'Lei de Little', d:'$L=\\lambda W$', cap:'Com 20 req/s e 3 s de latência, há em média 60 sequências simultâneas no servidor. O dimensionamento parte daí: é preciso KV cache para todas elas ao mesmo tempo.',
      ex:'L=20\\times3=60\\;\\text{sequências}'},
    {t:'KV paginado', d:'blocos de 16 tokens', cap:'O gargalo vira a memória do KV cache. Reservar 4096 tokens por sequência desperdiça 75%; o PagedAttention aloca blocos de 16 tokens sob demanda, como a memória virtual de um sistema operacional.',
      ex:'1{,}61\\,\\text{GB}\\;\\to\\;0{,}40\\,\\text{GB}', ms:5200}
  ],
  fm:[
    {n:0, tex:'T_{\\text{lote}}=\\max_i n_i=20\\;\\text{iterações}', lbl:'o lote estático dura o tempo da sequência mais longa'},
    {n:1, tex:'U_{\\text{estático}}=\\frac{\\sum_i n_i}{B\\cdot\\max_i n_i}=\\frac{35}{60}', lbl:'utilização do lote estático (B = 3 slots)'},
    {n:2, tex:'U_{\\text{contínuo}}=\\frac{60}{3\\cdot20}=1', lbl:'slots reocupados a cada iteração'},
    {n:3, tex:'m_t\\le n_{\\max}\\quad\\text{(sequências em voo)}', lbl:'o escalonador respeita max_num_seqs'},
    {n:4, tex:'L=\\lambda\\,W=20\\cdot3=60', lbl:'Lei de Little: sequências simultâneas'},
    {n:5, tex:'M=\\sum_i\\lceil T_i/16\\rceil\\cdot16\\cdot128\\,\\text{KiB}', lbl:'KV em blocos de 16 tokens: 189 blocos = 0,40 GB'}
  ],
  charts:[
    {name:'Utilização × tamanho do lote', prov:'calc', note:'Utilização do lote estático quando os comprimentos são uniformes entre 1 e m (aproximação contínua): U ≈ (B + 1)/(2B). Quanto maior o lote, mais perto de 50%; o contínuo mantém 100%. O exemplo da página (0,58) é um sorteio.',
      fn: api => { const Bs = []; for (let b=1; b<=64; b++) Bs.push(b);
        return DL.C.lines({xmin:1, xmax:64, ymin:0, ymax:1.1, xlog:true, xl:'tamanho do lote B (slots)', yl:'utilização da GPU', l:46,
          xt:[1,2,4,8,16,32,64], yt:[0,.25,.5,.75,1], yf:v=>String(v).replace('.',','), endLabels:true, tf:v=>api.nf(v,2),
          series:[{name:'contínuo', pts:Bs.map(b=>[b,1]), col:DL.SER[0]},{name:'estático', pts:Bs.map(b=>[b,(b+1)/(2*b)]), col:DL.SER[1]}],
          points:[{x:3, y:(3+1)/6, col:DL.SER[1], label:'B = 3: 0,67', dy:-10}]})(api); }},
    {name:'Lei de Little', prov:'calc', note:'Sequências simultâneas L = λ · W para três latências. Com 20 req/s e 3 s há 60 em voo, e é o KV cache dessas sequências que decide o max_num_seqs (a linha de 128 é o limite do exemplo de código da página).',
      fn: api => { const ls = []; for (let l=0; l<=25; l++) ls.push(l);
        return DL.C.lines({xmin:0, xmax:25, ymin:0, ymax:150, xl:'chegadas λ (req/s)', yl:'sequências em voo L', l:46,
          xt:[0,5,10,15,20,25], yt:[0,30,60,90,120,150], endLabels:true, tf:v=>api.nf(v,0),
          series:[{name:'W = 1 s', pts:ls.map(l=>[l,l*1]), col:DL.SER[0]},{name:'W = 3 s', pts:ls.map(l=>[l,l*3]), col:DL.SER[1]},{name:'W = 5 s', pts:ls.map(l=>[l,l*5]), col:DL.SER[2]},
                  {name:'max_num_seqs = 128', pts:ls.map(l=>[l,128]), col:'#8a96a3', w:1.5, dash:[5,4], ldy:-8}],
          points:[{x:20, y:60, col:DL.SER[1], label:'60', dy:-9}]})(api); }}
  ],
  cards:{
    oque:'Escalonamento por iteração: a cada passo de decodificação o servidor tira as sequências concluídas e admite novas da fila, mantendo o lote cheio, com KV cache em blocos.',
    intuicao:'É um restaurante que reocupa a mesa assim que o cliente sai, em vez de esperar o último comensal de cada rodada terminar a sobremesa.',
    quando:'Servir LLMs sob carga variável, com respostas de tamanhos diferentes; é o padrão no vLLM, no TGI e no TensorRT-LLM.',
    limite:'Prompts longos (prefill) podem atrasar todo o lote: use chunked prefill. O teto passa a ser a memória do KV cache, não a conta.',
    custo:'Sem custo de FLOPs extra; o escalonador adiciona uma decisão por iteração. A memória do KV por sequência em voo é o que se paga (L = λW sequências).'
  },
  refs:[
    {k:'paper', t:'Yu, G.-I.; Jeong, J. S.; Kim, G.-W.; Kim, S.; Chun, B.-G. (2022). Orca: A Distributed Serving System for Transformer-Based Generative Models. OSDI 2022.', u:'https://www.usenix.org/conference/osdi22/presentation/yu'},
    {k:'paper', t:'Kwon, W. et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'paper', t:'Little, J. D. C. (1961). A Proof for the Queuing Formula: L = λW. Operations Research, 9(3), 383-387.'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
