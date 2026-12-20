/* Data Collection Pipeline — Iusztin & Labonne (2024), LLM Engineer's Handbook, cap. 3 (dispatcher, crawlers, entidades de domínio,
   ODM, MongoDB e orquestração com ZenML). A deduplicação com MinHash e LSH não é o foco do capítulo: é a etapa de qualidade clássica
   entre a coleta e o warehouse, com fórmulas de Broder (1997) e Leskovec, Rajaraman & Ullman (Mining of Massive Datasets, cap. 3).
   Todos os NÚMEROS (links, tempos, duplicatas) são um exemplo ILUSTRATIVO; as fórmulas são exatas.
   Gráficos: CALC (curva em S do LSH e vazão do crawler) e SIM (erro do estimador MinHash, rng semeado). */
(function(){
const U = DL.util, nf = U.nf;
/* ---------- exemplo ---------- */
const LINKS = [['github.com/ana/repo','repositório'],['medium.com/@ana/post','artigo'],['linkedin.com/in/ana','posts do perfil'],['blog.ana.dev/rag','artigo avulso']];
const REGISTRY = [['github\\.com','Github'],['medium\\.com','Medium'],['linkedin\\.com','LinkedIn'],['.*','CustomArticle']];
const N = 395, ND = 4, W = 8, TF = 1.2, DEL = 1.0;                    // links, domínios, workers, tempo por página (s), atraso de cortesia (s)
const RHO = Math.min(W / TF, ND / DEL);                               // páginas por segundo
const TRUN = Math.ceil(N / RHO);                                      // segundos
const COLL = [{k:'articles',n:65,rm:4},{k:'posts',n:300,rm:24},{k:'repos',n:30,rm:0}];
const REMOVED = COLL.reduce((a,c)=>a+c.rm,0), FINAL = N - REMOVED;
const K = 128, B = 16, R = 8;                                         // MinHash: assinatura, bandas, linhas por banda
const SIGA = [3,9,4,7,2,8,5,1], SIGB = [3,9,4,7,2,6,5,2], SIGC = [8,2,6,1,9,4,3,7];
const JEX = SIGA.filter((v,i)=>v === SIGB[i]).length / SIGA.length;
const lsh = (s, b, r) => 1 - Math.pow(1 - Math.pow(s, r), b);
const THR = Math.pow(1 / B, 1 / R);
const SET = {a:46, b:44, inter:40}, UNION = SET.a + SET.b - SET.inter, JTRUE = SET.inter / UNION;
const BACK = [1,2,4];
/* ---------- simulação: erro do estimador MinHash ---------- */
const SIM = (function(){
  const r = U.rng(31415), KS = [8,16,32,64,128,256,512], TR = 300, out = [];
  KS.forEach(k => { let se = 0;
    for (let t = 0; t < TR; t++){ let eq = 0;
      for (let h = 0; h < k; h++){            // uma permutação aleatória = um valor uniforme por elemento
        let ma = 2, mb = 2;
        for (let e = 0; e < UNION; e++){ const v = r(), inA = e < SET.a, inB = e >= SET.a - SET.inter; if (inA && v < ma) ma = v; if (inB && v < mb) mb = v; }
        if (ma === mb) eq++; }
      const est = eq / k; se += (est - JTRUE) * (est - JTRUE); }
    out.push([k, Math.sqrt(se / TR)]); });
  return out;
})();
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'data_collection', name:'Data Collection Pipeline', full:'Dispatcher, crawlers, entidades de domínio com ODM, deduplicação por MinHash/LSH e warehouse NoSQL orquestrados',
  year:2024, authors:'Paul Iusztin & Maxime Labonne', venue:"LLM Engineer's Handbook, cap. 3 (Packt)",
  tipo:'livro', apps:['dados'],
  summary:`Coletar dados é uma esteira de engenharia: um dispatcher escolhe o crawler pela URL, todos obedecem a uma interface única, os documentos viram entidades padronizadas, os quase-duplicados são removidos com MinHash e LSH e o resultado vai ao warehouse. No exemplo, ${N} links viram ${FINAL} documentos únicos em cerca de ${nf(TRUN/60,1)} min, e uma banda LSH (b = ${B}, r = ${R}) captura ${nf(lsh(.8,B,R)*100,1)}% dos pares com similaridade 0,8.`,
  diaTitle:'URLs → dispatcher → interface base → crawlers → entidade e ODM → deduplicação MinHash/LSH → MongoDB → orquestração',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const chip = (x,y,w,t,n,o={})=>`<g ${D.dat({s:n,n,hot:o.hot||[n]})}><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${o.fill||'#fff'}" stroke="var(--bc)" stroke-width="1.1"/><text class="tm" x="${x+w/2}" y="${y+12.5}" text-anchor="middle" style="font-size:10px">${t}</text></g>`;
    const pl = (x,y,key,n) => D.plate({x,y,w:216,h:250,label:key,tw:tw(key),s:n,n,hot:[n]});
    const code = (x,y,w,h,n,lines) => `<g ${D.dat({s:n,n,hot:[n]})}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/>${lines.map((t,i)=>`<text class="tm" x="${x+8}" y="${y+17+i*15.5}" style="font-size:10px">${t}</text>`).join('')}</g>`;
    const X = [18,254,490,726], YT = 18, YB = 292;
    let g = '';
    /* 1 · fontes */
    g += pl(X[0],YT,'FONTES (URLs)',0);
    LINKS.forEach((l,i)=>{ const y = 44 + i * 32; g += rc(X[0]+8,y,200,28,0,'var(--bc)',.09) + T(X[0]+14,y+13,l[0],0,{size:10.5}) + T(X[0]+14,y+24,l[1],0,{size:9.5,c:'t2'}); });
    g += T(X[0]+14,196,'formatos diferentes: HTML, API,',0,{c:'t2',size:10}) + T(X[0]+14,212,'markdown, paginação própria',0,{c:'t2',size:10});
    g += T(X[0]+14,240,'N = '+N+' links por execução',0,{c:'tmb',size:10.5});
    g += Bd(X[0],YT,0);
    /* 2 · dispatcher */
    g += pl(X[1],YT,'DISPATCHER',1);
    g += T(X[1]+14,48,'padrão (regex)',1,{c:'tmb',size:10}) + T(X[1]+118,48,'crawler',1,{c:'tmb',size:10});
    REGISTRY.forEach((r,i)=>{ const y = 56 + i * 27, hit = i === 1;
      g += rc(X[1]+8,y,200,22,1,'var(--bc)',hit?.22:.07);
      g += T(X[1]+14,y+15,r[0],1,{size:10,c:hit?'tmb':'tm'}) + T(X[1]+100,y+15,'→',1,{size:10}) + T(X[1]+118,y+15,r[1],1,{size:10,c:hit?'tmb':'tm'}); });
    g += T(X[1]+14,186,'get_crawler(url):',1,{c:'tmb',size:10}) + T(X[1]+14,202,'1º padrão que casa com a URL',1,{c:'t1',size:10});
    g += T(X[1]+14,224,'medium.com/@ana/post →',1,{c:'t1',size:10}) + T(X[1]+14,240,'MediumCrawler',1,{c:'tmb',size:10.5}) + T(X[1]+14,256,'sem casar: CustomArticle (padrão)',1,{c:'t2',size:9.5});
    g += D.edge([[X[0]+216,143],[X[1],143]],{s:1,n:1});
    g += Bd(X[1],YT,1);
    /* 3 · interface base */
    g += pl(X[2],YT,'INTERFACE BASE',2);
    g += code(X[2]+12,44,192,78,2,['class BaseCrawler(ABC):','  model: type[Document]','  def extract(self, link):','    ...  # só isto muda']);
    g += ln(X[2]+108,122,X[2]+108,134,2,{col:'#9aa7b5'});
    ['Github','Medium','Custom'].forEach((t,i)=>{ g += chip(X[2]+12+i*66,134,60,t,2); g += ln(X[2]+42+i*66,134,X[2]+42+i*66,128,2,{col:'#9aa7b5'}); });
    g += T(X[2]+14,184,'um contrato, várias implementações:',2,{c:'t1',size:10}) + T(X[2]+14,200,'o orquestrador chama extract()',2,{c:'t1',size:10}) + T(X[2]+14,216,'sem saber qual é a fonte',2,{c:'t1',size:10});
    g += T(X[2]+14,244,'nova fonte = 1 classe + 1 padrão',2,{c:'tmb',size:10});
    g += D.edge([[X[1]+216,143],[X[2],143]],{s:2,n:2});
    g += Bd(X[2],YT,2);
    /* 4 · crawlers */
    g += pl(X[3],YT,'CRAWLERS',3);
    ['GET com retry e backoff','parse (HTML ou API)','limpar texto e extrair'].forEach((t,i)=>{ const y = 44 + i * 36; g += D.box({x:X[3]+14,y,w:188,h:28,t,s:3,n:3,badge:false,fs:11}); if (i < 2) g += D.edge([[X[3]+108,y+28],[X[3]+108,y+36]],{s:3,n:3,flow:false}); });
    let bx = X[3]+14; BACK.forEach((b,i)=>{ const w = b * 12; g += rc(bx,166,w,10,3); bx += w + 6; });
    g += T(X[3]+122,175,'backoff 2^k',3,{size:10,c:'t2'});
    g += T(X[3]+14,202,'ρ = min(w/t, n/δ)',3,{c:'tmb',size:10.5});
    g += T(X[3]+14,218,'= min('+nf(W/TF,1)+'; '+nf(ND/DEL,1)+') = '+nf(RHO,1)+' pág/s',3,{c:'t1',size:10});
    g += T(X[3]+14,238,'w='+W+' · t='+nf(TF,1)+' s · n='+ND+' · δ='+nf(DEL,1)+' s',3,{c:'t2',size:9.5});
    g += T(X[3]+14,254,'o domínio limita, não a CPU',3,{c:'t2',size:9.5});
    g += D.edge([[X[2]+216,143],[X[3],143]],{s:3,n:3});
    g += Bd(X[3],YT,3);
    /* 5 · domínio + ODM */
    g += pl(X[0],YB,'DOMÍNIO E ODM',4);
    g += code(X[0]+12,318,192,122,4,['{ "id": "a3f1…",','  "platform": "medium",','  "author_id": "u07…",','  "content": {','    "title": "…", "text": "…" },','  "link": "medium.com/@ana/…" }']);
    g += T(X[0]+14,462,'ODM: classe Python ↔ documento',4,{c:'t1',size:10}) + T(X[0]+14,478,'save() faz upsert por link',4,{c:'t1',size:10});
    g += T(X[0]+14,502,'uma coleção por categoria;',4,{c:'t2',size:10}) + T(X[0]+14,518,'schema validado na entrada',4,{c:'t2',size:10});
    g += D.edge([[X[3]+108,268],[X[3]+108,280],[X[0]+176,280],[X[0]+176,292]],{s:4,n:4});
    g += Bd(X[0],YB,4);
    /* 6 · dedup */
    g += pl(X[1],YB,'DEDUP MINHASH + LSH',5);
    g += T(X[1]+14,324,'assin.',5,{c:'tmb',size:10}) + T(X[1]+56,324,'banda 1',5,{c:'t2',size:9.5}) + T(X[1]+132,324,'banda 2',5,{c:'t2',size:9.5});
    [['A',SIGA],['B',SIGB],['C',SIGC]].forEach(([nm,sg],i)=>{ const y = 332 + i * 22;
      if (i < 2) g += rc(X[1]+50,y,76,19,5,'var(--bc)',.16);
      g += T(X[1]+14,y+14,nm,5,{c:'tmb',size:10.5});
      sg.forEach((v,j)=>{ const eq = (nm === 'B' && v === SIGA[j]); g += T(X[1]+60+j*19+(j>=4?6:0),y+14,String(v),5,{size:10.5,c:nm==='B'&&!eq?'t2':'tm'}); }); });
    g += ln(X[1]+129,328,X[1]+129,396,5,{col:'#9aa7b5',dash:'2 3'});
    g += T(X[1]+14,418,'Ĵ(A,B) = '+SIGA.filter((v,i)=>v===SIGB[i]).length+'/8 = '+nf(JEX,2)+'',5,{c:'tmb',size:10});
    g += T(X[1]+14,434,'banda 1 igual: (A, B) candidato',5,{c:'t1',size:10}) + T(X[1]+14,446,'C não colide em banda alguma',5,{c:'t1',size:10});
    g += T(X[1]+14,462,'k = '+K+' = b·r = '+B+' × '+R,5,{c:'t1',size:10});
    g += T(X[1]+14,478,'P(s) = 1 − (1 − s^r)^b',5,{c:'tmb',size:10.5});
    g += T(X[1]+14,494,'P(0,8) = '+nf(lsh(.8,B,R)*100,1)+'% · P(0,5) = '+nf(lsh(.5,B,R)*100,1)+'%',5,{c:'t1',size:10});
    g += T(X[1]+14,510,'limiar ≈ (1/b)^(1/r) = '+nf(THR,2),5,{c:'t2',size:10});
    g += D.edge([[X[0]+216,417],[X[1],417]],{s:5,n:5});
    g += Bd(X[1],YB,5);
    /* 7 · MongoDB */
    g += pl(X[2],YB,'MONGODB (RAW)',6);
    const mxn = Math.max(...COLL.map(c=>c.n));
    COLL.forEach((c,i)=>{ const y = 322 + i * 44;
      g += T(X[2]+14,y+11,c.k,6,{c:'tmb',size:10.5}) + T(X[2]+202,y+11,c.n+' → '+(c.n-c.rm),6,{a:'end',size:10,c:'t2'});
      g += rc(X[2]+14,y+18,170*c.n/mxn,8,6,'#c7ced6',.8) + rc(X[2]+14,y+18,170*(c.n-c.rm)/mxn,8,6,'var(--bc)',.85); });
    g += T(X[2]+14,462,'duplicatas: '+REMOVED+' ('+nf(REMOVED/N*100,1)+'%)',6,{c:'tmb',size:10});
    g += T(X[2]+14,480,'N = '+N+' → '+FINAL+' documentos únicos',6,{c:'t1',size:10});
    g += T(X[2]+14,502,'só texto bruto + metadados;',6,{c:'t2',size:10}) + T(X[2]+14,518,'vetores ficam em outro banco',6,{c:'t2',size:10});
    g += D.edge([[X[1]+216,417],[X[2],417]],{s:6,n:6});
    g += Bd(X[2],YB,6);
    /* 8 · ZenML */
    g += pl(X[3],YB,'ORQUESTRAÇÃO',7);
    ['crawl','dedup','load'].forEach((t,i)=>{ g += D.box({x:X[3]+14+i*66,y:322,w:56,h:28,t,s:7,n:7,badge:false,fs:11}); if (i < 2) g += D.edge([[X[3]+70+i*66,336],[X[3]+80+i*66,336]],{s:7,n:7,flow:false}); });
    g += T(X[3]+14,372,'ZenML: steps tipados em um DAG',7,{c:'t1',size:10}) + T(X[3]+14,388,'crawl roda em paralelo por link',7,{c:'t1',size:10});
    g += T(X[3]+14,412,'agenda diária; cache por entrada',7,{c:'t2',size:10}) + T(X[3]+14,428,'e rastreio de cada execução',7,{c:'t2',size:10});
    g += T(X[3]+14,458,'T = ⌈N/ρ⌉ = ⌈'+N+' / '+nf(RHO,1)+'⌉',7,{c:'tmb',size:10.5});
    g += T(X[3]+14,476,'= '+TRUN+' s ≈ '+nf(TRUN/60,1)+' min',7,{c:'tmb',size:10.5});
    g += T(X[3]+14,504,'reprodutível: mesma entrada,',7,{c:'t2',size:10}) + T(X[3]+14,520,'mesmo resultado no warehouse',7,{c:'t2',size:10});
    g += D.edge([[X[2]+216,417],[X[3],417]],{s:7,n:7});
    g += Bd(X[3],YB,7);
    return g;
  },
  steps:[
    {t:'Fontes', d:'$\\mathcal{U}=\\{u_1,\\dots,u_N\\}$', cap:`A coleta começa com uma lista de <b>URLs</b> de fontes bem diferentes: um repositório do GitHub, um artigo do Medium, um perfil do LinkedIn, um blog avulso. Cada uma tem formato, paginação e regras próprias. No exemplo são N = ${N} links por execução, e o pipeline precisa tratá-los todos sem que o resto do sistema saiba a diferença.`,
      sym:[['u_j','j-ésima URL a coletar'],['N','total de links por execução']]},
    {t:'Dispatcher', d:'$c(u)=\\text{1º }\\pi_i\\text{ que casa}$', cap:`O <b>dispatcher</b> é uma tabela de padrões (expressões regulares) para classes de crawler. Dada uma URL, devolve a classe do primeiro padrão que casa: <code>medium\\.com</code> leva ao <code>MediumCrawler</code>. Se nenhum casa, vale o padrão final, o crawler de artigo avulso. É o padrão <b>factory/registry</b>: acrescentar uma fonte nunca muda o código que chama.`,
      sym:[['\\pi_i','padrão (regex) da i-ésima entrada'],['c(u)','classe de crawler escolhida']], ex:`c(\\texttt{medium.com/@ana/post})=\\texttt{MediumCrawler}`},
    {t:'Interface base', d:'$\\mathrm{extract}:u\\mapsto\\{d_k\\}$', cap:`Todos os crawlers herdam de uma classe abstrata <b>BaseCrawler</b> e implementam o mesmo método <code>extract(link)</code>, que recebe uma URL e grava documentos. O contrato único é o que permite orquestrar tudo da mesma forma: as fontes mudam, a interface de operação permanece estável.`,
      sym:[['d_k','k-ésimo documento extraído da URL']]},
    {t:'Crawlers', d:'$\\rho=\\min(w/t,\\ n/\\delta)$', cap:`Cada crawler faz uma requisição com <b>retry e backoff exponencial</b> (espera 1, 2, 4 s…), interpreta a página e limpa o texto. A vazão não depende só dos ${W} trabalhadores: por <b>cortesia</b> com cada domínio se espera δ = ${nf(DEL,1)} s entre requisições, então ${ND} domínios admitem no máximo ${nf(ND/DEL,1)} páginas/s. Com t = ${nf(TF,1)} s por página, ${W} workers dariam ${nf(W/TF,1)}; o limite por domínio manda: ρ = ${nf(RHO,1)} pág/s.`,
      sym:[['w','trabalhadores em paralelo'],['t','tempo médio por página (s)'],['n','domínios distintos'],['\\delta','atraso mínimo por domínio (s)']], ex:`\\rho=\\min(${nf(W/TF,1).replace(',','{,}')};\\ ${nf(ND/DEL,1).replace(',','{,}')})=${nf(RHO,1).replace(',','{,}')}\\ \\text{pag/s}`},
    {t:'Domínio e ODM', d:'$d=(\\mathrm{id},\\mathrm{plataforma},\\mathrm{autor},\\mathrm{conteúdo},\\mathrm{link})$', cap:`O texto coletado vira uma <b>entidade de domínio</b> padronizada: id, plataforma, autor, conteúdo e link. O <b>ODM</b> (Object-Document Mapping) liga a classe Python ao documento do MongoDB, validando o schema e gravando por <i>upsert</i> com a chave do link, de modo que repetir a coleta não duplica documentos.`,
      sym:[['d','documento padronizado'],['\\mathrm{link}','chave de upsert']]},
    {t:'Deduplicação', d:'$P(s)=1-(1-s^r)^b$', cap:`Na prática, o mesmo texto aparece em várias fontes. A <b>similaridade de Jaccard</b> J(A,B) = |A∩B| / |A∪B| entre conjuntos de shingles mede o quão parecidos são dois documentos. O <b>MinHash</b> a estima: a probabilidade de dois documentos terem o mesmo mínimo sob uma permutação aleatória é exatamente J. Com k = ${K} permutações, a assinatura é dividida em b = ${B} bandas de r = ${R} linhas (LSH): dois documentos viram candidatos se alguma banda for idêntica, com probabilidade P(s), uma curva em S com limiar perto de ${nf(THR,2)}.`,
      sym:[['J(A,B)','similaridade de Jaccard'],['k=br','tamanho da assinatura'],['b,\\ r','bandas e linhas por banda']], ex:`P(0{,}8)=1-(1-0{,}8^{${R}})^{${B}}=${nf(lsh(.8,B,R),3).replace(',','{,}')}`},
    {t:'MongoDB', d:'$N_{final}=N-\\textstyle\\sum_c \\mathrm{dup}_c$', cap:`O <b>MongoDB</b> é o data warehouse bruto: texto e metadados, uma coleção por categoria, sem vetores nem datasets derivados, que pertencem a outros pipelines. Na deduplicação saíram ${REMOVED} documentos (${nf(REMOVED/N*100,1)}%), quase todos posts repetidos entre plataformas: ${N} links viram ${FINAL} documentos únicos.`,
      sym:[['\\mathrm{dup}_c','duplicatas removidas na categoria c']], ex:`N_{final}=${N}-(${COLL.map(c=>c.rm).join('+')})=${FINAL}`},
    {t:'Orquestração', d:'$T=\\lceil N/\\rho\\rceil$', cap:`O <b>ZenML</b> transforma o script em pipeline: steps tipados (crawl, dedup, load) num DAG, agendamento diário, <b>cache</b> por entrada (um step com a mesma entrada não reexecuta) e rastreio de cada execução. A coleta de ${N} links a ρ = ${nf(RHO,1)} pág/s leva ${TRUN} s, cerca de ${nf(TRUN/60,1)} min, e é reprodutível.`,
      sym:[['T','duração da execução (s)'],['\\rho','vazão do crawler (pág/s)']], ex:`T=\\lceil ${N}/${nf(RHO,1).replace(',','{,}')}\\rceil=${TRUN}\\ \\mathrm{s}`, ms:5200}
  ],
  fm:[
    {n:1, tex:'c(u)=c_i,\\quad i=\\min\\{\\,i:\\ \\mathrm{match}(\\pi_i,u)\\,\\}', lbl:'escolha do crawler pela URL'},
    {n:3, tex:'\\rho=\\min\\!\\Big(\\frac{w}{t},\\ \\frac{n}{\\delta}\\Big),\\qquad T=\\Big\\lceil\\frac{N}{\\rho}\\Big\\rceil', lbl:'vazão limitada por domínio e duração', hot:[3,7]},
    {n:4, tex:'d=(\\mathrm{id},\\ \\mathrm{plataforma},\\ \\mathrm{autor},\\ \\mathrm{conteúdo},\\ \\mathrm{link})', lbl:'entidade de domínio'},
    {n:5, tex:'J(A,B)=\\frac{|A\\cap B|}{|A\\cup B|},\\qquad \\Pr\\big[\\min\\pi(A)=\\min\\pi(B)\\big]=J(A,B)', lbl:'Jaccard e MinHash'},
    {n:5, tex:'\\hat J=\\frac1k\\sum_{i=1}^{k}\\mathbb{1}[h_i(A)=h_i(B)],\\qquad \\mathrm{dp}(\\hat J)=\\sqrt{J(1-J)/k}', lbl:'estimador e erro padrão'},
    {n:5, tex:'P(s)=1-\\big(1-s^{\\,r}\\big)^{b},\\qquad s^\\star\\approx(1/b)^{1/r},\\quad k=b\\,r', lbl:'LSH por bandas: curva em S'},
    {n:6, tex:'N_{final}=N-\\sum_{c}\\mathrm{dup}_c', lbl:'documentos únicos no warehouse'},
    {n:7, tex:'\\text{espera}_k=b_0\\,2^{k}\\ (\\text{backoff}),\\qquad \\text{cache}(\\text{step})=\\mathrm{hash}(\\text{entrada})', lbl:'retry e cache do orquestrador', hot:[3,7]}
  ],
  charts:[
    {name:'LSH: curva em S', prov:'calc', note:`<b>Cálculo exato</b> de P(s) = 1 − (1 − s^r)^b com k = ${K} permutações, para três divisões da assinatura. Com b = ${B} e r = ${R} (a do diagrama): P(0,8) = ${nf(lsh(.8,B,R)*100,1)}% e P(0,5) = ${nf(lsh(.5,B,R)*100,1)}%, limiar em ${nf(THR,2)}. Mais bandas (b = 32, r = 4) encontram mais duplicatas, mas deixam passar falsos candidatos (P(0,5) = ${nf(lsh(.5,32,4)*100,0)}%); menos bandas (b = 8, r = 16) são exigentes demais.`,
      fn: api => { const ss = Array.from({length:101},(_,i)=>i/100);
        return DL.C.lines({series:[
          {name:'b = 16, r = 8', pts:ss.map(s=>[s, lsh(s,16,8)*100]), col:DL.SER[0], w:2.6},
          {name:'b = 32, r = 4', pts:ss.map(s=>[s, lsh(s,32,4)*100]), col:DL.SER[1], w:2.2},
          {name:'b = 8, r = 16', pts:ss.map(s=>[s, lsh(s,8,16)*100]), col:DL.SER[2], w:2.2}],
          xmin:0, xmax:1, ymin:0, ymax:100, xt:[0,.2,.4,.6,.8,1], xl:'similaridade de Jaccard s', yl:'prob. de virar candidato', xf:v=>nf(v,1), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', marks:[{x:.8, label:'s = 0,8'}]})(api); }},
    {name:'Erro do MinHash', prov:'sim', note:`<b>Simulação</b> com rng semeado: dois conjuntos de ${SET.a} e ${SET.b} shingles com ${SET.inter} em comum (J = ${nf(JTRUE,2)}). Para cada k, 300 repetições de k permutações aleatórias; o gráfico mostra a raiz do erro quadrático médio de Ĵ. A curva teórica é √(J(1−J)/k): com k = ${K}, ${nf(Math.sqrt(JTRUE*(1-JTRUE)/K),3)}. O erro cai com 1/√k, então quadruplicar a assinatura só divide o erro por dois.`,
      fn: api => DL.C.lines({series:[
        {name:'simulação (300 repetições)', pts:SIM, col:DL.SER[0], w:2.4},
        {name:'teoria √(J(1−J)/k)', pts:SIM.map(p=>[p[0], Math.sqrt(JTRUE*(1-JTRUE)/p[0])]), col:DL.SER[5], w:2, dash:[5,4]}],
        xmin:8, xmax:512, ymin:0, ymax:.16, xt:[8,128,256,384,512], xl:'k (permutações na assinatura)', yl:'erro RMS de Ĵ', xf:v=>nf(v,0), yf:v=>nf(v,2), tf:v=>nf(v,3), marks:[{x:K, label:'k = '+K}]})(api)},
    {name:'Vazão do crawler', prov:'calc', note:`<b>Cálculo exato</b> de ρ = min(w/t, n/δ) com t = ${nf(TF,1)} s e n = ${ND} domínios, em milhares de páginas por hora. Os trabalhadores só ajudam até saturar o limite de cortesia: com δ = 1 s, a vazão trava em ${nf(ND/1*3.6,1)} mil pág/h a partir de w ≈ ${nf(ND*TF/1,1)}; com δ = 2 s, em ${nf(ND/2*3.6,1)} mil. Acrescentar workers depois disso só gasta recursos.`,
      fn: api => { const ws = Array.from({length:32},(_,i)=>i+1), rate = (w,d) => Math.min(w / TF, ND / d) * 3.6;
        return DL.C.lines({series:[
          {name:'δ = 0,5 s', pts:ws.map(w=>[w, rate(w,.5)]), col:DL.SER[2], w:2.2},
          {name:'δ = 1 s', pts:ws.map(w=>[w, rate(w,1)]), col:DL.SER[0], w:2.6},
          {name:'δ = 2 s', pts:ws.map(w=>[w, rate(w,2)]), col:DL.SER[1], w:2.2}],
          xmin:1, xmax:32, ymin:0, ymax:30, xt:[1,8,16,24,32], xl:'trabalhadores w', yl:'mil páginas por hora', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil/h', marks:[{x:W, label:'w = '+W}]})(api); }}
  ],
  cards:{
    oque:'O pipeline de coleta do LLM Twin: dispatcher que escolhe o crawler pela URL, interface base única, crawlers por plataforma, entidades de domínio com ODM, e o data warehouse NoSQL, tudo orquestrado pelo ZenML. A deduplicação MinHash/LSH é a etapa de qualidade clássica que fecha a esteira.',
    intuicao:'Isolar o que muda (cada fonte) atrás de uma interface estável deixa o resto do sistema indiferente à origem. A deduplicação troca comparar todos os pares (quadrático) por comparar só quem colide em alguma banda, com garantia probabilística exata.',
    quando:'Sempre que o corpus de treino ou de RAG vem de fontes heterogêneas e se repete no tempo. Duplicatas inflam o treino, viram memorização e poluem o retrieval, então remover quase-duplicatas vale mais que parece.',
    limite:'Crawlers quebram quando a página muda; há limites legais e de termos de uso por plataforma. LSH é probabilístico: pode deixar passar pares perto do limiar e gerar falsos candidatos, que se confirmam calculando J de verdade.',
    custo:'A vazão é limitada pela cortesia por domínio, não pela CPU. MinHash custa k hashes por documento (O(N·k)); as bandas são tabelas hash, quase lineares no tamanho do corpus.'
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook, cap. 3: Data Engineering. Packt."},
    {k:'paper', t:'Broder, A. Z. (1997). On the resemblance and containment of documents. Compression and Complexity of Sequences (SEQUENCES 1997). DOI:10.1109/SEQUEN.1997.666900.', u:'https://doi.org/10.1109/SEQUEN.1997.666900'},
    {k:'read', t:'Leskovec, J.; Rajaraman, A.; Ullman, J. D. (2020). Mining of Massive Datasets, 3ª ed., cap. 3: Finding Similar Items. Cambridge University Press.', u:'http://www.mmds.org/'},
    {k:'paper', t:'Lee, K. et al. (2022). Deduplicating Training Data Makes Language Models Better. ACL 2022. arXiv:2107.06499.', u:'https://arxiv.org/abs/2107.06499'},
    {k:'soft', t:'Repositório do livro: LLM Engineers Handbook (código do LLM Twin).', u:'https://github.com/PacktPublishing/LLM-Engineers-Handbook'}
  ],
  books:[['llmhb','Cap. 3 — Data Engineering'],['fode','Ingestão e armazenamento de dados'],['iir','Crawling e quase-duplicatas']],
  flow:'data_collection'
});
})();
