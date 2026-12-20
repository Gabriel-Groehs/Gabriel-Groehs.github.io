/* Data warehouse NoSQL + camada ODM — documento JSON, classes Pydantic, validação na fronteira, categorias, índices, upsert idempotente.
   Exemplo: 100 documentos na entrada (96 válidos, 4 rejeitados); corpus de 1000 docs (480 articles, 310 posts, 210 code);
   N = 10^6 documentos, B-tree com ramificação m = 100 (3 leituras). Composição do corpus: ilustração (a página declara "illustrative"). */
(function(){
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
const rv = (i,j,s)=>.15+.75*(((i*7+j*13+s*5)%11)/10);
const CAT = [['articles',480],['posts',310],['code',210]];
const TOT = CAT.reduce((a,c)=>a+c[1],0);
const REJ = new Set([7,23,58,81]);           // 4 de 100 documentos rejeitados
const M = 100, lg = N => Math.ceil(Math.log(N)/Math.log(M)-1e-9);
const pct = v => String(Math.round(v)).replace('.',',')+'%';

DL.model({
  id:'doc_store', name:'Warehouse NoSQL e ODM', full:'Banco de documentos, camada ODM com Pydantic, índices e upsert idempotente',
  authors:'Iusztin & Labonne (LLM Engineer\'s Handbook)', venue:'LLM Engineer\'s Handbook, Packt, 2024',
  fam:'dados', tipo:'sup', apps:['nlp','gen'],
  summary:'Texto, código e metadados cabem num banco de documentos. Uma camada ODM tipada valida na fronteira, índices aceleram a busca e o upsert idempotente evita duplicar.',
  diaTitle:'documento JSON, classes ODM, validação, índices e upsert',
  vb:'0 0 960 580',
  legend:['box','ten','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const jl = ['{','  "_id": "0646bfc1edaf",','  "platform": "medium",','  "author_id": "gg-01",','  "link": "medium.com/@gg/llm-twin",','  "content": { "title": "…", "text": "…" },','  "category": "articles"','}'];
    return `
    <!-- 0: documento -->
    ${D.plate({x:16,y:30,w:300,h:260,label:'DOCUMENTO · JSON',s:0,n:0,hot:[0]})}
    ${jl.map((l,i)=>D.txt(32,64+i*22,l,{c:'t2',a:'start',s:0,n:0,hot:[0]})).join('')}
    ${D.txt(166,262,'esquema flexível, 1 documento por página',{c:'t2',s:0,n:0,hot:[0],size:10.5})}
    <!-- 1: ODM -->
    ${E([[316,160],[336,160]],{s:1,n:1})}
    ${D.plate({x:336,y:30,w:300,h:260,label:'ODM · PYDANTIC',s:1,n:1,hot:[1]})}
    ${D.box({x:352,y:56,w:268,h:36,t:'NoSQLBaseDocument',sub:'save() · bulk_find() · to_mongo()',fs:12.5,s:1,n:1,c:'dark'})}
    ${['ArticleDocument','PostDocument','RepositoryDocument'].map((t,i)=>D.box({x:352,y:108+i*50,w:268,h:38,t:t,fs:13,s:1,n:1,badge:false})).join('')}
    ${E([[486,92],[486,108]],{s:1,n:1,flow:false})}
    ${D.txt(486,268,'herdam a interface · tipos validados',{c:'t2',s:1,n:1,hot:[1]})}
    <!-- 2: validação -->
    ${E([[636,160],[656,160]],{s:2,n:2})}
    ${D.plate({x:656,y:30,w:272,h:260,label:'VALIDAÇÃO NA FRONTEIRA',s:2,n:2,hot:[2]})}
    ${D.grid({x:674,y:66,rows:10,cols:10,cell:9,gap:1,s:2,n:2,vals:(i,j)=>REJ.has(i*10+j)?.1:.85,badge:false})}
    ${D.txt(796,86,'96 válidos',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(796,104,'→ upsert no banco',{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(796,140,'4 rejeitados',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(796,158,'campo ausente ou',{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(796,174,'tipo errado',{c:'t2',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(792,232,'ValidationError antes',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(792,250,'de tocar o banco',{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(792,274,'taxa de rejeição 4%',{c:'tmb',s:2,n:2,hot:[2]})}
    <!-- 3: categorias -->
    ${D.plate({x:16,y:310,w:440,h:250,label:'CATEGORIAS DE DADOS',s:3,n:3,hot:[3]})}
    ${D.bars({x:40,y:350,w:170,h:96,vals:CAT.map(c=>c[1]),max:500,gap:12,labels:CAT.map(c=>c[0]),vlabels:CAT.map(c=>pct(c[1]/TOT*100)),s:3,n:3})}
    ${[['articles','limpeza + chunking'],['posts','curtos: sem chunking'],['code','não quebrar a função']].map((r,i)=>D.box({x:246,y:340+i*50,w:196,h:40,t:r[0],sub:r[1],fs:13,s:3,n:3,badge:i===0})).join('')}
    ${D.txt(236,496,'a categoria viaja como metadado',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(236,516,'até o vector DB (OVM)',{c:'t2',s:3,n:3,hot:[3]})}
    ${D.txt(236,540,'composição do corpus: ilustrativa',{c:'t2',s:3,n:3,hot:[3],size:10.5})}
    <!-- 4: índices -->
    ${D.plate({x:476,y:310,w:230,h:250,label:'ÍNDICES',s:4,n:4,hot:[4]})}
    ${D.grid({x:496,y:354,rows:6,cols:6,cell:11,gap:2,s:4,n:4,vals:()=>.8,badge:false})}
    ${D.txt(533,442,'varredura',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(533,458,'10⁶ lidos',{c:'t2',s:4,n:4,hot:[4]})}
    ${['raiz','nó','folha'].map((t,i)=>D.box({x:600,y:354+i*34,w:80,h:26,t:t,fs:12,s:4,n:4,badge:false,c:i===2?'dark':''})
      + (i<2 ? E([[640,380+i*34],[640,388+i*34]],{s:4,n:4,flow:false}) : '')).join('')}
    ${D.txt(640,458,'B-tree',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(640,474,'3 leituras',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(591,504,'filtro: author_id + platform',{c:'t2',s:4,n:4,hot:[4]})}
    ${D.txt(591,528,'O(N) → O(log N)',{c:'tmb',s:4,n:4,hot:[4]})}
    <!-- 5: upsert -->
    ${D.plate({x:718,y:310,w:210,h:250,label:'UPSERT IDEMPOTENTE',s:5,n:5,hot:[5]})}
    ${D.box({x:732,y:338,w:182,h:30,t:'chave: _id = SHA-256',fs:12,s:5,n:5})}
    ${E([[769,368],[769,384]],{s:5,n:5,flow:false})}${E([[877,368],[877,384]],{s:5,n:5,flow:false})}
    ${D.grid({x:738,y:386,rows:4,cols:4,cell:14,gap:2,s:5,n:5,vals:(i,j)=>(i===3&&j===1)?.95:.15+.2*rv(i,j,4),badge:false})}
    ${D.op({x:823,y:416,t:'=',s:5,n:5})}
    ${D.grid({x:846,y:386,rows:4,cols:4,cell:14,gap:2,s:5,n:5,vals:(i,j)=>(i===3&&j===1)?.95:.15+.2*rv(i,j,4),badge:false})}
    ${D.txt(769,470,'D′ = upsert(D, d)',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(877,486,'D″ = upsert(D′, d)',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(823,516,'reexecutar = mesmo estado',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(823,538,'nenhuma linha nova',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Documento JSON', d:'esquema flexível', cap:'Texto, código e metadados não têm forma fixa, e cabem num <b>banco de documentos</b>. O livro usa o MongoDB como data warehouse do LLM Twin: um documento por página, com proveniência (plataforma, autor, link).',
      sym:[['d','documento JSON'],['\\text{id}','chave única do documento']]},
    {t:'Camada ODM', d:'classes Pydantic', cap:'O <b>ODM</b> faz para documentos o que um ORM faz para tabelas: ArticleDocument, PostDocument e RepositoryDocument herdam de uma base que sabe salvar, buscar e converter.',
      sym:[['M','modelo Pydantic tipado'],['\\bot','rejeitado na validação']]},
    {t:'Validação', d:'na fronteira', cap:'A validação acontece na entrada: documento malformado <b>não entra</b>. De 100 documentos recebidos, 96 passam e 4 são rejeitados, uma taxa de 4%, medida como métrica da pipeline.',
      ex:'r=4/100=4\\%'},
    {t:'Categorias', d:'articles, posts, code', cap:'As <b>categorias</b> pedem tratamentos diferentes adiante: articles viram chunks, posts curtos dispensam chunking e código não é quebrado no meio de uma função. Com 1000 documentos, 48% são articles.',
      ex:'480+310+210=1000\\;\\Rightarrow\\;p_{\\text{articles}}=48\\%'},
    {t:'Índices', d:'$O(N)\\to O(\\log N)$', cap:'Sem índice em <b>author_id</b> e <b>platform</b>, cada consulta varre o corpus inteiro. Com uma B-tree de ramificação 100, 1 milhão de documentos se alcança em 3 leituras.',
      ex:'\\lceil\\log_{100}10^6\\rceil=3\\ \\text{leituras}'},
    {t:'Upsert idempotente', d:'$f(f(D))=f(D)$', cap:'Gravar com <b>upsert</b> na chave determinística torna a carga idempotente: aplicar duas vezes é o mesmo que uma. Reexecutar a ingestão não cria linhas novas.',
      ex:'D\'\\!=\\!\\text{upsert}(D,d)\\Rightarrow\\text{upsert}(D\',d)=D\'', ms:5200}
  ],
  fm:[
    {n:0, tex:'d=(\\mathrm{id},\\ \\mathrm{plat},\\ \\mathrm{autor},\\ \\mathrm{link},\\ x)', lbl:'documento: chave, proveniência e conteúdo'},
    {n:1, tex:'d=M(\\mathrm{raw})\\in\\mathcal{D}\\quad\\text{ou}\\quad\\bot', lbl:'ODM: vira documento tipado ou é rejeitado'},
    {n:2, tex:'r=\\frac{\\#\\,\\text{rejeitados}}{\\#\\,\\text{recebidos}}', lbl:'taxa de rejeição na validação'},
    {n:3, tex:'p_c=\\frac{n_c}{\\sum_k n_k}', lbl:'composição do corpus por categoria'},
    {n:4, tex:'T_{\\text{scan}}=O(N),\\qquad T_{\\text{índice}}=O(\\log_m N)', lbl:'consulta sem e com índice (m = ramificação)'},
    {n:5, tex:'\\mathrm{upsert}\\big(\\mathrm{upsert}(D,d),d\\big)=\\mathrm{upsert}(D,d)', lbl:'idempotência: aplicar duas vezes = uma'}
  ],
  charts:[
    {name:'Leituras × tamanho', prov:'calc', note:'Documentos lidos por consulta em função do corpus N: varredura completa lê N; índice B-tree com ramificação 100 lê ⌈log₁₀₀ N⌉ páginas. Com 10 milhões de documentos, 10⁷ contra 4 leituras.',
      fn: api => { const ns = []; for (let n=1e3; n<=1e7*1.01; n*=Math.pow(10,.25)) ns.push(Math.round(n));
        const sup = v => { const e = Math.round(Math.log10(v)); return '10'+String(e).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]); };
        return DL.C.lines({xmin:1e3, xmax:1e7, ymin:1, ymax:1e7, xlog:true, ylog:true, xl:'documentos no corpus N', yl:'leituras por consulta', xt:[1e3,1e4,1e5,1e6,1e7], yt:[1,10,100,1e3,1e4,1e5,1e6,1e7], xf:sup, yf:sup, tf:v=>api.nf(v,0),
          series:[{name:'varredura O(N)', pts:ns.map(n=>[n,n]), col:DL.SER[1]},{name:'B-tree m = 100', pts:ns.map(n=>[n,lg(n)]), col:DL.SER[0]}],
          marks:[{x:1e6, label:'10⁶'}]})(api); }},
    {name:'Corpus por categoria', prov:'sim', note:'Composição ilustrativa de um corpus de 1000 documentos (480 articles, 310 posts, 210 code), como na página. Cada categoria segue um caminho próprio de limpeza, chunking e instruções.',
      fn: api => DL.C.bars({cats:CAT.map(c=>c[0]), series:[{name:'% do corpus', vals:CAT.map(c=>c[1]/TOT*100)}], dec:0, unit:'%', max:60, xl:'% do corpus por categoria', catHead:'Categoria', hl:[0]})(api)}
  ],
  cards:{
    oque:'Warehouse de documentos (MongoDB) com camada ODM tipada em Pydantic: valida na entrada, indexa por autor e plataforma e grava com upsert idempotente.',
    intuicao:'É um arquivo de pastas, não de tabelas: cada página é uma pasta com etiqueta, o porteiro (Pydantic) barra pasta rasgada e o índice evita folhear o arquivo inteiro.',
    quando:'Dados não estruturados e heterogêneos (texto, código, metadados) que mudam de forma e precisam de proveniência.',
    limite:'Sem índices em campos de filtro (author_id, platform) as consultas degradam rápido; esquema flexível exige validação disciplinada.',
    custo:'Índices ocupam espaço e encarecem a escrita; a validação por documento adiciona CPU, barata perto de reprocessar dados ruins.'
  },
  refs:[
    {k:'paper', t:'MongoDB. Data modeling.', u:'https://www.mongodb.com/docs/manual/data-modeling/'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Pydantic documentation.', u:'https://docs.pydantic.dev/'}
  ],
  books:[]
});
})();
