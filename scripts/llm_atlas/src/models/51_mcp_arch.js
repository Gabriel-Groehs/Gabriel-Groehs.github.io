/* MCP Integration Architecture — Model Context Protocol (host, client, server). Base: especificação oficial do MCP, revisão 2025-06-18
   (modelcontextprotocol.io/specification/2025-06-18): arquitetura host/client/server, JSON-RPC 2.0, ciclo de vida (initialize →
   notifications/initialized), transportes stdio e Streamable HTTP, e as famílias tools, resources, prompts, sampling. A ESTRUTURA das mensagens
   segue a especificação (campos, métodos, nomes); os VALORES (ferramenta consultar_limite, cliente C-118, tokens, tempos) são ILUSTRATIVOS.
   Custo de contexto: n·S tokens de schemas por turno, com S = 350 tokens por tool (estimativa do exemplo, não medida). */
(function(){
const U = DL.util, nf = U.nf;
const S = 350, WIN = 200000, NT = [5,20,50,100], NEAGER = 50, NLAZY = 8, SEARCH = 300, TMAX = 30, CW = 1.25, CR = .1;
const lazyPer = NLAZY * S + SEARCH;
const eager = T => T * NEAGER * S;
const cached = T => NEAGER * S * (CW + CR * (T - 1));
const lazy = T => T * lazyPer;
const pct = n => n * S / WIN * 100;
const td = (v,d) => nf(v,d).replace(',','{,}'), tt = v => nf(v,0).replace(/\./g,'\\,');
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'mcp_arch', name:'MCP Integration Architecture', full:'Model Context Protocol: host, client e server, JSON-RPC 2.0, transportes, descoberta, tools, resources, prompts e custo de contexto',
  year:2024, authors:'Anthropic (especificação aberta do MCP)', venue:'Protocolo aberto (especificação 2025-06-18)',
  tipo:'exp', apps:['agentes'],
  summary:`O MCP padroniza como um host de IA descobre e usa capacidades externas: o host cria um client por server, os dois trocam mensagens JSON-RPC 2.0 por stdio ou Streamable HTTP, negociam versão e capabilities no initialize e só então listam e chamam tools, resources e prompts. O custo escondido está no contexto: com S = ${S} tokens por tool, ${NEAGER} tools somam ${nf(NEAGER*S,0)} tokens (${nf(pct(NEAGER),1)} % de uma janela de ${nf(WIN,0)}) em todo turno.`,
  diaTitle:'host → client por server → transporte → initialize → capabilities e descoberta → tools/call → resources e prompts → timeout, cancelamento e sampling → custo de schemas',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:9.5},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const pl = (x,y,w,h,label,n)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]}) + Bd(x,y,n);
    const ln = (x1,y1,x2,y2,n)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bc)" stroke-dasharray="3 3" stroke-opacity=".6" ${D.dat({s:n,n,hot:[n]})}/>`;
    let g = '';
    /* 1 · host, clients, servers */
    g += pl(18,18,300,196,'HOST · CLIENT · SERVER',0);
    g += `<g ${D.dat({s:0,n:0,hot:[0]})}><rect x="30" y="44" width="150" height="122" rx="6" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    g += T(38,58,'Host (aplicação com LLM)',0,{c:'tmb'});
    ['A','B','C'].forEach((c,i)=>{ const y = 66 + i * 32;
      g += D.box({x:42,y,w:126,h:26,t:'MCP Client '+c,s:0,n:0,badge:false,fs:10.5}) + D.box({x:214,y,w:92,h:26,t:['contratos','arquivos','CRM'][i],s:0,n:0,badge:false,fs:10.5,c:'ghost'}) + D.edge([[168,y+13],[214,y+13]],{s:0,n:0,flow:false}); });
    g += T(30,184,'1 client por server (relação 1:1)',0,{c:'tmb'}) + T(30,198,'o modelo só conversa com o host',0,{c:'t2'});
    /* 2 · transporte */
    g += pl(330,18,300,196,'TRANSPORT & TRUST',1);
    g += T(400,46,'stdio',1,{c:'tmb'}) + T(506,46,'Streamable HTTP',1,{c:'tmb'});
    [['processo','subprocesso local','servidor remoto'],['canal','stdin / stdout','POST + SSE opcional'],['mensagem','JSON por linha','JSON no corpo HTTP'],['sessão','vida do processo','Mcp-Session-Id'],['auth','herda o ambiente','OAuth 2.1']].forEach((r,i)=>{ const y = 66 + i * 20;
      g += T(342,y,r[0],1,{c:'t2'}) + T(400,y,r[1],1,{c:'t1'}) + T(506,y,r[2],1,{c:'t1'}); });
    g += T(342,178,'Streamable HTTP substitui o HTTP+SSE',1,{c:'tmb'}) + T(342,192,'da versão 2024-11-05 (desde 2025-03-26)',1,{c:'t2'});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    /* 3 · initialize */
    g += pl(642,18,300,196,'INITIALIZE HANDSHAKE',2);
    g += T(690,54,'client',2,{c:'tmb',a:'middle'}) + T(890,54,'server',2,{c:'tmb',a:'middle'}) + ln(690,62,690,206,2) + ln(890,62,890,206,2);
    g += T(790,80,'initialize  (id 1)',2,{c:'tmb',a:'middle'}) + D.edge([[690,86],[890,86]],{s:2,n:2,flow:false}) + T(790,99,'protocolVersion · capabilities',2,{c:'t2',a:'middle'});
    g += T(790,120,'result  (id 1)',2,{c:'tmb',a:'middle'}) + D.edge([[890,126],[690,126]],{s:2,n:2,flow:false}) + T(790,139,'versão · caps · serverInfo',2,{c:'t2',a:'middle'});
    g += T(790,160,'notifications/initialized',2,{c:'tmb',a:'middle'}) + D.edge([[690,166],[890,166]],{s:2,n:2,flow:false}) + T(790,179,'sem id: notificação, sem resposta',2,{c:'t2',a:'middle'});
    g += T(654,204,'só então: tools/list, tools/call…',2,{c:'t1'});
    g += D.edge([[630,116],[642,116]],{s:2,n:2,flow:false});
    /* 4 · capabilities e descoberta */
    g += pl(18,226,300,168,'CAPABILITIES & DISCOVERY',3);
    g += T(30,252,'capabilities declaradas pelo server',3,{c:'tmb'});
    g += `<g ${D.dat({s:3,n:3,hot:[3]})}><rect x="30" y="258" width="276" height="48" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    ['{ "tools": {"listChanged": true},','"resources": {"subscribe": true},','"prompts": {} }'].forEach((l,i)=>{ g += T(i?44:38,272+i*13,l,3,{c:'tm'}); });
    g += T(30,328,'família',3,{c:'tmb'}) + T(92,328,'quem decide',3,{c:'tmb'}) + T(176,328,'métodos',3,{c:'tmb'});
    [['tools','modelo','tools/list · tools/call'],['resources','aplicação','resources/list · read'],['prompts','usuário','prompts/list · get']].forEach((r,i)=>{ const y = 344 + i * 16; g += T(30,y,r[0],3,{c:'t1'}) + T(92,y,r[1],3,{c:'t1'}) + T(176,y,r[2],3,{c:'t1'}); });
    /* 5 · tools/call */
    g += pl(330,226,300,168,'TOOLS/CALL (JSON-RPC)',4);
    g += T(342,252,'request',4,{c:'tmb'});
    ['{"jsonrpc":"2.0","id":3,','"method":"tools/call","params":{','"name":"consultar_limite",','"arguments":{"cliente_id":"C-118"}}}'].forEach((l,i)=>{ g += T(i&&i<3?352:(i?362:342),266+i*13,l,4,{c:'tm'}); });
    g += T(342,324,'response (mesmo id)',4,{c:'tmb'});
    ['{"jsonrpc":"2.0","id":3,"result":{','"content":[{"type":"text","text":"1200000"}],','"structuredContent":{"limite_brl":1200000},','"isError":false}}'].forEach((l,i)=>{ g += T(i?352:342,338+i*13,l,4,{c:'tm'}); });
    g += D.edge([[318,310],[330,310]],{s:4,n:4,flow:false});
    /* 6 · resources e prompts */
    g += pl(642,226,300,168,'RESOURCES & PROMPTS',5);
    g += T(654,252,'resources/read',5,{c:'tmb'}) + T(654,266,'{"params":{"uri":"db://clientes/C-118"}}',5,{c:'tm'}) + T(654,279,'→ contents:[{uri, mimeType, text}]',5,{c:'tm'});
    g += T(654,302,'prompts/get',5,{c:'tmb'}) + T(654,316,'{"params":{"name":"parecer_credito",',5,{c:'tm'}) + T(664,329,'"arguments":{"cliente":"C-118"}}}',5,{c:'tm'}) + T(654,342,'→ messages:[{role:"user", content}]',5,{c:'tm'});
    g += T(654,364,'resource: a aplicação decide o que injetar',5,{c:'t1'}) + T(654,378,'prompt: o usuário escolhe o template',5,{c:'t1'});
    g += D.edge([[630,310],[642,310]],{s:5,n:5,flow:false});
    /* 7 · resiliência e sampling */
    g += pl(18,406,456,156,'TIMEOUT, CANCEL & SAMPLING',6);
    const k = 5.5, x0 = 76;
    g += T(30,440,'id 7',6,{c:'t1'}) + rc(x0,431,1.8*k,10,6,'var(--bc)',.9) + T(x0+1.8*k+6,440,'ok em 1,8 s',6,{c:'t2'});
    g += T(30,462,'id 8',6,{c:'t1'}) + rc(x0,453,TMAX*k,10,6,'#b9c3ce',.9) + T(x0+6,462,'sem resposta',6,{c:'t1'}) + ln(x0+TMAX*k,448,x0+TMAX*k,470,6);
    g += T(30,490,`T = ${TMAX} s: o client envia`,6,{c:'tmb'}) + T(30,504,'notifications/cancelled {requestId: 8}',6,{c:'tm'}) + T(30,520,'a falha fica isolada: os outros',6,{c:'t2'}) + T(30,534,'servers e o host seguem funcionando',6,{c:'t2'});
    g += T(270,440,'sampling (opcional)',6,{c:'tmb'}) + T(270,456,'server → client:',6,{c:'t1'}) + T(270,470,'sampling/createMessage',6,{c:'tm'}) + T(270,484,'maxTokens · modelPreferences',6,{c:'tm'});
    g += T(270,508,'o host mantém o controle:',6,{c:'tmb'}) + T(270,522,'pede aprovação ao usuário e',6,{c:'t2'}) + T(270,536,'escolhe o modelo e o custo',6,{c:'t2'});
    g += D.edge([[474,484],[486,484]],{s:6,n:6,flow:false});
    /* 8 · custo de contexto */
    g += pl(486,406,456,156,'SCHEMA COST IN CONTEXT',7);
    g += T(498,436,`tools carregadas × tokens (S = ${S} por tool)`,7,{c:'tmb'});
    const kb = 230 / (NT[3] * S);
    NT.forEach((n,i)=>{ const y = 446 + i * 24, v = n * S;
      g += T(498,y+9,`n = ${n}`,7,{c:'t1'}) + rc(556,y,v*kb,10,7,'var(--bc)',.3 + .2*i) + T(556+v*kb+6,y+9,`${nf(v,0)} tok · ${nf(pct(n),1)} %`,7,{c:'t1'}); });
    g += T(498,548,'o schema vai em todo turno, não só na descoberta',7,{c:'t2'});
    return g;
  },
  steps:[
    {t:'Host, client e server', d:'$\\text{Host}\\supset\\{(\\text{Client}_i\\leftrightarrow\\text{Server}_i)\\}$', cap:`No <b>MCP</b>, o <b>host</b> é a aplicação que contém o modelo; ele cria um <b>client</b> para cada <b>server</b> a que se conecta (relação 1:1, com sessão e ciclo de vida próprios). O server expõe capacidades a qualquer host compatível e <b>nunca fala direto com o LLM</b>. Aqui o host tem três clients: contratos, arquivos e CRM.`,
      sym:[['\\text{Host}','aplicação de IA que contém o modelo'],['\\text{Client}_i','conector do host com o server i'],['\\text{Server}_i','provedor de capacidades']]},
    {t:'Transporte e confiança', d:'$\\text{msg}\\in\\{\\text{req},\\text{res},\\text{notif}\\}$', cap:`As mensagens são <b>JSON-RPC 2.0</b>: <i>request</i> (com <code>id</code>, <code>method</code>, <code>params</code>), <i>response</i> (mesmo <code>id</code>, com <code>result</code> ou <code>error</code>) e <i>notification</i> (sem <code>id</code>, sem resposta). Vão por <b>stdio</b> (subprocesso local, uma mensagem JSON por linha) ou <b>Streamable HTTP</b> (POST, com SSE opcional, <code>Mcp-Session-Id</code> e autorização OAuth 2.1). A relação de confiança é por server: escopos e allowlist.`,
      sym:[['\\text{id}','correlaciona resposta e requisição'],['\\text{notif}','mensagem sem id e sem resposta']]},
    {t:'Initialize', d:'$v_s=v_c\\ \\text{se}\\ v_c\\in V_s\\ \\text{senão}\\ \\max V_s$', cap:`Antes de qualquer chamada vem o <b>handshake</b>. O client envia <code>initialize</code> com a versão do protocolo (ex.: 2025-06-18), suas capabilities e <code>clientInfo</code>; o server responde com a versão que aceita (a mesma, se a suporta; senão a mais recente que suporta), suas capabilities e <code>serverInfo</code>. O client fecha com <code>notifications/initialized</code>. Só depois a sessão está pronta.`,
      sym:[['v_c','versão proposta pelo client'],['V_s','versões que o server suporta'],['v_s','versão acordada']]},
    {t:'Capabilities e descoberta', d:'$\\text{usa}(f)\\iff f\\in\\mathrm{caps}_c\\cap\\mathrm{caps}_s$', cap:`As <b>capabilities</b> dizem quais famílias existem: <b>tools</b> (ações escolhidas pelo modelo), <b>resources</b> (dados escolhidos pela aplicação) e <b>prompts</b> (templates escolhidos pelo usuário). Com elas o client lista o que há (<code>tools/list</code>, <code>resources/list</code>, <code>prompts/list</code>); <code>listChanged</code> avisa quando o catálogo muda. Cada família tem quem controla: isso é desenho de segurança, não detalhe.`,
      sym:[['\\mathrm{caps}_s','capabilities declaradas pelo server'],['f','família: tools, resources ou prompts']]},
    {t:'tools/call', d:'$\\text{res.id}=\\text{req.id}$', cap:`A chamada de tool é uma requisição <code>tools/call</code> com <code>name</code> e <code>arguments</code>. A resposta traz o mesmo <code>id</code> e um <code>result</code> com <code>content</code> (blocos de texto, imagem…), <code>structuredContent</code> opcional e <code>isError</code>. Falha da <i>ferramenta</i> volta com <code>isError: true</code> dentro de um resultado válido, para o modelo poder se corrigir; erro de <i>protocolo</i> usa o objeto <code>error</code> do JSON-RPC.`,
      sym:[['\\text{name}','ferramenta a executar'],['\\text{arguments}','objeto validado pelo inputSchema'],['\\text{isError}','falha da ferramenta, visível ao modelo']]},
    {t:'Resources e prompts', d:'$\\text{resources/read}(u)\\to\\text{contents}$', cap:`Um <b>resource</b> é um dado identificado por URI (<code>db://clientes/C-118</code>) que a <i>aplicação</i> lê com <code>resources/read</code> e injeta no contexto; devolve <code>contents</code> com <code>uri</code>, <code>mimeType</code> e <code>text</code>. Um <b>prompt</b> é um template parametrizado que o <i>usuário</i> escolhe: <code>prompts/get</code> devolve <code>messages</code> prontas. Tools agem; resources informam; prompts guiam.`,
      sym:[['u','URI do resource'],['\\text{mimeType}','formato do conteúdo']]},
    {t:'Timeout, cancelamento e sampling', d:'$t>T\\Rightarrow\\text{notifications/cancelled}$', cap:`Cada requisição deve ter <b>timeout</b>: passados T = ${TMAX} s sem resposta, o client envia <code>notifications/cancelled</code> com o <code>requestId</code> e segue, isolando a falha desse server. O server também pode pedir uma geração ao host com <b>sampling</b> (<code>sampling/createMessage</code>), quando o client declarou essa capability; o host mantém a aprovação e a escolha do modelo.`,
      sym:[['T','timeout por requisição'],['\\text{requestId}','id da requisição cancelada']], ms:5200},
    {t:'Custo de contexto', d:'$n\\,S\\ \\text{tokens por turno}$', cap:`Cada tool exposta ocupa o contexto com nome, descrição e <code>inputSchema</code>: S ≈ ${S} tokens no exemplo. O texto vai em <b>todo turno</b>, não só na descoberta. ${NEAGER} tools somam ${nf(NEAGER*S,0)} tokens (${nf(pct(NEAGER),1)} % de ${nf(WIN,0)}); ${NT[3]} tools, ${nf(NT[3]*S,0)}. Por isso se filtra por permissão e se carrega sob demanda (tool search): ${NLAZY} tools e uma busca custam ${nf(lazyPer,0)}.`,
      sym:[['n','tools carregadas'],['S','tokens por tool (nome, descrição, schema)'],['W','janela de contexto']], ex:`${NEAGER}\\times${S}=${tt(NEAGER*S)}\\ \\text{tokens}\\ (${td(pct(NEAGER),1)}\\%\\ \\text{de}\\ W)`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{Host}\\ \\supset\\ \\{(\\mathrm{Client}_i\\leftrightarrow\\mathrm{Server}_i)\\}_{i=1}^{m},\\qquad \\#\\text{clients}=\\#\\text{servers}', lbl:'um client por server'},
    {n:1, tex:'\\text{req}=\\{\\text{jsonrpc},\\ \\text{id},\\ \\text{method},\\ \\text{params}\\},\\qquad \\text{res}=\\{\\text{jsonrpc},\\ \\text{id},\\ \\text{result}\\mid\\text{error}\\}', lbl:'mensagens JSON-RPC 2.0'},
    {n:2, tex:'v_s=\\begin{cases}v_c & v_c\\in V_s\\\\ \\max V_s & \\text{caso contrário}\\end{cases}', lbl:'negociação de versão no initialize'},
    {n:3, tex:'\\mathrm{caps}_{eff}=\\mathrm{caps}_c\\ \\cap\\ \\mathrm{caps}_s', lbl:'só se usa o que os dois declararam'},
    {n:4, tex:'\\text{res.id}=\\text{req.id},\\qquad \\text{isError}\\ \\Rightarrow\\ \\text{o modelo vê a falha}', lbl:'correlação e erro de ferramenta'},
    {n:5, tex:'\\text{controle}:\\ \\text{tools}\\to\\text{modelo},\\ \\ \\text{resources}\\to\\text{aplicação},\\ \\ \\text{prompts}\\to\\text{usuário}', lbl:'quem decide cada família'},
    {n:6, tex:'t>T\\ \\Rightarrow\\ \\text{notifications/cancelled}\\ \\{\\text{requestId}\\}', lbl:'timeout e cancelamento'},
    {n:7, tex:'\\mathrm{tokens}_{schema}(T)=T\\cdot n\\cdot S,\\qquad \\text{fração}=\\dfrac{n\\,S}{W}', lbl:'custo de schemas no contexto', hot:[3]}
  ],
  charts:[
    {name:'Schemas × nº de tools', prov:'calc', note:`<b>Cálculo exato</b> de n·S/W, a fração da janela W = ${nf(WIN,0)} tokens ocupada só pelos schemas, para S = 200, ${S} e 600 tokens por tool (estimativas do exemplo: o tamanho real depende da descrição e do schema). Com S = ${S}: ${NEAGER} tools = ${nf(pct(NEAGER),1)} %; ${NT[3]} tools = ${nf(pct(NT[3]),1)} %. O custo é fixo por turno, antes de qualquer trabalho útil.`,
      fn: api => { const Ns = Array.from({length:21},(_,i)=>i*10);
        return DL.C.lines({series:[200,S,600].map((s,i)=>({name:'S = '+s+' tok', pts:Ns.map(n=>[n, n*s/WIN*100]), col:DL.SER[i], w:2.2})),
          xmin:0, xmax:200, ymin:0, ymax:60, xt:[0,50,100,150,200], xl:'tools carregadas (n)', yl:'% da janela de 200 mil', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', marks:[{x:NEAGER, label:'n = '+NEAGER}]})(api); }},
    {name:'Tokens acumulados', prov:'calc', note:`<b>Cálculo exato</b> dos tokens de schema cobrados ao longo de T turnos, com n = ${NEAGER} tools de ${S} tokens. <b>Todas as tools</b>: T·n·S. <b>Com cache de prompt</b>: escrita a ${nf(CW,2)}× no 1º turno e leitura a ${nf(CR,1)}× nos demais (hipótese de preço do exemplo; o schema continua ocupando a janela). <b>Sob demanda</b>: ${NLAZY} tools + uma ferramenta de busca de ${SEARCH} tokens = ${nf(lazyPer,0)} por turno. Em 30 turnos: ${nf(eager(30)/1000,0)} mil, ${nf(cached(30)/1000,0)} mil e ${nf(lazy(30)/1000,0)} mil.`,
      fn: api => { const Ts = Array.from({length:30},(_,i)=>i+1);
        return DL.C.lines({series:[
          {name:'todas as tools', pts:Ts.map(T=>[T, eager(T)/1000]), col:DL.SER[4], w:2.4},
          {name:'todas, com cache de prompt', pts:Ts.map(T=>[T, cached(T)/1000]), col:DL.SER[1], w:2.2},
          {name:'sob demanda (8 tools + busca)', pts:Ts.map(T=>[T, lazy(T)/1000]), col:DL.SER[0], w:2.4}],
          xmin:1, xmax:30, ymin:0, ymax:540, xt:[1,5,10,15,20,25,30], xl:'turnos', yl:'tokens de schema (mil)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil'})(api); }}
  ],
  cards:{
    oque:'Um protocolo aberto, sobre JSON-RPC 2.0, para um host de IA descobrir e usar capacidades externas: um client por server, transporte stdio ou Streamable HTTP, handshake com negociação de versão e capabilities, e as famílias tools, resources, prompts e sampling.',
    intuicao:'É um USB-C para integrações: em vez de cada aplicação conectar cada sistema por código próprio, o server expõe as capacidades uma vez e qualquer host compatível as usa. Quem decide muda por família: o modelo chama tools, a aplicação lê resources, o usuário escolhe prompts.',
    quando:'Quando várias aplicações ou agentes precisam das mesmas fontes e ações (bancos, arquivos, SaaS), ou quando se quer trocar o host sem reescrever integrações. Para uma única função interna, uma ferramenta local direta é mais simples.',
    limite:'Cada server é superfície de confiança (identidade, escopos, allowlist); descrições de tools e resultados são entrada não confiável (injeção de prompt); o schema de todas as tools ocupa contexto em todo turno; o protocolo evolui por versões.',
    custo:'Tokens de schema por turno (n·S), latência extra por chamada (handshake único por sessão, depois ida e volta por requisição) e operação dos servers. Filtrar por permissão e carregar sob demanda reduzem o custo de contexto.'
  },
  refs:[
    {k:'soft', t:'Model Context Protocol — Specification (revisão 2025-06-18).', u:'https://modelcontextprotocol.io/specification/2025-06-18'},
    {k:'soft', t:'Model Context Protocol — Lifecycle (initialize e negociação de versão).', u:'https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle'},
    {k:'soft', t:'Model Context Protocol — Transports (stdio e Streamable HTTP).', u:'https://modelcontextprotocol.io/specification/2025-06-18/basic/transports'},
    {k:'soft', t:'Model Context Protocol — Tools.', u:'https://modelcontextprotocol.io/specification/2025-06-18/server/tools'},
    {k:'read', t:'JSON-RPC Working Group. JSON-RPC 2.0 Specification.', u:'https://www.jsonrpc.org/specification'}
  ],
  books:[['aieng','Ferramentas e integrações de agentes sobre foundation models'],['agentsapps','Integração de ferramentas e protocolos em sistemas com agentes'],['aiagents','Ações e ferramentas em agentes'],['ddia','Protocolos, codificação e compatibilidade entre versões']],
  flow:'mcp_arch'
});
})();
