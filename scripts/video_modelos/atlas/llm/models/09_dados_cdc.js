/* Change Data Capture — delta entre snapshots, três estratégias (log, timestamp, trigger), log com checkpoint, pipeline só do delta
   e propagação de deleções. Exemplo: corpus de 10 000 docs crescendo 1%/dia (N_k = 10 000 (1 + 0,01 k)), 2% do corpus muda por dia.
   Dia 30: N = 13 000, |Δ| = 260; custo acumulado em 30 execuções: 346 500 (full) × 16 828 (CDC) = 20,6×. */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const N = k => 10000*(1+.01*k);
const cFull = n => { let s = 0; for (let k=1;k<=n;k++) s += N(k); return s; };
const cCdc = (n,p=.02) => { let s = N(1); for (let k=2;k<=n;k++) s += p*N(k); return s; };
const fmt = v => Math.round(v).toLocaleString('pt-BR');
/* grade de 6 × 8 = 48 documentos: 1 nova (index 20), 2 alteradas (index 9, 33), 1 removida (index 41) */
const NEW = 20, UPD = [9,33], DEL = 41;
const idx = (i,j)=>i*8+j;

DL.model({
  id:'cdc', name:'Change Data Capture', full:'Processar só o delta: snapshots, log de mudanças, checkpoint e deleções',
  authors:'Iusztin & Labonne (LLM Engineer\'s Handbook)', venue:'LLM Engineer\'s Handbook, Packt, 2024',
  fam:'dados', tipo:'sup', apps:['nlp','gen'],
  summary:'Sem CDC, cada execução relê o warehouse inteiro e recalcula todos os embeddings. Com CDC, a pipeline processa só o que mudou, e o custo acompanha a taxa de mudança.',
  diaTitle:'log de mudanças → checkpoint → pipeline só do delta',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const strat = [
      ['Baseada em log','oplog · change streams · Debezium','vê insert, update e delete','a mais robusta'],
      ['Timestamp','updated_at > checkpoint','simples, mas depende do relógio','deleção física some'],
      ['Triggers','gatilho no próprio banco','acopla a lógica à escrita','custo em cada write']
    ];
    const evs = ['#101 insert d17','#102 update d03','#103 update d29','#104 delete d11','#105 update d03'];
    return `
    <!-- 0: snapshots e delta -->
    ${D.plate({x:16,y:30,w:440,h:260,label:'SNAPSHOTS · DELTA',s:0,n:0,hot:[0]})}
    ${D.grid({x:36,y:68,rows:6,cols:8,cell:14,gap:2,s:0,n:0,vals:(i,j)=>idx(i,j)===NEW?0:.28,badge:false})}
    ${D.txt(99,182,'D(t−1) · 48 docs',{c:'tm',s:0,n:0,hot:[0]})}
    ${D.op({x:206,y:116,t:'Δ',s:0,n:0})}
    ${E([[168,116],[191,116]],{s:0,n:0,flow:false})}${E([[221,116],[244,116]],{s:0,n:0})}
    ${D.grid({x:250,y:68,rows:6,cols:8,cell:14,gap:2,s:0,n:0,vals:(i,j)=>{ const k = idx(i,j); return k===DEL ? 0 : (k===NEW?.97:(UPD.includes(k)?.78:.28)); },badge:false})}
    ${D.txt(313,182,'D(t) · 48 docs',{c:'tm',s:0,n:0,hot:[0]})}
    ${D.txt(236,210,'1 nova · 2 com hash diferente · 1 removida',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(236,236,'Δ = 3 upserts + 1 delete = 4 de 48 (8%)',{c:'tmb',s:0,n:0,hot:[0]})}
    ${D.txt(236,262,'o resto fica como está, sem reprocessar',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- 1: estratégias -->
    ${D.plate({x:476,y:30,w:452,h:260,label:'TRÊS ESTRATÉGIAS',s:1,n:1,hot:[1]})}
    ${strat.map((r,i)=>D.box({x:492,y:56+i*74,w:214,h:58,t:r[0],sub:r[1],fs:13,s:1,n:1,badge:i===0,c:i===0?'dark':''})
      + D.txt(722,80+i*74,r[2],{c:'t2',a:'start',s:1,n:1,hot:[1]})
      + D.txt(722,100+i*74,r[3],{c:i===0?'tmb':'t2',a:'start',s:1,n:1,hot:[1]})).join('')}
    <!-- 2: log + checkpoint -->
    ${D.plate({x:16,y:310,w:440,h:250,label:'LOG · CHECKPOINT',s:2,n:2,hot:[2]})}
    ${D.tokens({id:'log',x:34,y:340,words:evs,w:150,h:24,gap:8,dir:'v',s:2,n:2,hotf:i=>i>=2?[2]:[]})}
    ${D.txt(109,515,'ordem de escrita',{c:'t2',s:2,n:2,hot:[2]})}
    ${E([[184,396],[250,396]],{s:2,n:2})}
    ${D.box({x:250,y:366,w:192,h:44,t:'consumidor',sub:'lê a partir do token',fs:13,s:2,n:2,badge:false})}
    ${E([[346,410],[346,432]],{s:2,n:2})}
    ${D.box({x:250,y:434,w:192,h:44,t:'resume token',sub:'checkpoint = #102',fs:13,s:2,n:2,badge:false,c:'dark'})}
    ${D.txt(346,506,'retoma sem perder eventos',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(346,530,'lag = 105 − 102 = 3 eventos',{c:'tmb',s:2,n:2,hot:[2]})}
    <!-- 3: pipeline só do delta -->
    ${D.plate({x:476,y:310,w:230,h:250,label:'PIPELINE DO DELTA',s:3,n:3,hot:[3]})}
    ${['limpeza','chunking','embedding'].map((t,i)=>D.box({x:531,y:338+i*38,w:120,h:28,t:t,fs:12.5,s:3,n:3,badge:i===0})
      + (i<2 ? E([[591,366+i*38],[591,376+i*38]],{s:3,n:3,flow:false}) : '')).join('')}
    ${D.txt(591,466,'dia 30: docs processados',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.bars({x:546,y:478,w:90,h:34,vals:[13000,260],max:13000,gap:20,labels:['full','CDC'],vlabels:['13 000','260'],s:3,n:3})}
    ${D.txt(591,540,'custo segue a taxa de mudança',{c:'tmb',s:3,n:3,hot:[3],size:10.5})}
    <!-- 4: deleções -->
    ${D.plate({x:718,y:310,w:210,h:250,label:'DELEÇÕES',s:4,n:4,hot:[4]})}
    ${D.box({x:734,y:340,w:178,h:34,t:'#104 delete d11',fs:12.5,s:4,n:4,c:'dark'})}
    ${E([[823,374],[823,398]],{s:4,n:4})}
    ${D.box({x:734,y:400,w:178,h:46,t:'remove os vetores',sub:'filtro doc_id = d11',fs:12.5,s:4,n:4,badge:false})}
    ${E([[823,446],[823,470]],{s:4,n:4})}
    ${D.box({x:734,y:472,w:178,h:40,t:'direito ao esquecimento',fs:11.5,s:4,n:4,badge:false,c:'soft'})}
    ${D.txt(823,536,'timestamp não vê esta linha',{c:'t2',s:4,n:4,hot:[4]})}
    `;
  },
  steps:[
    {t:'Snapshots e delta', d:'$\\Delta_t$', cap:'CDC compara o estado atual com o anterior e propaga só a diferença. Entre dois snapshots de 48 documentos, 1 é nova, 2 têm hash diferente e 1 saiu: <b>4 mudanças</b>, 8% do total.',
      ex:'|\\Delta_t|=1+2+1=4\\ \\text{de}\\ 48'},
    {t:'Três estratégias', d:'log, timestamp, trigger', cap:'A <b>baseada em log</b> (oplog, change streams, Debezium) é a mais robusta e vê as deleções. Timestamp é simples, mas depende do relógio e não enxerga deleções físicas; triggers acoplam a lógica ao banco.',
      ex:'\\Delta_t=\\{d:\\ \\text{updated\\_at}>c_{t-1}\\}'},
    {t:'Log e checkpoint', d:'resume token', cap:'O consumidor lê o log em ordem e salva o <b>resume token</b> do último evento processado. Com o checkpoint no #102 e o log até o #105, o lag é de 3 eventos e nada se perde numa retomada.',
      ex:'c_t=102,\\ L=105-102=3'},
    {t:'Pipeline do delta', d:'limpa, chunka, embeda', cap:'A feature pipeline limpa, quebra em chunks e calcula embeddings <b>só dos documentos do delta</b>. No dia 30, são 260 documentos em vez de 13 000, e o custo acompanha a taxa de mudança.',
      ex:'0{,}02\\times13\\,000=260'},
    {t:'Deleções', d:'saem do vector DB', cap:'Uma deleção no log precisa chegar ao vector DB: os vetores do documento removido saem do Qdrant, o que também atende o <b>direito ao esquecimento</b>. CDC por timestamp perderia este evento.',
      sym:[['\\text{del}_t','documentos removidos em t'],['V_t','vetores no vector DB']]}
  ],
  fm:[
    {n:0, tex:'\\Delta_t=(D_t\\setminus D_{t-1})\\cup\\{d:\\ h_t(d)\\neq h_{t-1}(d)\\}', lbl:'delta: documentos novos ou com hash diferente'},
    {n:1, tex:'\\Delta_t=\\{d:\\ \\text{updated\\_at}(d)>c_{t-1}\\}', lbl:'estratégia por timestamp (c = checkpoint)'},
    {n:2, tex:'c_t=\\max_{e\\in\\Delta_t}\\operatorname{seq}(e)', lbl:'resume token: maior sequência processada'},
    {n:2, tex:'L=\\operatorname{seq}_{\\text{fim}}-c_t', lbl:'lag da fila de mudanças (eventos pendentes)'},
    {n:3, tex:'C_{\\text{full}}(n)=\\sum_{k=1}^{n}N_k', lbl:'custo acumulado reprocessando tudo'},
    {n:3, tex:'C_{\\text{CDC}}(n)=N_1+\\sum_{k=2}^{n}|\\Delta_k|', lbl:'custo acumulado só com os deltas'},
    {n:4, tex:'V_t=V_{t-1}\\setminus\\{v:\\ \\operatorname{doc}(v)\\in\\text{del}_t\\}', lbl:'vetores de documentos removidos saem do índice'}
  ],
  charts:[
    {name:'Custo acumulado', prov:'calc', note:'Docs processados em 30 execuções, com corpus de 10 mil documentos crescendo 1% ao dia e 2% mudando por dia. Full refresh: 346 500; CDC: 16 828, ou 20,6 vezes menos; a distância só cresce.',
      fn: api => { const ks = Array.from({length:30},(_,i)=>i+1);
        return DL.C.lines({xmin:1, xmax:30, ymin:0, ymax:360000, xl:'execuções (dias)', yl:'docs processados (mil)', xt:[1,5,10,15,20,25,30], yt:[0,100000,200000,300000], xf:v=>String(v), yf:v=>String(v/1000), tf:v=>api.nf(v,0),
          series:[{name:'full', pts:ks.map(n=>[n,cFull(n)]), col:DL.SER[1]},{name:'CDC', pts:ks.map(n=>[n,cCdc(n)]), col:DL.SER[0]}],
          endLabels:true, marks:[{x:30, label:'dia 30'}]})(api); }},
    {name:'Economia × taxa', prov:'calc', note:'No dia 30 (13 000 documentos), a pipeline com CDC processa taxa × 13 000 em vez de 13 000: a economia por execução é 1/taxa. Com 0,5% de mudança, 200 vezes; com 20%, 5 vezes.',
      fn: api => DL.C.bars({cats:['0,5%','2%','5%','10%','20%'], series:[{name:'economia por execução', vals:[.005,.02,.05,.1,.2].map(p=>1/p)}], dec:0, unit:'×', xl:'economia por execução (vezes)', catHead:'Taxa de mudança', hl:[1]})(api)}
  ],
  cards:{
    oque:'Captura de inserções, atualizações e deleções na fonte para que a feature pipeline processe deltas, não o warehouse inteiro, a cada execução.',
    intuicao:'É reler só as páginas que o autor mexeu, em vez de reler o livro todo toda manhã: o marcador (checkpoint) diz onde você parou.',
    quando:'Corpus grande que muda aos poucos e alimenta RAG: chunking e embeddings são caros demais para refazer tudo a cada execução.',
    limite:'Timestamp não enxerga deleções físicas e depende de relógios; o livro usa batch simplificado (ZenML), compatível com streaming.',
    custo:'Operar o log (oplog, Debezium), guardar checkpoints e propagar deleções ao vector DB; em troca, custo proporcional à mudança.'
  },
  refs:[
    {k:'paper', t:'MongoDB. Change Streams.', u:'https://www.mongodb.com/docs/manual/changeStreams/'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Debezium documentation.', u:'https://debezium.io/documentation/'}
  ],
  books:[]
});
})();
