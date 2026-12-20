/* Ingestão — fontes, Crawler Dispatcher (regex por domínio), BaseCrawler, vazão com polidez, ETL em documentos de domínio
   e upsert idempotente. Exemplo: W = 4 workers, ℓ = 2 s por página, r_max = 3 páginas/s; id = SHA-256 da URL normalizada. */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const L = 2, RMAX = 3;                       // latência média (s) e taxa máxima por domínio (páginas/s)
const thr = W => Math.min(W/L, RMAX);        // vazão do pool
const WS = [1,2,4,6,8];
const ROWS = [
  ['github.com/gg/llm-twin','repositório','github\\.com','→ GithubCrawler','GithubCrawler','git clone · percorre a árvore'],
  ['medium.com/@gg/llm-twin','artigo','medium\\.com','→ MediumCrawler','MediumCrawler','navegador headless (Selenium)'],
  ['linkedin.com/in/gg','posts','linkedin\\.com','→ LinkedInCrawler','LinkedInCrawler','headless + login · posts'],
  ['gg.substack.com','newsletter','.*','→ CustomArticleCrawler','CustomArticleCrawler','HTTP GET + parser de HTML']
];
const ID = '0646bfc1edaf';                   // sha256('https://medium.com/@gg/llm-twin')[:12]

DL.model({
  id:'ingest', name:'Ingestão e crawlers', full:'Crawler Dispatcher, BaseCrawler, polidez e carga idempotente',
  authors:'Iusztin & Labonne (LLM Engineer\'s Handbook)', venue:'LLM Engineer\'s Handbook, Packt, 2024',
  fam:'dados', tipo:'sup', apps:['nlp','gen'],
  summary:'A qualidade do LLM nasce da coleta. Um dispatcher escolhe o crawler certo por regex de domínio, o ETL padroniza tudo em documentos e a carga idempotente evita duplicatas.',
  diaTitle:'URL → dispatcher → crawler → documento → warehouse',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    const ry = i => 52+i*56;
    const rows = ROWS.map((r,i)=>{
      const y = ry(i), cy = y+23;
      return D.box({x:30,y,w:166,h:46,t:r[0],sub:r[1],fs:11.5,s:0,n:0,badge:i===0,c:'soft'})
        + E([[196,cy],[240,cy]],{s:1,n:1})
        + D.box({x:240,y,w:232,h:46,t:r[2],sub:r[3],fs:13,s:1,n:1,badge:i===0})
        + E([[472,cy],[520,cy]],{s:2,n:2})
        + D.box({x:520,y,w:394,h:46,t:r[4],sub:r[5],fs:13,s:2,n:2,badge:i===0,c:i===3?'dark':''});
    }).join('');
    return `
    ${D.plate({x:16,y:30,w:190,h:270,label:'FONTES · URLs',s:0,n:0,hot:[0]})}
    ${D.plate({x:226,y:30,w:260,h:270,label:'DISPATCHER · REGEX',s:1,n:1,hot:[1]})}
    ${D.plate({x:506,y:30,w:422,h:270,label:'BASECRAWLER · extract(link, user)',s:2,n:2,hot:[2]})}
    ${rows}
    <!-- 3: pool com polidez -->
    ${D.plate({x:16,y:320,w:384,h:240,label:'POOL DE WORKERS · POLIDEZ',s:3,n:3,hot:[3]})}
    ${D.txt(208,348,'robots.txt (RFC 9309) · limite por domínio',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.tokens({id:'q',x:46,y:358,words:['u1','u2','u3','u4','u5','u6'],w:40,h:24,gap:6,s:3,n:3})}
    ${D.txt(340,375,'fila',{c:'t2',s:3,n:3,hot:[3]})}
    ${E([[208,382],[208,400]],{s:3,n:3,flow:false})}
    ${[0,1,2,3].map(i=>D.box({x:30+i*92,y:402,w:84,h:34,t:'worker '+(i+1),fs:12,s:3,n:3,badge:false})).join('')}
    ${D.bars({x:44,y:470,w:190,h:38,vals:WS.map(thr),max:3,gap:8,labels:WS.map(w=>'W='+w),vlabels:WS.map(w=>String(thr(w)).replace('.',',')),cols:(i)=>WS[i]===4?'var(--bc)':'color-mix(in srgb,var(--bc) 45%,#fff)',op:.95,s:3,n:3})}
    ${D.txt(318,478,'W = 4 workers',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(318,497,'ℓ = 2 s por página',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(318,516,'r_max = 3 págs/s',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(318,540,'vazão = 2 págs/s',{c:'tmb',s:3,n:3,hot:[3]})}
    <!-- 4: ETL -->
    ${E([[620,300],[620,330]],{s:4,n:4})}
    ${D.plate({x:420,y:320,w:250,h:240,label:'ETL · DOCUMENTOS',s:4,n:4,hot:[4]})}
    ${[['ArticleDocument','title · content · link'],['PostDocument','text · images · link'],['RepositoryDocument','name · link · content']].map((r,i)=>D.box({x:436,y:346+i*66,w:218,h:50,t:r[0],sub:r[1],fs:13,s:4,n:4,badge:i===0})).join('')}
    ${D.txt(545,545,'tipado e validado (Pydantic)',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- 5: id + upsert -->
    ${E([[670,440],[700,440]],{s:5,n:5})}
    ${D.plate({x:690,y:320,w:238,h:240,label:'WAREHOUSE · UPSERT',s:5,n:5,hot:[5]})}
    ${D.txt(809,346,'medium.com/@gg/llm-twin/',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(809,364,'medium.com/@gg/llm-twin?utm=x',{c:'t2',s:5,n:5,hot:[5]})}
    ${E([[809,372],[809,386]],{s:5,n:5,flow:false})}
    ${D.box({x:704,y:388,w:210,h:50,t:'normalize + SHA-256',sub:'id = '+ID,fs:12.5,s:5,n:5,badge:false})}
    ${E([[809,438],[809,456]],{s:5,n:5})}
    ${D.box({x:734,y:458,w:150,h:34,t:'upsert(id, doc)',fs:12.5,s:5,n:5,badge:false,c:'dark'})}
    ${D.grid({x:730,y:506,rows:2,cols:10,cell:13,gap:2,s:5,n:5,vals:(i,j)=>(i===0&&j===4)?.95:.2+.1*((i*3+j)%4),badge:false})}
    ${D.txt(809,550,'duas execuções = 1 linha',{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Fontes e URLs', d:'GitHub, Medium, LinkedIn…', cap:'O ETL extrai o conteúdo do próprio autor: repositórios, artigos, posts e newsletters. Cada fonte chega como uma <b>URL</b>, e cada uma exige uma técnica de coleta diferente.',
      sym:[['u','URL da fonte'],['\\operatorname{host}(u)','domínio decide o crawler']]},
    {t:'Dispatcher', d:'primeira regex que casa', cap:'O <b>Crawler Dispatcher</b> é uma fábrica: dada a URL, testa regex de domínio em ordem e devolve o crawler certo. A última regex, ponto-asterisco, pega o que sobrar com o crawler genérico.',
      ex:'\\text{medium.com/@gg/}\\ldots\\to\\text{MediumCrawler}'},
    {t:'BaseCrawler', d:'extract(link, user)', cap:'Todos os crawlers herdam de <b>BaseCrawler</b> e expõem o mesmo <i>extract(link, user)</i>. Clone de repositório, navegador headless ou HTTP simples ficam escondidos atrás da interface.',
      sym:[['\\text{extract}','interface comum'],['\\text{aberto/fechado}','nova fonte = nova classe']]},
    {t:'Polidez e vazão', d:'$\\min(W/\\ell,\\,r_{\\max})$', cap:'Um pool de W workers rouba URLs da fila, mas o <b>robots.txt</b> e o limite por domínio impõem um teto. Com W = 4, ℓ = 2 s e r_max = 3 págs/s, a vazão é de 2 páginas por segundo.',
      ex:'\\min(4/2,\\,3)=2\\ \\text{págs/s}'},
    {t:'ETL e documentos', d:'Article · Post · Repository', cap:'O ETL padroniza tudo em <b>documentos de domínio</b>: ArticleDocument, PostDocument e RepositoryDocument. Cada categoria segue um caminho próprio de limpeza e chunking adiante.',
      ex:'d\\in\\{\\text{Article},\\text{Post},\\text{Repository}\\}'},
    {t:'ID e upsert', d:'SHA-256 da URL', cap:'O id é o <b>SHA-256 da URL normalizada</b>, então as duas variantes da mesma página (com barra final ou parâmetro utm) viram a mesma chave. A carga é um upsert: reexecutar não duplica.',
      ex:'\\operatorname{id}=\\text{0646bfc1edaf}\\ldots', ms:5200}
  ],
  fm:[
    {n:0, tex:'u\\;\\mapsto\\;\\operatorname{host}(u)', lbl:'a fonte é identificada pelo domínio da URL'},
    {n:1, tex:'c(u)=\\min\\{\\,k:\\ \\operatorname{match}(r_k,u)\\,\\}', lbl:'dispatcher: primeira regex que casa'},
    {n:2, tex:'d=c(u).\\operatorname{extract}(u,\\text{user})', lbl:'interface única do BaseCrawler'},
    {n:3, tex:'\\text{vazão}=\\min\\!\\Big(\\frac{W}{\\bar\\ell},\\;r_{\\max}\\Big)', lbl:'páginas/s: workers × latência, limitada pela polidez'},
    {n:4, tex:'d=\\operatorname{Doc}_{\\text{tipo}}(\\text{conteúdo})', lbl:'documento de domínio (Article, Post, Repository), validado'},
    {n:5, tex:'\\operatorname{id}(d)=\\operatorname{SHA256}(\\hat u_d)', lbl:'û = URL normalizada (sem barra final e utm): id determinístico'}
  ],
  charts:[
    {name:'Vazão × workers', prov:'calc', note:'Vazão = min(W/ℓ, r_max) com ℓ = 2 s e r_max = 3 págs/s. Cada worker extra soma 0,5 pág/s até W = 6; depois o limite de polidez do domínio manda e mais workers não ajudam.',
      fn: api => { const ws = Array.from({length:45},(_,i)=>1+i*.25);
        return DL.C.lines({xmin:1, xmax:12, ymin:0, ymax:3.6, xl:'workers concorrentes W', yl:'páginas por segundo', xt:[1,2,4,6,8,10,12], yt:[0,1,2,3], xf:v=>String(v), yf:v=>String(v), tf:v=>api.nf(v,2)+' págs/s',
          series:[{name:'vazão', pts:ws.map(w=>[w,thr(w)]), col:DL.SER[0]},{name:'teto r_max', pts:[[1,RMAX],[12,RMAX]], col:'#8a96a3', dash:[5,4], w:1.5}],
          marks:[{x:4, label:'W = 4'}]})(api); }},
    {name:'Tempo × workers', prov:'calc', note:'Horas para coletar 10 mil páginas com ℓ = 2 s e r_max = 3 págs/s: 10 000 / vazão. Com 1 worker, 5,6 h; com 4, 1,4 h; a partir de 6, o teto de 0,93 h.',
      fn: api => DL.C.bars({cats:['1','2','4','6','8'], series:[{name:'horas', vals:WS.map(w=>10000/thr(w)/3600)}], dec:2, unit:' h', xl:'horas para 10 mil páginas', catHead:'Workers W', hl:[2]})(api)}
  ],
  cards:{
    oque:'Camada de coleta: um dispatcher escolhe o crawler por regex de domínio, todos herdam BaseCrawler e o ETL grava documentos tipados no warehouse com upsert idempotente.',
    intuicao:'É a portaria de um prédio: o domínio decide o porteiro, todos seguem o mesmo protocolo e o livro de visitas nunca registra a mesma pessoa duas vezes.',
    quando:'Sempre que o dado vem de várias fontes heterogêneas e você quer adicionar uma nova sem tocar no resto da pipeline.',
    limite:'Páginas dinâmicas mudam de layout e quebram parsers; termos de uso, robots.txt e rate limits restringem a coleta.',
    custo:'Navegador headless é de 10 a 100 vezes mais pesado que HTTP simples; a vazão é limitada pela polidez, não pelo número de workers.'
  },
  refs:[
    {k:'paper', t:'Koster, M.; Illyes, G.; Zeller, H.; Sassman, L. (2022). Robots Exclusion Protocol. RFC 9309.', u:'https://www.rfc-editor.org/rfc/rfc9309'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Scrapy documentation.', u:'https://docs.scrapy.org/'}
  ],
  books:[]
});
})();
