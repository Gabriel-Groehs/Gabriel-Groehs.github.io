/* LLM Twin — visão de sistema — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 1 (Figura 1.6: coleta, feature pipeline,
   vector DB, fine-tuning, registry, deploy, inferência com RAG e monitoramento). Fórmulas: LoRA, Hu et al. (2021), arXiv:2106.09685;
   KV-cache = 2·L·H_kv·d_h·T·b (Pope et al., 2022; Kwon et al., 2023); SLO e error budget (Beyer et al., 2016, Site Reliability Engineering).
   A arquitetura do modelo base é a do Llama 3.1 8B (32 camadas, d = 4096, 8 cabeças KV de 128). O tamanho do corpus, do dataset e
   os valores de monitoramento são um EXEMPLO ILUSTRATIVO do autor deste atlas (não números do livro); todo número do texto sai das constantes. */
(function(){
const U = DL.util, nf = U.nf;
/* ---------- exemplo ---------- */
const SRC = [{k:'Medium',n:40,len:1800,cat:'art',un:'artigos'},{k:'Substack',n:25,len:2200,cat:'art',un:'artigos'},{k:'LinkedIn',n:300,len:220,cat:'post',un:'posts'},{k:'GitHub',n:30,len:3500,cat:'cod',un:'repositórios'}];
const CH = {c:512, o:64, d:1024, bytes:4};              // chunk, overlap, dimensão do embedding, bytes por float32
const nch = s => s.n * Math.max(1, Math.ceil((s.len - CH.o) / (CH.c - CH.o)));
const CATS = [{k:'Artigos',cat:'art'},{k:'Posts',cat:'post'},{k:'Código',cat:'cod'}].map(c => {
  const ss = SRC.filter(s => s.cat === c.cat); return {k:c.k, tok:ss.reduce((a,s)=>a+s.n*s.len,0), chunks:ss.reduce((a,s)=>a+nch(s),0), n:ss.reduce((a,s)=>a+s.n,0)}; });
const NDOC = SRC.reduce((a,s)=>a+s.n,0), TOK = CATS.reduce((a,c)=>a+c.tok,0), NCH = CATS.reduce((a,c)=>a+c.chunks,0);
const MEM = NCH * CH.d * CH.bytes;                     // bytes do índice (só os vetores)
const DS = {g:2, keep:.6, tokpair:600, ep:3};          // pares por chunk, fração mantida, tokens por par, épocas
const NPAIR = Math.round(NCH * DS.g * DS.keep), TRTOK = NPAIR * DS.tokpair * DS.ep;
const M = {L:32, d:4096, kv:1024, hkv:8, dh:128, P:8.03e9, r:16, alpha:32};   // Llama 3.1 8B (GQA: k,v projetam para 1024)
const loraParams = r => M.L * (r * (M.d + M.d) + 2 * r * (M.d + M.kv) + r * (M.d + M.d));   // q, k, v, o
const loraQV = r => M.L * (r * (M.d + M.d) + r * (M.d + M.kv));
const NLORA = loraParams(M.r);
const PR = {sys:120, K:3, q:40, gen:350, ctx:8192};     // prompt: sistema, trechos, consulta; tokens gerados; janela
const kvTok = 2 * M.L * M.hkv * M.dh * 2;               // bytes por token (fp16)
const promptTok = K => PR.sys + K * CH.c + PR.q;
const kvMB = (K, B) => B * kvTok * (promptTok(K) + PR.gen) / 1e6;
const PT = promptTok(PR.K), KV3 = kvMB(PR.K, 1);
const MON = {slo:.99, h:730, p95:6, tr:[['t41','1,9k','3,1','4,5'],['t42','2,3k','4,8','4,1'],['t43','1,7k','2,6','4,6'],['t44','2,9k','7,4','3,2']]};
const BUDGET = (1 - MON.slo) * MON.h;
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'llm_twin', name:'LLM Twin — High-level', full:'Do rastro digital do autor ao post gerado: coleta, features, memória vetorial, fine-tuning, registry, RAG e monitoramento',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 1 (Packt)",
  tipo:'livro', apps:['dados','treino','serving'],
  summary:`O LLM Twin é um sistema, não um modelo: ${NDOC} documentos do autor viram ${nf(NCH,0)} chunks numa memória vetorial de ${nf(MEM/1e6,1)} MB e ${nf(NPAIR,0)} pares instrução-resposta para ajustar um LLM com LoRA (${nf(NLORA/1e6,1)} M de parâmetros treináveis, ${nf(NLORA/M.P*100,2)}% do modelo). Na hora de gerar, cada requisição leva ${nf(PT,0)} tokens de prompt e carrega ${nf(KV3,0)} MB de KV-cache.`,
  diaTitle:'fontes → ETL → feature pipeline → vector DB → dataset instruct → fine-tuning → registry e deploy → inferência RAG → monitoramento',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const chip = (x,y,w,t,n,o={})=>`<g ${D.dat({s:n,n,hot:o.hot||[n]})}><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${o.fill||'#fff'}" stroke="var(--bc)" stroke-width="1.1"/><text class="tm" x="${x+w/2}" y="${y+12.5}" text-anchor="middle" style="font-size:10px">${t}</text></g>`;
    const pl = (x,y,key,n,h) => D.plate({x,y,w:216,h:h||250,label:key,tw:tw(key),s:n,n,hot:[n]});
    const X = [18,254,490,726], YT = 18, YB = 292;
    let g = '';
    /* 1 · coleta */
    g += pl(X[0],YT,'COLETA · ETL',0);
    SRC.forEach((s,i)=>{ const y = 44 + i * 22; g += rc(X[0]+8,y,200,19,0,'var(--bc)',.10) + T(X[0]+14,y+14,s.k,0,{size:10.5}) + T(X[0]+96,y+14,s.n+' '+s.un,0,{size:10.5,c:'t2'}); });
    g += D.edge([[X[0]+108,134],[X[0]+108,146]],{s:0,n:0,flow:false});
    g += D.box({x:X[0]+14,y:146,w:188,h:34,t:'ETL',sub:'extrai · padroniza · carrega',s:0,n:0,badge:false,fs:12,fs2:9.5});
    g += D.edge([[X[0]+108,180],[X[0]+108,192]],{s:0,n:0,flow:false});
    g += D.box({x:X[0]+14,y:192,w:188,h:34,t:'NoSQL (data warehouse)',sub:'documento bruto + metadados',s:0,n:0,badge:false,fs:11.5,fs2:9.5});
    g += T(X[0]+14,248,'N = '+NDOC+' documentos · '+nf(TOK/1000,0)+' mil tokens',0,{c:'t1',size:10});
    g += Bd(X[0],YT,0);
    /* 2 · feature pipeline */
    g += pl(X[1],YT,'FEATURE PIPELINE',1);
    const mx = Math.max(...CATS.map(c=>c.tok));
    CATS.forEach((c,i)=>{ const y = 44 + i * 22; g += T(X[1]+14,y+13,c.k,1,{size:10.5}) + rc(X[1]+66,y+3,c.tok/mx*84,11,1,'var(--bc)',.8) + T(X[1]+66+c.tok/mx*84+5,y+13,nf(c.tok/1000,0)+' k',1,{size:9.5,c:'t2'}); });
    [['limpar e normalizar','HTML, espaços, duplicatas'],['chunking c = '+CH.c+' · o = '+CH.o,nf(NCH,0)+' chunks'],['embedding E(chunk)','vetor de '+nf(CH.d,0)+' dimensões']].forEach((b,i)=>{
      const y = 124 + i * 44; g += D.box({x:X[1]+14,y,w:188,h:34,t:b[0],sub:b[1],s:1,n:1,badge:false,fs:11.5,fs2:9.5}); if (i < 2) g += D.edge([[X[1]+108,y+34],[X[1]+108,y+44]],{s:1,n:1,flow:false}); });
    g += T(X[1]+14,262,'cada categoria tem tratamento próprio',1,{c:'t2',size:10});
    g += D.edge([[X[0]+216,143],[X[1],143]],{s:1,n:1});
    g += Bd(X[1],YT,1);
    /* 3 · vector DB */
    g += pl(X[2],YT,'VECTOR DB',2);
    g += T(X[2]+14,46,'id',2,{c:'tmb',size:10}) + T(X[2]+46,46,'E(chunk)',2,{c:'tmb',size:10}) + T(X[2]+150,46,'categoria',2,{c:'tmb',size:10});
    const cat5 = ['art','art','post','cod','post'], r0 = U.rng(55);
    cat5.forEach((c,i)=>{ const y = 54 + i * 21;
      g += T(X[2]+14,y+13,'c'+(i*163+7),2,{size:10}) + D.vec({x:X[2]+46,y:y+3,len:8,cell:9,gap:1,dir:'h',vals:Array.from({length:8},()=>.15+.8*r0()),s:2,n:2,frame:false,badge:false}) + T(X[2]+150,y+13,c,2,{size:10,c:'t2'}); });
    g += T(X[2]+14,176,'n × d × 4 B = '+nf(NCH,0)+' × '+nf(CH.d,0)+' × 4',2,{c:'t1',size:10}) + T(X[2]+14,192,'= '+nf(MEM/1e6,2)+' MB de vetores',2,{c:'t1',size:10});
    g += T(X[2]+14,214,'índice ANN (HNSW) + filtro por',2,{c:'t2',size:10}) + T(X[2]+14,230,'metadado; é a memória do RAG',2,{c:'t2',size:10});
    g += D.edge([[X[1]+216,143],[X[2],143]],{s:2,n:2});
    g += Bd(X[2],YT,2);
    /* 4 · dataset instruct */
    g += pl(X[3],YT,'DATASET INSTRUCT',3);
    g += D.box({x:X[3]+14,y:44,w:188,h:32,t:'LLM gera instruções',sub:DS.g+' pares por chunk → '+nf(NCH*DS.g,0),s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += D.edge([[X[3]+108,76],[X[3]+108,88]],{s:3,n:3,flow:false});
    g += `<g ${D.dat({s:3,n:3,hot:[3]})}><rect x="${X[3]+14}" y="88" width="188" height="62" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/><text class="tm" x="${X[3]+22}" y="106" style="font-size:10px">{ "instruction": "Resuma…",</text><text class="tm" x="${X[3]+22}" y="122" style="font-size:10px">  "output": "No post, eu…" }</text><text class="tm" x="${X[3]+22}" y="140" style="font-size:9.5px">≈ ${DS.tokpair} tokens por par</text></g>`;
    g += D.edge([[X[3]+108,150],[X[3]+108,162]],{s:3,n:3,flow:false});
    g += D.box({x:X[3]+14,y:162,w:188,h:32,t:'filtro de qualidade',sub:'ficam '+nf(DS.keep*100,0)+'% dos pares',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += T(X[3]+14,216,'|D| = '+nf(NCH,0)+'×'+DS.g+'×'+nf(DS.keep,1)+' = '+nf(NPAIR,0),3,{c:'tmb',size:10.5});
    g += T(X[3]+14,234,nf(NPAIR,0)+' × '+DS.tokpair+' × '+DS.ep+' ép. = '+nf(TRTOK/1e6,2)+' M tokens',3,{c:'t1',size:10});
    g += T(X[3]+14,252,'de treino (retrieval monta o contexto)',3,{c:'t2',size:9.5});
    g += D.edge([[X[2]+216,143],[X[3],143]],{s:3,n:3});
    g += Bd(X[3],YT,3);
    /* 5 · fine-tuning */
    g += pl(X[0],YB,'FINE-TUNING',4);
    g += rc(X[0]+16,320,92,92,4,'#c7ced6',.55) + T(X[0]+62,362,'W₀',4,{a:'middle',c:'tmb',size:12}) + T(X[0]+62,378,'4096×4096',4,{a:'middle',size:9.5,c:'t2'}) + T(X[0]+62,392,'congelado',4,{a:'middle',size:9.5,c:'t2'});
    g += T(X[0]+114,368,'+',4,{a:'middle',c:'tmb',size:14});
    g += rc(X[0]+126,320,16,92,4,'var(--bc)',.85) + T(X[0]+134,426,'B',4,{a:'middle',c:'tmb',size:11}) + T(X[0]+134,438,'4096×'+M.r,4,{a:'middle',size:9,c:'t2'});
    g += rc(X[0]+148,358,52,16,4,'var(--bc)',.85) + T(X[0]+174,386,'A',4,{a:'middle',c:'tmb',size:11}) + T(X[0]+174,398,M.r+'×4096',4,{a:'middle',size:9,c:'t2'});
    g += T(X[0]+14,458,'W = W₀ + (α/r)BA · r='+M.r+', α='+M.alpha,4,{c:'t1',size:10});
    g += T(X[0]+14,474,'treináveis: '+nf(NLORA/1e6,1)+' M ('+nf(NLORA/M.P*100,2)+'%)',4,{c:'tmb',size:10});
    g += chip(X[0]+14,490,86,'tracker',4) + chip(X[0]+108,490,94,'teste (gate)',4);
    g += T(X[0]+14,528,'perda NLL só sobre a resposta',4,{c:'t2',size:10});
    g += D.edge([[X[3]+108,268],[X[3]+108,280],[X[0]+176,280],[X[0]+176,292]],{s:4,n:4});
    g += Bd(X[0],YB,4);
    /* 6 · registry + deploy */
    g += pl(X[1],YB,'REGISTRY E DEPLOY',5);
    g += T(X[1]+14,326,'versão',5,{c:'tmb',size:10}) + T(X[1]+84,326,'juiz',5,{c:'tmb',size:10}) + T(X[1]+128,326,'estágio',5,{c:'tmb',size:10});
    [['twin-v1','3,9','arquivada'],['twin-v2','4,3','produção'],['twin-v3','4,0','rejeitada']].forEach((r,i)=>{ const y = 334 + i * 24, p = r[2] === 'produção';
      g += rc(X[1]+8,y,200,20,5,'var(--bc)',p?.2:.07) + T(X[1]+14,y+14,r[0],5,{size:10,c:p?'tmb':'tm'}) + T(X[1]+84,y+14,r[1],5,{size:10}) + T(X[1]+128,y+14,r[2],5,{size:10,c:p?'tmb':'t2'}); });
    g += T(X[1]+14,424,'gate: nota do juiz ≥ 4,0 e melhor',5,{c:'t2',size:10}) + T(X[1]+14,440,'que a versão em produção',5,{c:'t2',size:10});
    g += D.edge([[X[1]+108,448],[X[1]+108,462]],{s:5,n:5,flow:false});
    g += D.box({x:X[1]+14,y:462,w:188,h:40,t:'deploy: endpoint com GPU',sub:'só a versão aprovada sobe',s:5,n:5,badge:false,fs:11,fs2:9.5});
    g += T(X[1]+14,524,'rollback: reapontar o endpoint',5,{c:'t2',size:10});
    g += D.edge([[X[0]+216,417],[X[1],417]],{s:5,n:5});
    g += Bd(X[1],YB,5);
    /* 7 · inferência */
    g += pl(X[2],YB,'INFERÊNCIA',6);
    g += D.box({x:X[2]+14,y:314,w:188,h:30,t:'REST API: “Escreva um post…”',s:6,n:6,badge:false,fs:10.5});
    g += D.edge([[X[2]+108,344],[X[2]+108,354]],{s:6,n:6,flow:false});
    g += D.box({x:X[2]+14,y:354,w:188,h:30,t:'retrieval: K = '+PR.K+' chunks',sub:'consulta o vector DB',s:6,n:6,badge:false,fs:11,fs2:9.5});
    g += T(X[2]+14,398,'prompt = '+PR.sys+' + '+PR.K+'×'+CH.c+' + '+PR.q,6,{c:'t1',size:10}) + T(X[2]+14,410,'= '+nf(PT,0)+' tokens',6,{c:'tmb',size:10});
    const bw = 188, pw = bw * PT / PR.ctx;
    g += `<rect x="${X[2]+14}" y="418" width="${bw}" height="14" rx="2" fill="#fff" stroke="var(--bc)" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += rc(X[2]+14,418,bw*PR.sys/PR.ctx,14,6,'#5f6b78',.6) + rc(X[2]+14+bw*PR.sys/PR.ctx,418,bw*PR.K*CH.c/PR.ctx,14,6,'var(--bc)',.85) + rc(X[2]+14+bw*(PR.sys+PR.K*CH.c)/PR.ctx,418,bw*PR.q/PR.ctx,14,6,'#2f6db5',.7);
    g += T(X[2]+14,446,'janela de '+nf(PR.ctx,0)+' tokens: usa '+nf(PT/PR.ctx*100,0)+'% do prompt',6,{c:'t2',size:10});
    g += D.box({x:X[2]+14,y:454,w:188,h:34,t:'LLM Twin (twin-v2)',sub:'gera '+PR.gen+' tokens',s:6,n:6,badge:false,c:'dark',fs:12,fs2:9.5});
    g += T(X[2]+14,508,'KV-cache: '+nf(kvTok/1024,0)+' KiB/token × '+nf(PT+PR.gen,0),6,{c:'t1',size:10}) + T(X[2]+14,524,'= '+nf(KV3,0)+' MB por requisição',6,{c:'tmb',size:10});
    g += D.edge([[X[2]+108,268],[X[2]+108,292]],{s:6,n:6});
    g += D.edge([[X[1]+216,417],[X[2],417]],{s:6,n:6});
    g += Bd(X[2],YB,6);
    /* 8 · monitoramento */
    g += pl(X[3],YB,'MONITORAMENTO',7);
    g += T(X[3]+14,326,'trace',7,{c:'tmb',size:10}) + T(X[3]+60,326,'tokens',7,{c:'tmb',size:10}) + T(X[3]+112,326,'lat. (s)',7,{c:'tmb',size:10}) + T(X[3]+166,326,'nota',7,{c:'tmb',size:10});
    MON.tr.forEach((r,i)=>{ const y = 334 + i * 22, bad = i === 3;
      g += rc(X[3]+8,y,200,19,7,bad?'#c2416b':'var(--bc)',bad?.16:.08);
      r.forEach((v,j)=>{ g += T(X[3]+[14,60,112,166][j],y+14,v,7,{size:10,c:bad&&j>1?'tmb':'tm'}); }); });
    g += T(X[3]+14,436,'t44 estoura P95 ≤ '+MON.p95+' s e a nota cai',7,{c:'t1',size:10});
    g += T(X[3]+14,462,'SLO '+nf(MON.slo*100,0)+'% de disponibilidade',7,{c:'tmb',size:10.5});
    g += T(X[3]+14,480,'orçamento de erro:',7,{c:'t2',size:10}) + T(X[3]+14,496,nf(1-MON.slo,2)+' × '+MON.h+' h = '+nf(BUDGET,1)+' h/mês',7,{c:'t1',size:10.5});
    g += T(X[3]+14,520,'prompts e respostas voltam como',7,{c:'t2',size:10}) + T(X[3]+14,536,'dados para avaliar e re-treinar',7,{c:'t2',size:10});
    g += D.edge([[X[2]+216,417],[X[3],417]],{s:7,n:7});
    g += Bd(X[3],YB,7);
    return g;
  },
  steps:[
    {t:'Coleta e ETL', d:'$T=\\sum_s N_s\\,\\mu_s$', cap:`O ponto de partida do Twin é o <b>rastro digital</b> do autor: artigos (Medium, Substack), posts (LinkedIn) e código (GitHub). O <b>ETL</b> extrai de cada plataforma, padroniza num formato comum e carrega no data warehouse NoSQL. No exemplo são ${NDOC} documentos e ${nf(TOK/1000,0)} mil tokens, guardados brutos: o que se faz com eles (limpar, vetorizar, treinar) fica para os pipelines seguintes.`,
      sym:[['N_s','documentos da fonte s'],['\\mu_s','tokens médios por documento da fonte s'],['T','tokens do corpus']], ex:`T=${CATS.map(c=>nf(c.tok/1000,0)).join('+')}=${nf(TOK/1000,0)}\\ \\text{mil tokens}`},
    {t:'Feature pipeline', d:'$n=\\sum_s N_s\\lceil\\tfrac{L_s-o}{c-o}\\rceil$', cap:`O <b>feature pipeline</b> lê do warehouse, limpa o texto, corta cada documento em <b>chunks</b> de c = ${CH.c} tokens com sobreposição o = ${CH.o} e calcula um embedding por chunk. Cada categoria (artigo, post, código) tem tratamento próprio. Os posts curtos viram um chunk só; um repositório de ${nf(SRC[3].len,0)} tokens vira ${Math.ceil((SRC[3].len-CH.o)/(CH.c-CH.o))}. Total: ${nf(NCH,0)} chunks.`,
      sym:[['L_s','tokens por documento'],['c','tamanho do chunk'],['o','sobreposição entre chunks vizinhos']], ex:`\\lceil\\tfrac{${SRC[3].len}-${CH.o}}{${CH.c}-${CH.o}}\\rceil=${Math.ceil((SRC[3].len-CH.o)/(CH.c-CH.o))}\\ \\text{chunks por repo}`},
    {t:'Vector DB', d:'$M=n\\,d\\,b$', cap:`Os vetores e seus metadados (categoria, fonte, autor) vão para o <b>vector DB</b>, a memória externa do Twin. A memória é barata: ${nf(NCH,0)} vetores de ${nf(CH.d,0)} dimensões em float32 ocupam ${nf(MEM/1e6,2)} MB, antes do overhead do índice ANN. O filtro por metadado deixa a busca restringir-se ao tipo de conteúdo certo.`,
      sym:[['n','número de chunks'],['d','dimensão do embedding'],['b','bytes por componente (4 em float32)']], ex:`M=${nf(NCH,0)}\\cdot${nf(CH.d,0)}\\cdot4=${nf(MEM/1e6,2).replace(',','{,}')}\\ \\mathrm{MB}`},
    {t:'Dataset instruct', d:'$|\\mathcal{D}|=n\\,g\\,\\rho$', cap:`Para ensinar o estilo, não basta texto corrido: o fine-tuning supervisionado quer pares <b>instrução → resposta</b>. Um LLM gera g = ${DS.g} pares por chunk, a partir do texto do próprio autor, e um filtro de qualidade descarta os fracos e deixa uma fração ρ = ${nf(DS.keep,1)}. O resultado é o <b>instruct dataset</b>: ${nf(NPAIR,0)} pares, ou ${nf(TRTOK/1e6,2)} M de tokens em ${DS.ep} épocas.`,
      sym:[['g','pares gerados por chunk'],['\\rho','fração que passa no filtro'],['|\\mathcal{D}|','tamanho do dataset']], ex:`|\\mathcal{D}|=${nf(NCH,0)}\\cdot${DS.g}\\cdot${nf(DS.keep,1).replace(',','{,}')}=${nf(NPAIR,0)}`},
    {t:'Fine-tuning', d:'$W=W_0+\\tfrac{\\alpha}{r}BA$', cap:`O modelo base (aqui um Llama 3.1 8B) não é reescrito: o <b>LoRA</b> congela W₀ e treina só duas matrizes finas, B (d × r) e A (r × d), com r = ${M.r}, nas projeções q, k, v e o de cada uma das ${M.L} camadas. São ${nf(NLORA/1e6,1)} M de parâmetros treináveis, ${nf(NLORA/M.P*100,2)}% do total. A perda é a NLL apenas sobre os tokens da resposta. O <b>experiment tracker</b> guarda as métricas e o teste decide se o candidato segue.`,
      sym:[['r','posto (rank) da atualização'],['\\alpha','fator de escala do LoRA'],['B,A','matrizes treináveis']], ex:`\\textstyle\\sum = ${M.L}\\cdot[r(2d)+2r(d+d_{kv})+r(2d)] = ${nf(NLORA,0).replace(/\./g,'\\,')}`},
    {t:'Registry e deploy', d:'$\\text{promover}\\iff j_v\\ge\\max(j_{prod},\\tau)$', cap:`O candidato aprovado entra no <b>model registry</b> como uma versão com linhagem (dados, código, hiperparâmetros). A regra de promoção exige nota mínima do juiz e superioridade sobre a versão em produção: aqui a twin-v3 (4,0) não supera a twin-v2 (4,3) e é rejeitada. Só uma versão aceita é implantada no endpoint com GPU; o rollback é reapontar para outra versão.`,
      sym:[['j_v','nota do juiz da versão v'],['\\tau','limiar mínimo (4,0)']], ex:`j_{v3}=4{,}0<j_{v2}=4{,}3\\Rightarrow\\text{rejeitar}`},
    {t:'Inferência RAG', d:'$P=s+Kc+|x|\\le C$', cap:`Na inferência, a REST API recebe o pedido (“escreva um post sobre…”), o retrieval busca K = ${PR.K} chunks no vector DB e o prompt é montado: instrução de sistema (${PR.sys} tokens), os trechos (${PR.K}×${CH.c}) e a consulta (${PR.q}). São ${nf(PT,0)} tokens, ${nf(PT/PR.ctx*100,0)}% da janela de ${nf(PR.ctx,0)}. Ao gerar ${PR.gen} tokens, o <b>KV-cache</b> cresce até ${nf(KV3,0)} MB por requisição, o que limita quantas requisições cabem na GPU.`,
      sym:[['s','tokens do prompt de sistema'],['K','trechos recuperados'],['C','janela de contexto']], ex:`\\mathrm{KV}=2\\cdot${M.L}\\cdot${M.hkv}\\cdot${M.dh}\\cdot2\\cdot${nf(PT+PR.gen,0)}\\approx${nf(KV3,0)}\\ \\mathrm{MB}`},
    {t:'Monitoramento', d:'$\\text{budget}=(1-\\mathrm{SLO})\\,T$', cap:`O ciclo só fecha com <b>observabilidade</b>: cada requisição gera um trace (prompt, contexto, resposta, tokens, latência, nota). No exemplo, o trace t44 quebra a meta de P95 ≤ ${MON.p95} s e tem nota baixa. Com SLO de ${nf(MON.slo*100,0)}% o <b>orçamento de erro</b> é de ${nf(BUDGET,1)} h por mês: gastá-lo rápido demais é o sinal para parar de lançar e corrigir. Esses mesmos traces viram dados para avaliar e re-treinar.`,
      sym:[['\\mathrm{SLO}','meta de disponibilidade'],['T','janela (horas no mês)']], ex:`(1-0{,}99)\\cdot730=${nf(BUDGET,1).replace(',','{,}')}\\ \\mathrm{h}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'T=\\sum_{s}N_s\\,\\mu_s,\\qquad N=\\sum_s N_s', lbl:'tamanho do corpus coletado'},
    {n:1, tex:'n=\\sum_{s}N_s\\,\\Big\\lceil\\frac{L_s-o}{c-o}\\Big\\rceil,\\qquad e=\\frac{E(\\text{chunk})}{\\|E(\\text{chunk})\\|}', lbl:'chunking com sobreposição e embedding'},
    {n:2, tex:'M=n\\cdot d\\cdot b,\\qquad S_K(q)=\\underset{\\varphi(i)=1}{\\mathrm{top}\\text{-}K}\\ \\cos(E(q),e_i)', lbl:'memória do índice e busca filtrada'},
    {n:3, tex:'|\\mathcal{D}|=n\\cdot g\\cdot\\rho,\\qquad T_{treino}=|\\mathcal{D}|\\cdot\\bar\\ell\\cdot \\mathrm{ep}', lbl:'tamanho do dataset e tokens de treino'},
    {n:4, tex:'W=W_0+\\frac{\\alpha}{r}BA,\\quad B\\in\\mathbb{R}^{d_{out}\\times r},\\ A\\in\\mathbb{R}^{r\\times d_{in}},\\quad \\#\\theta=r(d_{in}+d_{out})', lbl:'LoRA e parâmetros treináveis'},
    {n:4, tex:'\\mathcal{L}(\\theta)=-\\frac{1}{|y|}\\sum_{t=1}^{|y|}\\log p_\\theta(y_t\\mid y_{<t},x)', lbl:'NLL só sobre a resposta (prompt mascarado)'},
    {n:5, tex:'\\text{promover}(m_v)\\iff j_v\\ge\\max\\big(j_{prod},\\tau\\big)', lbl:'gate de promoção no registry'},
    {n:6, tex:'P=s+Kc+|x|\\le C,\\qquad \\mathrm{KV}=2\\,L\\,H_{kv}\\,d_h\\,(P+G)\\,b', lbl:'orçamento de prompt e KV-cache', hot:[6]},
    {n:7, tex:'\\text{orçamento de erro}=(1-\\mathrm{SLO})\\cdot T', lbl:'SLO e error budget'}
  ],
  charts:[
    {name:'Chunks por categoria', prov:'calc', note:`<b>Cálculo exato</b> de n = Σ N·⌈(L−o)/(c−o)⌉ com c = ${CH.c} e o = ${CH.o}: artigos ${CATS[0].chunks} chunks (${CATS[0].n} documentos), posts ${CATS[1].chunks} (um por post, pois cabem em um chunk) e código ${CATS[2].chunks} (${CATS[2].n} repositórios de ${nf(SRC[3].len,0)} tokens). Posts são ${nf(CATS[1].n/NDOC*100,0)}% dos documentos mas só ${nf(CATS[1].tok/TOK*100,0)}% dos tokens; o código é ${nf(CATS[2].tok/TOK*100,0)}% dos tokens.`,
      fn: api => DL.C.bars({cats:CATS.map(c=>c.k), series:[{name:'chunks', vals:CATS.map(c=>c.chunks), col:DL.SER[0]}], horiz:true, dec:0, unit:'', catHead:'Categoria', xl:'chunks (total '+NCH+')', thick:22})(api)},
    {name:'LoRA: parâmetros × r', prov:'calc', note:`<b>Cálculo exato</b> para o Llama 3.1 8B (${M.L} camadas, d = ${M.d}, k e v projetam para ${M.kv} por usar GQA). Treinar q, k, v e o custa ${nf(loraParams(1)/1e6,2)} M por unidade de r; com r = ${M.r} são ${nf(NLORA/1e6,1)} M (${nf(NLORA/M.P*100,2)}% de ${nf(M.P/1e9,2)} B). Adaptar só q e v custa ${nf(loraQV(M.r)/1e6,1)} M. O crescimento é linear em r.`,
      fn: api => { const rs = [1,2,4,8,16,32,64];
        return DL.C.lines({series:[
          {name:'q, k, v e o', pts:rs.map(r=>[r, loraParams(r)/1e6]), col:DL.SER[0], w:2.4},
          {name:'só q e v', pts:rs.map(r=>[r, loraQV(r)/1e6]), col:DL.SER[2], w:2.2}],
          xmin:1, xmax:64, ymin:0, ymax:60, xt:[1,16,32,48,64], xl:'posto r', yl:'parâmetros treináveis (M)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' M', marks:[{x:M.r, label:'r = '+M.r}]})(api); }},
    {name:'KV-cache × K', prov:'calc', note:`<b>Cálculo exato</b> de KV = 2·L·H_kv·d_h·(P+G)·2 B com ${nf(kvTok/1024,0)} KiB por token (fp16, GQA com ${M.hkv} cabeças KV), prompt P = ${PR.sys} + K·${CH.c} + ${PR.q} e G = ${PR.gen} tokens gerados. Com K = ${PR.K}: ${nf(KV3,0)} MB por requisição e ${nf(kvMB(PR.K,8)/1000,1)} GB para 8 simultâneas. Cada trecho a mais custa ${nf(CH.c*kvTok/1e6,0)} MB de cache.`,
      fn: api => { const Ks = [0,1,2,3,4,5,6,7,8,9,10];
        return DL.C.lines({series:[
          {name:'1 requisição', pts:Ks.map(K=>[K, kvMB(K,1)]), col:DL.SER[0], w:2.4},
          {name:'8 simultâneas', pts:Ks.map(K=>[K, kvMB(K,8)]), col:DL.SER[1], w:2.4}],
          xmin:0, xmax:10, ymin:0, ymax:6000, xt:[0,2,4,6,8,10], xl:'K (chunks no prompt)', yl:'KV-cache (MB)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)+' MB', marks:[{x:PR.K, label:'K = '+PR.K}]})(api); }}
  ],
  cards:{
    oque:'A visão de sistema do projeto do livro: um “gêmeo digital” que escreve como o autor. Reúne coleta ETL, feature pipeline, vector DB, dataset instruct, fine-tuning, registry, deploy, inferência com RAG e monitoramento.',
    intuicao:'O conhecimento do autor entra por dois caminhos: de forma permanente, nos pesos (fine-tuning com LoRA, que ensina o estilo), e de forma consultável, na memória vetorial (RAG, que traz os fatos). O mesmo corpus alimenta os dois.',
    quando:'Quando se quer um assistente com voz e conhecimento próprios, que precise de dados atualizados e de um ciclo de vida de ML completo, do dado ao monitoramento. Serve de modelo para qualquer produto com LLM próprio.',
    limite:'Os dois caminhos podem divergir: um modelo ajustado em dados velhos contradiz o RAG novo. Pares gerados por LLM herdam seus vieses; o corpus do autor é pequeno e o modelo pode memorizar. Há muitos componentes para operar.',
    custo:`Coleta e features são lote barato. O treino com LoRA cabe em uma GPU (${nf(TRTOK/1e6,2)} M de tokens). O custo recorrente é a inferência: ${nf(KV3,0)} MB de KV-cache por requisição e a GPU do endpoint ligada.`
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 1: Understanding the LLM Twin Concept and Architecture. Packt."},
    {k:'paper', t:'Hu, E. J. et al. (2021). LoRA: Low-Rank Adaptation of Large Language Models. arXiv:2106.09685.', u:'https://arxiv.org/abs/2106.09685'},
    {k:'paper', t:'Lewis, P. et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS 2020. arXiv:2005.11401.', u:'https://arxiv.org/abs/2005.11401'},
    {k:'paper', t:'Kwon, W. et al. (2023). Efficient Memory Management for Large Language Model Serving with PagedAttention. SOSP 2023. arXiv:2309.06180.', u:'https://arxiv.org/abs/2309.06180'},
    {k:'soft', t:'Repositório do livro: LLM Engineers Handbook (código do LLM Twin).', u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[['llmhb','Cap. 1 — O conceito e a arquitetura do LLM Twin'],['dmls','Ciclo de vida de ML em produção'],['aieng','Aplicações com foundation models']],
  flow:'llm_twin'
});
})();
