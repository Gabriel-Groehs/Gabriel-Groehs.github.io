/* FlashAttention — Dao, Fu, Ermon, Rudra & Ré (2022). Hierarquia de memória da A100 conforme a Fig. 1 do artigo
   (SRAM 20 MB a 19 TB/s; HBM 40 GB a 1,5 TB/s; DRAM da CPU 12,8 GB/s). Exemplo: N = 4096, d = 128, blocos de 128. */
(function(){
const rv = (i,j,s)=>.15+.75*(((i*7+j*13+s*5)%11)/10);
const att = (i,j)=>{ const v = Math.exp(-.35*Math.abs(i-j)) + .25*rv(i,j,3); return Math.min(1,v*.85); };
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'attention', name:'FlashAttention', full:'Atenção exata em blocos na SRAM, com softmax online', year:2022,
  authors:'Tri Dao, Daniel Y. Fu, Stefano Ermon, Atri Rudra & Christopher Ré', venue:'NeurIPS 2022',
  fam:'inf', tipo:'gen', apps:['nlp','gen'],
  summary:'A atenção comum grava uma matriz N × N inteira na memória lenta da GPU. O FlashAttention calcula o mesmo resultado exato em blocos que cabem no chip e nunca materializa essa matriz.',
  diaTitle:'atenção padrão na HBM × laço em blocos na SRAM',
  vb:'0 0 960 560',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb, E = edgeOf(D);
    const blk = (r0,s)=>(i,j)=>(i>=r0&&i<r0+2)?.88:.12+.18*rv(i,j,s);
    return `
    <!-- atenção padrão -->
    ${D.plate({x:16,y:30,w:440,h:252,label:'ATENÇÃO PADRÃO · TUDO NA HBM',s:0,n:0,hot:[0]})}
    ${D.grid({x:110,y:62,rows:2,cols:10,cell:9,gap:1,s:0,n:0,vals:(i,j)=>rv(i,j,2),badge:false})}
    ${D.txt(102,77,'Kᵀ',{c:'tmb',a:'end',s:0,n:0,hot:[0]})}
    ${D.grid({x:82,y:90,rows:10,cols:2,cell:9,gap:1,s:0,n:0,vals:(i,j)=>rv(i,j,1),badge:false})}
    ${D.txt(92,206,'Q',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.grid({x:110,y:90,rows:10,cols:10,cell:9,gap:1,s:0,n:0,vals:att})}
    ${D.txt(160,206,'S = QKᵀ/√d',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(160,222,'N × N',{c:'tm',s:0,n:0,hot:[0]})}
    ${E([[211,140],[276,140]],{s:0,n:0,label:'softmax',lx:244,ly:132})}
    ${D.grid({x:278,y:90,rows:10,cols:10,cell:9,gap:1,s:0,n:0,vals:(i,j)=>Math.min(1,att(i,j)*1.1),badge:false})}
    ${D.txt(328,206,'P = softmax(S)',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(328,222,'33,6 MB por cabeça',{c:'tm',s:0,n:0,hot:[0]})}
    ${E([[379,140],[410,140]],{s:0,n:0,label:'× V',lx:394,ly:132})}
    ${D.grid({x:412,y:90,rows:10,cols:2,cell:9,gap:1,s:0,n:0,vals:(i,j)=>rv(i,j,7),badge:false})}
    ${D.txt(422,206,'O',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.box({x:40,y:240,w:400,h:28,c:'dark',t:'HBM: grava S, lê S, grava P, lê P',fs:12,s:0,n:0,hot:[],badge:false})}
    <!-- hierarquia de memória -->
    ${D.plate({x:16,y:300,w:440,h:244,label:'HIERARQUIA DE MEMÓRIA · A100',s:1,n:1,hot:[1]})}
    ${D.box({x:176,y:330,w:120,h:44,t:'SRAM · 20 MB',sub:'19 TB/s',fs:13,s:1,n:1})}
    ${D.box({x:131,y:392,w:210,h:44,t:'HBM · 40 GB',sub:'1,5 TB/s',fs:13,s:1,n:1,badge:false})}
    ${D.box({x:86,y:454,w:300,h:44,t:'DRAM da CPU · > 1 TB',sub:'12,8 GB/s',fs:13,s:1,n:1,badge:false,c:'soft'})}
    ${E([[416,494],[416,336]],{s:1,n:1,flow:false})}
    ${D.txt(434,415,'mais rápida',{c:'t2',s:1,n:1,hot:[1],rot:-90})}
    ${E([[56,336],[56,494]],{s:1,n:1,flow:false})}
    ${D.txt(46,415,'maior',{c:'t2',s:1,n:1,hot:[1],rot:-90})}
    ${D.txt(236,526,'SRAM: 13× mais rápida e 2000× menor',{c:'tmb',s:1,n:1,hot:[1]})}
    <!-- FlashAttention: HBM -->
    ${D.plate({x:496,y:40,w:432,h:184,label:'HBM · Q, K, V, O',s:2,n:2,hot:[2,5]})}
    ${D.grid({x:518,y:72,rows:8,cols:3,cell:11,gap:2,s:2,n:2,vals:blk(2,1),badge:false})}
    ${D.grid({x:608,y:72,rows:8,cols:3,cell:11,gap:2,s:2,n:2,vals:blk(4,2),badge:false})}
    ${D.grid({x:698,y:72,rows:8,cols:3,cell:11,gap:2,s:2,n:2,vals:blk(4,3),badge:false})}
    ${D.txt(511,128,'Q',{c:'tmb',a:'end',s:2,n:2,hot:[2]})}${D.txt(601,128,'K',{c:'tmb',a:'end',s:2,n:2,hot:[2]})}${D.txt(691,128,'V',{c:'tmb',a:'end',s:2,n:2,hot:[2]})}
    ${D.txt(760,214,'cada N × d',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${D.grid({x:827,y:72,rows:8,cols:3,cell:11,gap:2,s:5,n:5,vals:blk(2,9),badge:false})}
    ${D.txt(820,128,'O',{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    <!-- carga dos blocos -->
    ${E([[536,176],[536,280]],{s:2,n:2})}
    ${E([[626,176],[626,280]],{s:2,n:2})}
    ${E([[716,176],[716,280]],{s:2,n:2})}
    ${D.txt(734,240,'carrega blocos',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    <!-- SRAM -->
    ${D.plate({x:496,y:250,w:432,h:284,label:'',s:2,n:2,hot:[2,3,4]})}
    ${D.txt(508,522,'SRAM do SM · 192 KB',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(537,293,'Qᵢ',{c:'tmb',s:2,n:2,hot:[2]})}${D.txt(627,293,'Kⱼ',{c:'tmb',s:2,n:2,hot:[2]})}${D.txt(717,293,'Vⱼ',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.grid({x:510,y:300,rows:4,cols:4,cell:12,gap:2,s:2,n:2,vals:(i,j)=>.55+.3*rv(i,j,1)})}
    ${D.grid({x:600,y:300,rows:4,cols:4,cell:12,gap:2,s:2,n:2,vals:(i,j)=>.55+.3*rv(i,j,2),badge:false})}
    ${D.grid({x:690,y:300,rows:4,cols:4,cell:12,gap:2,s:2,n:2,vals:(i,j)=>.55+.3*rv(i,j,3),badge:false})}
    ${D.txt(756,320,'B = 128',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(756,338,'linhas',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    <!-- escores no chip -->
    ${E([[537,354],[537,380],[569,380]],{s:3,n:3})}
    ${E([[627,354],[627,380],[595,380]],{s:3,n:3})}
    ${D.op({x:582,y:380,t:'×',s:3,n:3})}
    ${E([[582,393],[582,408]],{s:3,n:3,flow:false})}
    ${D.grid({x:555,y:410,rows:4,cols:4,cell:12,gap:2,s:3,n:3,vals:(i,j)=>att(i,j)})}
    ${D.txt(582,482,'Sᵢⱼ = QᵢKⱼᵀ/√d',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(582,500,'nunca vai à HBM',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- softmax online -->
    ${E([[609,437],[640,437]],{s:4,n:4,flow:false})}
    ${D.box({x:640,y:414,w:114,h:46,t:'softmax online',sub:'m, ℓ por linha',fs:12.5,s:4,n:4})}
    ${E([[717,354],[717,372],[790,372],[790,423]],{s:4,n:4,label:'Vⱼ',lx:756,ly:365})}
    ${E([[754,437],[776,437]],{s:4,n:4,flow:false})}
    ${D.op({x:790,y:437,t:'×',s:4,n:4})}
    ${E([[803,437],[816,437]],{s:4,n:4,flow:false})}
    ${D.grid({x:818,y:410,rows:4,cols:4,cell:12,gap:2,s:4,n:4,vals:(i,j)=>.4+.5*rv(i,j,6),badge:false})}
    ${D.txt(845,482,'Õᵢ acumula',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(845,500,'reescala por e^(m − m′)',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- escrita única -->
    ${E([[872,437],[912,437],[912,123],[866,123]],{s:5,n:5,thick:true,label:'grava Oᵢ',lx:906,ly:300,la:'end'})}
    ${D.txt(886,262,'1 vez',{c:'tmb',a:'end',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Atenção padrão', d:'$S$ e $P$ de $N\\times N$', cap:'A implementação ingênua calcula S = QKᵀ/√d e P = softmax(S) inteiras e as grava na memória da GPU (HBM). Com N = 4096, cada matriz tem 16,8 milhões de valores: 33,6 MB por cabeça em FP16.',
      ex:'4096^2\\times2\\,\\text{B}=33{,}6\\,\\text{MB por cabeça}'},
    {t:'Hierarquia', d:'SRAM × HBM', cap:'Numa A100, a SRAM dos multiprocessadores soma 20 MB a 19 TB/s, e a HBM tem 40 GB a 1,5 TB/s. A atenção é limitada por IO: o tempo vai em mover dados, não em fazer contas.',
      ex:'19/1{,}5\\approx13\\times\\text{ mais rápida},\\;2000\\times\\text{ menor}'},
    {t:'Tiling', d:'blocos de $B=128$', cap:'O FlashAttention corta Q, K e V em blocos de 128 linhas, pequenos o bastante para caber na SRAM. Cada bloco Qᵢ percorre todos os blocos Kⱼ e Vⱼ num laço, sem voltar à HBM no meio.',
      ex:'N=4096,\\;B=128\\;\\Rightarrow\\;32\\times32\\text{ blocos}'},
    {t:'Escores no chip', d:'$S_{ij}=Q_iK_j^\\top/\\sqrt d$', cap:'Cada bloco de escores Sᵢⱼ, de 128 × 128, é calculado na SRAM, usado e descartado. A matriz N × N completa nunca existe na memória: só um bloco dela por vez.',
      ex:'128\\times128\\times2\\,\\text{B}=32\\,\\text{KiB por bloco}'},
    {t:'Softmax online', d:'$m$ e $\\ell$ acumulados', cap:'Para normalizar sem ver a linha inteira, cada linha guarda o máximo m e a soma ℓ acumulados. Quando um bloco traz um máximo maior, o que já foi somado é reescalado por e^(m − m′), e o resultado é exato.',
      sym:[['m','máximo acumulado da linha'],['\\ell','soma das exponenciais, reescalada']]},
    {t:'Escrita única', d:'$O_i\\to$ HBM', cap:'Ao fim do laço, Õᵢ é dividido por ℓ e gravado na HBM uma única vez. A memória extra cai de O(N²) para O(N) e a atenção fica de 2 a 4 vezes mais rápida.',
      ex:'\\text{memória extra: }O(N^2)\\;\\to\\;O(N)', ms:5200}
  ],
  fm:[
    {n:0, tex:'S=\\frac{QK^{\\top}}{\\sqrt d}\\in\\mathbb{R}^{N\\times N},\\qquad O=\\operatorname{softmax}(S)\\,V', lbl:'atenção padrão: S e P materializadas na HBM'},
    {n:1, tex:'\\text{IO}_{\\text{padrão}}=\\Theta(Nd+N^2),\\quad\\text{IO}_{\\text{flash}}=\\Theta\\big(N^2d^2/M\\big)', lbl:'acessos à HBM (M = tamanho da SRAM), Teorema 2'},
    {n:2, tex:'Q=[Q_1;\\dots;Q_{T_r}],\\quad T_r=\\lceil N/B_r\\rceil', lbl:'tiling: blocos que cabem na SRAM'},
    {n:3, tex:'S_{ij}=\\frac{Q_iK_j^{\\top}}{\\sqrt d}\\in\\mathbb{R}^{B_r\\times B_c}', lbl:'bloco de escores, calculado e descartado no chip'},
    {n:4, tex:'\\ell^{(j)}=e^{m^{(j-1)}-m^{(j)}}\\ell^{(j-1)}+\\sum_k e^{s_k^{(j)}-m^{(j)}}', lbl:'softmax online: soma reescalada pelo novo máximo'},
    {n:4, tex:'m^{(j)}=\\max\\big(m^{(j-1)},\\,\\max_k s_k^{(j)}\\big)', lbl:'máximo acumulado por linha'},
    {n:5, tex:'O_i=\\operatorname{diag}\\big(\\ell_i\\big)^{-1}\\,\\tilde O_i\\;\\to\\;\\text{HBM}', lbl:'normalização final e escrita única'}
  ],
  charts:[
    {name:'Memória × comprimento', prov:'calc', note:'Memória por cabeça em FP16 pelas fórmulas da página: a matriz de atenção padrão ocupa N² × 2 bytes; o FlashAttention guarda só Q, K, V e O (4 · N · 128 · 2 bytes). Com 64k tokens, 8,6 GB contra 67 MB.',
      fn: api => { const ns = []; for (let n=1024; n<=65536; n*=Math.SQRT2) ns.push(Math.round(n));
        const sup = v => { const e = Math.round(Math.log10(v)); return '10'+String(e).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:1024, xmax:65536, ymin:1, ymax:1e4, xlog:true, ylog:true, xl:'comprimento N (tokens)', yl:'MB por cabeça', l:52,
          xt:[1024,4096,16384,65536], xf:v=>{ const k = v/1024; return String(k >= 10 ? Math.round(k) : Math.round(k*10)/10).replace('.',',')+'k'; }, yt:[1,10,100,1000,1e4], yf:v=>v>=1000?sup(v):String(v), endLabels:true, tf:v=>api.nf(v,1)+' MB',
          series:[{name:'padrão N²', pts:ns.map(n=>[n, n*n*2/1e6]), col:DL.SER[1]},{name:'Flash O(N)', pts:ns.map(n=>[n, n*128*2*4/1e6]), col:DL.SER[0]}],
          marks:[{x:4096, label:'4k'}]})(api); }},
    {name:'S por camada', prov:'calc', note:'Tamanho que a matriz de escores teria numa camada com 32 cabeças (32 · N² · 2 bytes). Em 32k tokens seriam 68,7 GB, mais que a HBM de uma A100 de 40 GB: sem blocos, contextos longos simplesmente não cabem.',
      fn: api => DL.C.bars({cats:['2k','4k','8k','16k','32k'], series:[{name:'GB por camada', vals:[2048,4096,8192,16384,32768].map(n=>32*n*n*2/1e9)}], dec:1, unit:' GB', xl:'GB de escores por camada (32 cabeças, FP16)', catHead:'Contexto', ref:{v:40, label:'HBM 40 GB'}, hl:[4]})(api)}
  ],
  cards:{
    oque:'Kernel de atenção exata que processa Q, K e V em blocos na SRAM, com softmax online, sem materializar a matriz N × N na HBM.',
    intuicao:'Em vez de imprimir a planilha inteira para depois somá-la, você soma bloco a bloco na calculadora e anota só o total corrente: mesmo resultado, muito menos papel.',
    quando:'Sempre que houver kernel disponível (SDPA do PyTorch, flash_attention_2); o ganho é maior no prefill e em contextos longos.',
    limite:'Depende de GPU e precisão suportadas (fp16/bf16); o decode com 1 token por vez ganha menos; a variante 3 exige Hopper.',
    custo:'Mesmos FLOPs da atenção padrão (até um pouco mais no backward, que recomputa S), mas acessos à HBM Θ(N²d²/M) em vez de Θ(Nd + N²).'
  },
  refs:[
    {k:'paper', t:'Dao, T.; Fu, D. Y.; Ermon, S.; Rudra, A.; Ré, C. (2022). FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness. NeurIPS 2022. arXiv:2205.14135.', u:'https://arxiv.org/abs/2205.14135'},
    {k:'paper', t:'Dao, T. (2023). FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning. ICLR 2024. arXiv:2307.08691.', u:'https://arxiv.org/abs/2307.08691'},
    {k:'paper', t:'Shah, J. et al. (2024). FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision. arXiv:2407.08608.', u:'https://arxiv.org/abs/2407.08608'},
    {k:'paper', t:'Milakov, M.; Gimelshein, N. (2018). Online normalizer calculation for softmax. arXiv:1805.02867.', u:'https://arxiv.org/abs/1805.02867'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'}
  ],
  books:[]
});
})();
