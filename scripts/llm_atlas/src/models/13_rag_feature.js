/* RAG Feature Pipeline — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 4 (Figura 4.9 e implementação: leitura incremental
   do MongoDB, limpeza, chunking, embeddings, carga no Qdrant e artefato offline, orquestrados com ZenML). Origem do RAG: Lewis et al. (2020).
   HNSW: Malkov & Yashunin (2018). Fórmulas exatas: nº de chunks com sobreposição, cobertura de trechos, memória do índice
   (estimativa: n·(d·b + 2m·4) bytes, sem payload). Todos os NÚMEROS do exemplo (documentos, alterações, tempos) são ILUSTRATIVOS.
   Gráficos: CALC (aritmética e enumeração exatas com as constantes). */
(function(){
const U = DL.util, nf = U.nf;
/* ---------- exemplo ---------- */
const CH = {c:512, o:64, d:1024, b:4, m:16};                   // chunk, sobreposição, dimensão, bytes/componente, m do HNSW
const S = CH.c - CH.o;                                          // passo (stride)
const nChunks = (L, c, o) => L <= c ? 1 : Math.ceil((L - o) / (c - o));
const CATS = [{k:'artigos',n:61,L:1800,ch:4},{k:'posts',n:276,L:220,ch:12},{k:'código',n:30,L:3500,ch:2}];
CATS.forEach(c => { c.per = nChunks(c.L, CH.c, CH.o); c.chunks = c.n * c.per; c.dchunks = c.ch * c.per; });
const NDOC = CATS.reduce((a,c)=>a+c.n,0), NCH = CATS.reduce((a,c)=>a+c.chunks,0);
const DELTA = CATS.reduce((a,c)=>a+c.ch,0), DCH = CATS.reduce((a,c)=>a+c.dchunks,0);   // docs e chunks alterados
const TOKFULL = NCH * CH.c, TOKINC = DCH * CH.c, THRU = 8000;                         // tokens embutidos; tokens/s do encoder
const LD = 1800, CHK = Array.from({length:nChunks(LD,CH.c,CH.o)}, (_,i) => [i * S, Math.min(i * S + CH.c, LD)]);
const CLEAN = {before:1800, after:1650};
const bytesVec = (b, m) => CH.d * b + 2 * m * 4;
const MEM = NCH * bytesVec(CH.b, CH.m);
const ROWS = [['d098','posts','08/12'],['d099','art.','09/12'],['d100','posts','11/12'],['d101','cód.','12/12'],['d102','posts','12/12']];
const LAST = '10/12';
const coverage = (f, c, o, L) => { const s = c - o; let ok = 0, tot = 0;
  for (let p = 0; p + f <= L; p++){ tot++; for (let i = 0; i * s < L; i++){ const a = i * s, e = Math.min(a + c, L); if (a <= p && p + f <= e){ ok++; break; } } }
  return ok / tot; };
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'rag_feature', name:'RAG Feature Pipeline', full:'Leitura incremental, limpeza, chunking com sobreposição, embeddings e carga no Qdrant, orquestrados como pipeline em lote',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 4 (Packt)",
  tipo:'livro', apps:['dados'],
  summary:`O feature pipeline do RAG prepara a memória que o retrieval vai consultar. Ele lê só o que mudou no MongoDB (${DELTA} de ${NDOC} documentos), limpa, corta em chunks de ${CH.c} tokens com sobreposição de ${CH.o}, gera um vetor de ${nf(CH.d,0)} dimensões por chunk e faz upsert no Qdrant. Com isso embute ${nf(TOKINC/1000,1)} mil tokens em vez de ${nf(TOKFULL/1000,0)} mil por execução, ${nf(TOKFULL/TOKINC,0)} vezes menos.`,
  diaTitle:'MongoDB → query incremental (CDC) → limpeza → chunking → embeddings + metadados → upsert → Qdrant e artefato offline',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const pl = (x,y,key,n) => D.plate({x,y,w:216,h:250,label:key,tw:tw(key),s:n,n,hot:[n]});
    const code = (x,y,w,h,n,lines) => `<g ${D.dat({s:n,n,hot:[n]})}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/>${lines.map((t,i)=>`<text class="tm" x="${x+8}" y="${y+16+i*15}" style="font-size:10px">${t}</text>`).join('')}</g>`;
    const X = [18,254,490,726], YT = 18, YB = 292;
    let g = '';
    /* 1 · MongoDB */
    g += pl(X[0],YT,'MONGODB (RAW)',0);
    g += T(X[0]+14,48,'id',0,{c:'tmb',size:10}) + T(X[0]+62,48,'categoria',0,{c:'tmb',size:10}) + T(X[0]+142,48,'updated_at',0,{c:'tmb',size:10});
    ROWS.forEach((r,i)=>{ const y = 56 + i * 23, nw = i >= 2;
      g += rc(X[0]+8,y,200,20,0,'var(--bc)',nw?.2:.06);
      g += T(X[0]+14,y+14,r[0],0,{size:10,c:nw?'tmb':'tm'}) + T(X[0]+62,y+14,r[1],0,{size:10}) + T(X[0]+142,y+14,r[2],0,{size:10,c:nw?'tmb':'tm'}); });
    g += ln(X[0]+8,56+2*23-1.5,X[0]+208,56+2*23-1.5,0,{col:'#5f6b78',dash:'3 3',hot:[0]});
    g += T(X[0]+14,190,'last_run = '+LAST+'; os 3 últimos mudaram',0,{c:'t1',size:10});
    g += T(X[0]+14,220,'N = '+NDOC+' documentos no warehouse',0,{c:'t2',size:10}) + T(X[0]+14,236,'(saída da coleta, já sem duplicatas)',0,{c:'t2',size:10});
    g += Bd(X[0],YT,0);
    /* 2 · CDC */
    g += pl(X[1],YT,'QUERY / CDC',1);
    g += code(X[1]+12,44,192,46,1,['find({ updated_at:','  { $gt: last_run } })']);
    g += T(X[1]+14,112,'Δ = '+DELTA+' de '+NDOC+' docs ('+nf(DELTA/NDOC*100,1)+'%)',1,{c:'tmb',size:10.5});
    g += T(X[1]+14,134,'tokens a embutir por execução',1,{c:'t2',size:10});
    g += T(X[1]+14,154,'completo',1,{size:10,c:'t2'}) + rc(X[1]+70,145,120,10,1,'#c7ced6',.85) + T(X[1]+196,154,nf(TOKFULL/1000,0)+' k',1,{size:9.5,a:'end',c:'t2'});
    g += T(X[1]+14,172,'incremental',1,{size:10,c:'t2'}) + rc(X[1]+70,163,120*TOKINC/TOKFULL,10,1,'var(--bc)',.85) + T(X[1]+70+120*TOKINC/TOKFULL+6,172,nf(TOKINC/1000,1)+' k',1,{size:9.5,c:'t2'});
    g += T(X[1]+14,200,nf(TOKFULL/TOKINC,1)+'× menos custo de embedding',1,{c:'tmb',size:10});
    g += T(X[1]+14,224,'depois: last_run ← max(updated_at)',1,{c:'t2',size:10}) + T(X[1]+14,240,'sem reprocessar o corpus inteiro',1,{c:'t2',size:10});
    g += D.edge([[X[0]+216,143],[X[1],143]],{s:1,n:1});
    g += Bd(X[1],YT,1);
    /* 3 · cleaning */
    g += pl(X[2],YT,'CLEANING',2);
    g += code(X[2]+12,44,192,32,2,['<p>RAG  é… https://t.co/x</p>'.replace(/</g,'&lt;').replace(/>/g,'&gt;')]);
    g += D.edge([[X[2]+108,76],[X[2]+108,92]],{s:2,n:2,flow:false});
    g += code(X[2]+12,92,192,32,2,['RAG é…']);
    ['remover HTML e URLs','normalizar Unicode (NFKC)','colapsar espaços e quebras'].forEach((t,i)=>{ g += T(X[2]+14,150+i*18,'· '+t,2,{c:'t1',size:10.5}); });
    g += T(X[2]+14,226,'tokens: '+nf(CLEAN.before,0)+' → '+nf(CLEAN.after,0)+' ('+nf((CLEAN.after/CLEAN.before-1)*100,0)+'%)',2,{c:'tmb',size:10.5});
    g += T(X[2]+14,246,'embedding não conserta texto sujo',2,{c:'t2',size:10});
    g += D.edge([[X[1]+216,143],[X[2],143]],{s:2,n:2});
    g += Bd(X[2],YT,2);
    /* 4 · chunking */
    g += pl(X[3],YT,'CHUNKING',3);
    g += T(X[3]+14,46,'documento de '+nf(LD,0)+' tokens',3,{c:'t2',size:10});
    g += rc(X[3]+14,52,188,8,3,'#c7ced6',.9);
    const sc = 188 / LD;
    CHK.forEach(([a,e],i)=>{ const y = 70 + i * 22;
      g += rc(X[3]+14+a*sc,y,(e-a)*sc,14,3,'var(--bc)',.78);
      if (i > 0){ const pe = CHK[i-1][1]; g += rc(X[3]+14+a*sc,y,(pe-a)*sc,14,3,'#fff',.55); }
      g += T(X[3]+16+a*sc,y+11,'c'+(i+1),3,{size:9.5,c:'t1'}); });
    g += T(X[3]+14,170,'c = '+CH.c+' · o = '+CH.o+' → passo '+S,3,{c:'tmb',size:10});
    g += T(X[3]+14,188,'faixa clara = sobreposição: um fato',3,{c:'t1',size:10}) + T(X[3]+14,202,'na fronteira aparece nos dois',3,{c:'t1',size:10});
    g += T(X[3]+14,226,'n = ⌈(L − o)/(c − o)⌉ = '+nChunks(LD,CH.c,CH.o),3,{c:'tmb',size:10});
    g += T(X[3]+14,246,'posts curtos viram 1 chunk',3,{c:'t2',size:10});
    g += D.edge([[X[2]+216,143],[X[3],143]],{s:3,n:3});
    g += Bd(X[3],YT,3);
    /* 5 · embeddings + metadata */
    g += pl(X[0],YB,'EMBEDDING + METADADOS',4);
    g += D.box({x:X[0]+14,y:318,w:188,h:30,t:'chunk (≤ '+CH.c+' tokens)',s:4,n:4,badge:false,fs:11});
    g += D.edge([[X[0]+60,348],[X[0]+60,362]],{s:4,n:4,flow:false}) + D.edge([[X[0]+156,348],[X[0]+156,362]],{s:4,n:4,flow:false});
    g += T(X[0]+14,374,'E(chunk) ∈ ℝ^'+nf(CH.d,0),4,{c:'tmb',size:10});
    const r4 = U.rng(404);
    g += D.vec({x:X[0]+14,y:382,len:12,cell:9,gap:1,dir:'h',vals:Array.from({length:12},()=>.15+.8*r4()),s:4,n:4,frame:false,badge:false});
    g += T(X[0]+14,410,'‖e‖ = 1: cosseno = produto interno',4,{c:'t2',size:10});
    g += code(X[0]+14,420,188,48,4,['{ doc_id, category,','  chunk_idx, source }']);
    g += T(X[0]+14,488,'ponto = (id, vetor, metadados)',4,{c:'t1',size:10.5});
    g += T(X[0]+14,506,'metadados: filtro por categoria',4,{c:'t2',size:10}) + T(X[0]+14,522,'e procedência de cada trecho',4,{c:'t2',size:10});
    g += D.edge([[X[3]+108,268],[X[3]+108,280],[X[0]+176,280],[X[0]+176,292]],{s:4,n:4});
    g += Bd(X[0],YB,4);
    /* 6 · load */
    g += pl(X[1],YB,'LOAD (UPSERT)',5);
    g += code(X[1]+12,318,192,62,5,['id = hash(doc_id, i)','delete(doc_id ∈ Δ)','upsert(points, lote=100)']);
    g += T(X[1]+14,404,DCH+' pontos novos em '+Math.ceil(DCH/100)+' lote',5,{c:'tmb',size:10.5});
    g += T(X[1]+14,428,'idempotente: rodar de novo',5,{c:'t1',size:10}) + T(X[1]+14,444,'dá o mesmo estado final',5,{c:'t1',size:10});
    g += T(X[1]+14,470,'apagar os chunks antigos do doc',5,{c:'t2',size:10}) + T(X[1]+14,486,'evita fantasmas se o texto encolheu',5,{c:'t2',size:10});
    g += D.edge([[X[0]+216,417],[X[1],417]],{s:5,n:5});
    g += Bd(X[1],YB,5);
    /* 7 · Qdrant + artefato */
    g += pl(X[2],YB,'QDRANT E ARTEFATO',6);
    g += T(X[2]+14,326,'Qdrant · coleções',6,{c:'tmb',size:10.5});
    const mxn = Math.max(...CATS.map(c=>c.chunks));
    CATS.forEach((c,i)=>{ const y = 336 + i * 22; g += T(X[2]+14,y+13,c.k,6,{size:10.5}) + rc(X[2]+66,y+3,104*c.chunks/mxn,11,6,'var(--bc)',.8) + T(X[2]+66+104*c.chunks/mxn+5,y+13,String(c.chunks),6,{size:9.5,c:'t2'}); });
    g += T(X[2]+14,414,'n = '+NCH+' · memória ≈ '+nf(MEM/1e6,1)+' MB',6,{c:'t1',size:10});
    g += T(X[2]+14,430,'n·(d·4 + 2m·4) B, m = '+CH.m,6,{c:'t2',size:10});
    g += ln(X[2]+14,444,X[2]+202,444,6,{col:'#c9d1d9'});
    g += D.box({x:X[2]+14,y:456,w:188,h:34,t:'artefato ZenML (offline)',sub:'snapshot versionado p/ treino',s:6,n:6,badge:false,fs:11,fs2:9.5});
    g += T(X[2]+14,512,'online serve o RAG; offline serve',6,{c:'t2',size:10}) + T(X[2]+14,528,'o dataset de fine-tuning',6,{c:'t2',size:10});
    g += D.edge([[X[1]+216,417],[X[2],417]],{s:6,n:6});
    g += Bd(X[2],YB,6);
    /* 8 · ZenML */
    g += pl(X[3],YB,'ORQUESTRAÇÃO',7);
    ['query','clean','chunk'].forEach((t,i)=>{ g += D.box({x:X[3]+14+i*66,y:318,w:56,h:26,t,s:7,n:7,badge:false,fs:10.5}); if (i < 2) g += D.edge([[X[3]+70+i*66,331],[X[3]+80+i*66,331]],{s:7,n:7,flow:false}); });
    ['embed','load'].forEach((t,i)=>{ g += D.box({x:X[3]+14+i*66,y:354,w:56,h:26,t,s:7,n:7,badge:false,fs:10.5}); });
    g += D.edge([[X[3]+70,367],[X[3]+80,367]],{s:7,n:7,flow:false});
    g += T(X[3]+146,371,'← DAG',7,{c:'t2',size:10});
    g += T(X[3]+14,406,'agenda: cron diário, com retry',7,{c:'t1',size:10}) + T(X[3]+14,422,'cada step vira artefato rastreado',7,{c:'t1',size:10});
    g += T(X[3]+14,452,'T ≈ '+nf(TOKINC/THRU,1)+' s por execução',7,{c:'tmb',size:10.5});
    g += T(X[3]+14,470,'completo seria '+nf(TOKFULL/THRU,0)+' s',7,{c:'t2',size:10}) + T(X[3]+14,486,'(embedding a '+nf(THRU,0)+' tok/s)',7,{c:'t2',size:10});
    g += T(X[3]+14,512,'batch, não streaming: o corpus muda',7,{c:'t2',size:10}) + T(X[3]+14,528,'devagar, então não precisa de tempo real',7,{c:'t2',size:10});
    g += D.edge([[X[2]+216,417],[X[3],417]],{s:7,n:7});
    g += Bd(X[3],YB,7);
    return g;
  },
  steps:[
    {t:'MongoDB', d:'$\\mathcal{D}=\\{d_i\\}_{i=1}^{N}$', cap:`O RAG não começa no vector DB: começa no <b>data warehouse</b>. O MongoDB guarda os ${NDOC} documentos já coletados e deduplicados, cada um com categoria e carimbo de atualização (<code>updated_at</code>). É esse carimbo que permite saber, em cada execução, o que é novo e o que mudou desde a última vez.`,
      sym:[['d_i','documento bruto'],['N','documentos no warehouse']]},
    {t:'Query incremental (CDC)', d:'$\\Delta=\\{d:\\ u(d)>t_{run}\\}$', cap:`O pipeline é em <b>lote</b>, mas incremental: consulta só os documentos criados ou alterados depois da última execução (<b>CDC</b>, change data capture, aproximado por <code>updated_at</code>). No exemplo, Δ = ${DELTA} de ${NDOC} documentos (${nf(DELTA/NDOC*100,1)}%). Como o custo do embedding é proporcional aos tokens, isso evita reprocessar quase tudo: ${nf(TOKINC/1000,1)} mil tokens em vez de ${nf(TOKFULL/1000,0)} mil.`,
      sym:[['u(d)','updated_at do documento'],['t_{run}','instante da última execução bem-sucedida']], ex:`\\tfrac{${TOKFULL}}{${TOKINC}}\\approx${nf(TOKFULL/TOKINC,1).replace(',','{,}')}\\times\\ \\text{menos tokens}`},
    {t:'Cleaning', d:'$\\tilde d=\\mathrm{clean}(d)$', cap:`A limpeza remove HTML, URLs e ruído, normaliza o Unicode e colapsa espaços. O texto de um documento cai de ${nf(CLEAN.before,0)} para ${nf(CLEAN.after,0)} tokens (${nf((1-CLEAN.after/CLEAN.before)*100,0)}% a menos). Um embedding <b>não corrige</b> texto sujo: ruído vira vetor, e vetor ruidoso vira recuperação ruim. Cada categoria (artigo, post, código) tem um <b>handler</b> próprio.`,
      sym:[['\\tilde d','documento limpo'],['\\mathrm{clean}','normalização: HTML, URLs, Unicode, espaços']]},
    {t:'Chunking', d:'$n=\\lceil\\tfrac{L-o}{c-o}\\rceil$', cap:`O <b>chunk</b> é a unidade de memória: o que o retrieval consegue devolver. Cada documento é cortado em janelas de c = ${CH.c} tokens que andam de ${S} em ${S} (passo c − o), com sobreposição o = ${CH.o}, para que um fato na fronteira apareça inteiro em ao menos um chunk. Um artigo de ${nf(LD,0)} tokens vira ${nChunks(LD,CH.c,CH.o)} chunks; um post de ${CATS[1].L} tokens, um só.`,
      sym:[['L','tokens do documento'],['c','tamanho do chunk'],['o','sobreposição'],['c-o','passo da janela']], ex:`n=\\lceil\\tfrac{${LD}-${CH.o}}{${CH.c}-${CH.o}}\\rceil=\\lceil ${nf((LD-CH.o)/S,2).replace(',','{,}')}\\rceil=${nChunks(LD,CH.c,CH.o)}`},
    {t:'Embeddings e metadados', d:'$e=E(x)/\\|E(x)\\|$', cap:`Cada chunk passa por um <b>bi-encoder</b> E e vira um vetor de ${nf(CH.d,0)} dimensões, normalizado para que o produto interno seja o cosseno. Junto vão os <b>metadados</b>: documento de origem, categoria, posição do chunk e fonte. O vetor responde “o que se parece com isto?”; os metadados permitem filtrar por categoria e rastrear a procedência de cada trecho.`,
      sym:[['E','modelo de embedding'],['e','vetor unitário do chunk'],['d','dimensão (1.024)']]},
    {t:'Load (upsert)', d:'$\\mathrm{id}=h(\\mathrm{doc},i)$', cap:`A carga é um <b>upsert</b> idempotente: o id de cada ponto é um hash do documento e da posição do chunk, e antes de inserir apaga-se o que existia daquele documento, para não sobrar “fantasma” se o texto encolheu. Rodar duas vezes dá o mesmo estado. Os ${DCH} pontos desta execução cabem em ${Math.ceil(DCH/100)} lote de 100.`,
      sym:[['h','função hash estável'],['i','índice do chunk no documento']]},
    {t:'Qdrant e artefato', d:'$M\\approx n\\,(d\\,b+2m\\cdot4)$', cap:`Uma só feature pipeline alimenta duas cargas. O <b>Qdrant</b> é o armazenamento online que serve a busca do RAG: ${nf(NCH,0)} chunks, cerca de ${nf(MEM/1e6,1)} MB entre vetores e grafo HNSW (m = ${CH.m}). O <b>artefato ZenML</b> é o snapshot offline versionado, que alimenta datasets e treinamento sem tocar no banco de produção.`,
      sym:[['n','chunks'],['b','bytes por componente'],['m','conexões por nó do HNSW']], ex:`M\\approx${NCH}\\cdot(${CH.d}\\cdot4+2\\cdot${CH.m}\\cdot4)\\approx${nf(MEM/1e6,1).replace(',','{,}')}\\ \\mathrm{MB}`},
    {t:'Orquestração', d:'$T\\approx|\\Delta|\\,c\\,/\\,\\nu$', cap:`O <b>ZenML</b> encadeia os steps (query, clean, chunk, embed, load) num DAG agendado, com retry e artefatos rastreados. É um pipeline em lote porque o corpus muda devagar: com um encoder a ${nf(THRU,0)} tokens/s, a execução incremental leva cerca de ${nf(TOKINC/THRU,1)} s de embedding, contra ${nf(TOKFULL/THRU,0)} s de uma reconstrução completa.`,
      sym:[['\\nu','tokens por segundo do encoder'],['|\\Delta|','chunks alterados']], ex:`T\\approx\\tfrac{${TOKINC}}{${THRU}}\\approx${nf(TOKINC/THRU,1).replace(',','{,}')}\\ \\mathrm{s}`, ms:5200}
  ],
  fm:[
    {n:1, tex:'\\Delta=\\{\\,d\\in\\mathcal{D}:\\ \\mathrm{updated\\_at}(d)>t_{run}\\,\\}', lbl:'leitura incremental (CDC)'},
    {n:2, tex:'\\tilde d=\\mathrm{NFKC}\\big(\\mathrm{strip}_{HTML,URL}(d)\\big),\\quad |\\tilde d|<|d|', lbl:'limpeza'},
    {n:3, tex:'n=\\Big\\lceil\\frac{L-o}{c-o}\\Big\\rceil,\\qquad x_i=\\tilde d\\,[\\,i(c-o):\\ i(c-o)+c\\,)', lbl:'chunking com sobreposição'},
    {n:3, tex:'P_{cob}(f)=\\frac{\\#\\{p:\\ \\exists i,\\ i(c-o)\\le p,\\ p+f\\le i(c-o)+c\\}}{L-f+1}\\ \\ (=1\\ \\text{se}\\ f\\le o)', lbl:'cobertura de um trecho de f tokens', hot:[3]},
    {n:4, tex:'e_i=\\frac{E(x_i)}{\\|E(x_i)\\|}\\in\\mathbb{R}^{d},\\qquad \\cos(e_i,e_q)=e_i\\cdot e_q', lbl:'embedding normalizado'},
    {n:5, tex:'\\mathrm{id}_{j,i}=h(\\mathrm{doc}_j,\\,i),\\qquad \\mathrm{estado}=\\mathrm{upsert}\\big(\\mathrm{delete}(\\Delta),\\ \\text{pontos}\\big)', lbl:'upsert idempotente'},
    {n:6, tex:'M\\approx n\\,\\big(d\\,b+2m\\cdot4\\big)\\ \\text{bytes}', lbl:'memória do índice (vetores + grafo HNSW)'},
    {n:7, tex:'T_{emb}\\approx\\frac{|\\Delta_{chunks}|\\,c}{\\nu},\\qquad \\text{ganho}=\\frac{n\\,c}{|\\Delta_{chunks}|\\,c}', lbl:'tempo e ganho do incremental', hot:[1,7]}
  ],
  charts:[
    {name:'Cobertura × sobreposição', prov:'calc', note:`<b>Enumeração exata</b> sobre um documento de L = ${nf(LD,0)} tokens com chunks de c = ${CH.c}: para cada trecho de f tokens (todas as posições possíveis), verifica se algum chunk o contém inteiro. Sem sobreposição, trechos de ${nf(256,0)} tokens são cobertos em ${nf(coverage(256,CH.c,0,LD)*100,0)}% das posições; com o = ${CH.o}, ${nf(coverage(256,CH.c,CH.o,LD)*100,0)}%; com o = 128, ${nf(coverage(256,CH.c,128,LD)*100,0)}%. Para f ≤ o a cobertura é 100%.`,
      fn: api => { const fs = Array.from({length:32},(_,i)=>(i+1)*16);
        return DL.C.lines({series:[
          {name:'o = 0', pts:fs.map(f=>[f, coverage(f,CH.c,0,LD)*100]), col:DL.SER[5], w:2.2, dash:[5,4]},
          {name:'o = '+CH.o, pts:fs.map(f=>[f, coverage(f,CH.c,CH.o,LD)*100]), col:DL.SER[0], w:2.6},
          {name:'o = 128', pts:fs.map(f=>[f, coverage(f,CH.c,128,LD)*100]), col:DL.SER[2], w:2.2}],
          xmin:16, xmax:512, ymin:0, ymax:100, xt:[16,128,256,384,512], xl:'tamanho do trecho relevante f (tokens)', yl:'cobertura (% das posições)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%'})(api); }},
    {name:'Nº de chunks × o', prov:'calc', note:`<b>Cálculo exato</b> de n = ⌈(L − o)/(c − o)⌉ para um documento de ${nf(LD,0)} tokens. A sobreposição não é grátis: com c = ${CH.c}, passar de o = 0 para o = 120 leva de ${nChunks(LD,CH.c,0)} para ${nChunks(LD,CH.c,120)} chunks e aumenta em ${nf((nChunks(LD,CH.c,120)/nChunks(LD,CH.c,0)-1)*100,0)}% o que se embute e armazena. Os saltos são os degraus do teto. Com c = 256 o efeito é maior: o = 120 já exige ${nChunks(LD,256,120)} chunks. Com c = 1.024 o documento cabe em 2.`,
      fn: api => { const os = Array.from({length:16},(_,i)=>i*8);
        return DL.C.lines({series:[
          {name:'c = 256', pts:os.map(o=>[o, nChunks(LD,256,o)]), col:DL.SER[1], w:2.2},
          {name:'c = 512', pts:os.map(o=>[o, nChunks(LD,512,o)]), col:DL.SER[0], w:2.6},
          {name:'c = 1.024', pts:os.map(o=>[o, nChunks(LD,1024,o)]), col:DL.SER[2], w:2.2}],
          xmin:0, xmax:120, ymin:0, ymax:14, xt:[0,30,60,90,120], xl:'sobreposição o (tokens)', yl:'chunks por documento', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)+' chunks', marks:[{x:CH.o, label:'o = '+CH.o}]})(api); }},
    {name:'Memória do índice', prov:'calc', note:`<b>Estimativa por fórmula</b>: M ≈ n·(d·b + 2m·4) bytes, com d = ${nf(CH.d,0)}, m = ${CH.m} (grafo HNSW de 2m vizinhos de 4 B por vetor, na camada base), sem payload nem overhead do banco. Float32: ${nf(bytesVec(4,CH.m),0)} B por vetor, ${nf(1e6*bytesVec(4,CH.m)/1e9,1)} GB por milhão. Com quantização escalar em int8 (b = 1): ${nf(bytesVec(1,CH.m),0)} B, ${nf(1e6*bytesVec(1,CH.m)/1e9,1)} GB por milhão. O corpus do exemplo (${NCH} chunks) cabe em ${nf(MEM/1e6,1)} MB.`,
      fn: api => { const ns = [0,1,2,3,4,5,6,7,8,9,10];
        return DL.C.lines({series:[
          {name:'só vetores float32', pts:ns.map(n=>[n, n*1e6*CH.d*4/1e9]), col:DL.SER[5], w:2, dash:[5,4]},
          {name:'float32 + HNSW', pts:ns.map(n=>[n, n*1e6*bytesVec(4,CH.m)/1e9]), col:DL.SER[0], w:2.6},
          {name:'int8 + HNSW', pts:ns.map(n=>[n, n*1e6*bytesVec(1,CH.m)/1e9]), col:DL.SER[2], w:2.4}],
          xmin:0, xmax:10, ymin:0, ymax:45, xt:[0,2,4,6,8,10], xl:'chunks no índice (milhões)', yl:'memória (GB)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' GB'})(api); }}
  ],
  cards:{
    oque:'O pipeline em lote do livro que transforma o warehouse bruto em memória para o RAG: lê o que mudou, limpa, corta em chunks, gera embeddings e faz upsert no Qdrant, gravando também um snapshot offline para treino.',
    intuicao:'A qualidade do RAG é decidida aqui, antes de qualquer pergunta: o chunk define o que pode ser recuperado, a limpeza define o que o vetor representa e a sobreposição garante que um fato não seja partido ao meio. Depois, nenhum rerank salva um chunk mal cortado.',
    quando:'Sempre que há um corpus próprio, que muda devagar, a ser consultado por um LLM. Pipeline incremental e idempotente é a forma de manter o índice fresco sem reprocessar tudo.',
    limite:'Chunks pequenos perdem contexto; grandes diluem o vetor e o prompt. A sobreposição aumenta custo e redundância. Modelo de embedding trocado exige reindexar tudo, pois vetores de modelos diferentes não se comparam.',
    custo:`Embedding é proporcional aos tokens (${nf(TOKINC/1000,1)} mil por execução incremental contra ${nf(TOKFULL/1000,0)} mil na completa); o índice online cresce com ${nf(bytesVec(4,CH.m),0)} B por chunk em float32, ou ${nf(bytesVec(1,CH.m),0)} B em int8.`
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 4: RAG Feature Pipeline. Packt."},
    {k:'paper', t:'Lewis, P. et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS 2020. arXiv:2005.11401.', u:'https://arxiv.org/abs/2005.11401'},
    {k:'paper', t:'Malkov, Y. A.; Yashunin, D. A. (2018). Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs. IEEE TPAMI. arXiv:1603.09320.', u:'https://arxiv.org/abs/1603.09320'},
    {k:'paper', t:'Reimers, N.; Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. EMNLP 2019. arXiv:1908.10084.', u:'https://arxiv.org/abs/1908.10084'},
    {k:'soft', t:'Repositório do livro: LLM Engineers Handbook (código do LLM Twin).', u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[['llmhb','Cap. 4 — RAG Feature Pipeline'],['aips','Vetores densos, busca híbrida e indexação'],['holm','Embeddings e busca semântica']],
  flow:'rag_feature'
});
})();
