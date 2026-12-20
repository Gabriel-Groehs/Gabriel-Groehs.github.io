/* Model Context Protocol (MCP) — especificação oficial (modelcontextprotocol.io) e JSON-RPC 2.0.
   Conteúdo: architecture_ai.html, T('mcp'). Exemplo: M = 4 hosts e N = 6 sistemas (24 adaptadores sem padrão, 10 conexões com MCP);
   servidor "crm" (stdio) com a ferramenta find_customer e o recurso crm://customers/{id}. Contagens saem das constantes abaixo. */
(function(){
const M = 4, N = 6, MN = M*N, MPN = M+N;
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'mcp', name:'MCP', full:'Model Context Protocol: hosts, clients, servers e JSON-RPC', year:2024,
  authors:'Anthropic e comunidade MCP', venue:'Especificação aberta (modelcontextprotocol.io)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'O MCP padroniza como hosts de LLM se ligam a ferramentas e dados: implementa-se um server uma vez e ele serve qualquer host. Troca M × N integrações por M + N.',
  diaTitle:'M × N contra M + N, host, clients e servers, handshake JSON-RPC, primitivas e segurança',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const T = (x,y,t,n,o={}) => D.txt(x,y,t,Object.assign({s:n,n:n,hot:[n]},o));
    let s = '';
    /* ---------- A · M × N → M + N ---------- */
    s += D.plate({x:16,y:30,w:440,h:254,label:'ADAPTADORES · M × N CONTRA M + N',s:0,n:0,hot:[0]});
    const hy = i => 97+i*42, sy = j => 84+j*28;
    for (let i=0;i<M;i++) for (let j=0;j<N;j++) s += D.curve(`M68 ${hy(i)} L188 ${sy(j)}`,{s:0,n:0,c:'thin',op:.55});
    for (let i=0;i<M;i++) s += D.box({x:36,y:hy(i)-11,w:32,h:22,t:'H'+(i+1),fs:11.5,s:0,n:0,badge:false,rx:4,c:'dark',hot:[0]});
    for (let j=0;j<N;j++) s += D.box({x:188,y:sy(j)-10,w:32,h:20,t:'S'+(j+1),fs:11.5,s:0,n:0,badge:false,rx:4,c:'soft',hot:[0]});
    for (let i=0;i<M;i++){ s += D.curve(`M294 ${hy(i)} L340 ${hy(i)}`,{s:0,n:0,c:'thin',op:.7}); s += D.box({x:262,y:hy(i)-11,w:32,h:22,t:'H'+(i+1),fs:11.5,s:0,n:0,badge:false,rx:4,c:'dark',hot:[0]}); }
    s += D.box({x:340,y:66,w:22,h:176,t:'',s:0,n:0,c:'dark',badge:false,rx:5});
    s += T(351,60,'MCP',0,{c:'tmb'});
    for (let j=0;j<N;j++){ s += D.curve(`M362 ${sy(j)} L420 ${sy(j)}`,{s:0,n:0,c:'thin',op:.7}); s += D.box({x:420,y:sy(j)-10,w:32,h:20,t:'S'+(j+1),fs:11.5,s:0,n:0,badge:false,rx:4,c:'soft',hot:[0]}); }
    s += T(128,262,'sem padrão: '+M+' × '+N+' = '+MN,0,{c:'tmb'});
    s += T(357,262,'com MCP: '+M+' + '+N+' = '+MPN,0,{c:'tmb'});
    /* ---------- B · arquitetura + segurança ---------- */
    s += D.plate({x:468,y:30,w:476,h:254,label:'ARQUITETURA · HOST, CLIENTS, SERVERS',s:1,n:1,hot:[1]});
    s += D.box({x:484,y:54,w:150,h:160,t:'',s:1,n:1,c:'ghost',badge:false});
    s += D.box({x:496,y:66,w:126,h:36,t:'Host',sub:'IDE · chat · agente',fs:13,s:1,n:1,c:'dark'});
    s += D.box({x:496,y:116,w:126,h:36,t:'client 1',fs:12.5,s:1,n:1,badge:false});
    s += D.box({x:496,y:162,w:126,h:36,t:'client 2',fs:12.5,s:1,n:1,badge:false});
    s += E([[622,134],[716,134]],{s:1,n:1});
    s += E([[622,180],[716,180]],{s:1,n:1});
    s += T(669,126,'stdio',1,{c:'t2'});
    s += T(669,172,'HTTP',1,{c:'t2'});
    s += D.box({x:716,y:116,w:140,h:36,t:'server crm',sub:'stdio · processo local',fs:12.5,s:1,n:1,badge:false});
    s += D.box({x:716,y:162,w:140,h:36,t:'server docs',sub:'HTTP + OAuth 2.1',fs:12.5,s:1,n:1,badge:false});
    s += E([[856,134],[884,134]],{s:1,n:1,flow:false});
    s += E([[856,180],[884,180]],{s:1,n:1,flow:false});
    s += D.box({x:884,y:118,w:44,h:32,t:'CRM',fs:12,s:1,n:1,badge:false,c:'soft'});
    s += D.box({x:884,y:164,w:44,h:32,t:'wiki',fs:12,s:1,n:1,badge:false,c:'soft'});
    s += T(786,88,'JSON-RPC 2.0 · 1 client : 1 server',1,{c:'t2'});
    s += D.box({x:484,y:228,w:444,h:46,t:'',s:5,n:5,c:'gold',badge:false});
    s += T(706,247,'allow-list de servers · escopos mínimos',5,{c:'tmb'});
    s += T(706,265,'descrição e resultado de tool = entrada não confiável',5,{c:'t2'});
    /* ---------- C · handshake e chamada ---------- */
    s += D.plate({x:16,y:298,w:470,h:270,label:'HANDSHAKE E CHAMADA · JSON-RPC',s:2,n:2,hot:[2,4]});
    const CX = [84,250,410];
    s += D.box({x:34,y:318,w:100,h:34,t:'Host/Client',fs:12,s:2,n:2,badge:false,hot:[2,4],c:'dark'});
    s += D.box({x:200,y:318,w:100,h:34,t:'MCP Server',fs:12,s:2,n:2,badge:false,hot:[2,4]});
    s += D.box({x:360,y:318,w:100,h:34,t:'Externo',sub:'CRM',fs:12,s:2,n:2,badge:false,hot:[2,4],c:'soft'});
    CX.forEach(x=>{ s += D.curve(`M${x} 354 L${x} 556`,{s:2,n:2,c:'dash'}); });
    const MS = [[0,1,'initialize',2,0],[1,0,'result {caps}',2,1],[0,1,'initialized',2,0],[0,1,'tools/list',4,0],[1,0,'[{name, inputSchema}]',4,1],[0,1,'tools/call {name, args}',4,0],[1,2,'consulta / ação',4,0],[2,1,'dados',4,1],[1,0,'{content, isError}',4,1]];
    MS.forEach((m,i)=>{
      const y = 376+i*21, x1 = CX[m[0]], x2 = CX[m[1]], d = x2>x1?1:-1;
      s += E([[x1+d*5,y],[x2-d*5,y]],{s:m[3],n:m[3],dash:!!m[4],flow:false});
      s += T((x1+x2)/2,y-5,m[2],m[3],{c:'t2'});
    });
    /* ---------- D · negociação ---------- */
    s += D.plate({x:498,y:298,w:446,h:120,label:'NEGOCIAÇÃO · CAPABILITIES',s:2,n:2,hot:[2]});
    s += T(721,336,'protocolVersion: "2025-06-18"',2,{c:'tmb'});
    s += T(514,365,'client',2,{c:'tm',a:'start',size:11});
    s += T(514,397,'server',2,{c:'tm',a:'start',size:11});
    ['sampling','roots','elicitation'].forEach((t,i)=>{ s += D.box({x:566+i*98,y:348,w:88,h:24,t,fs:12,s:2,n:2,badge:false,rx:5,c:'soft'}); });
    ['tools','resources','prompts'].forEach((t,i)=>{ s += D.box({x:566+i*98,y:380,w:88,h:24,t,fs:12,s:2,n:2,badge:false,rx:5}); });
    /* ---------- E · primitivas ---------- */
    s += D.plate({x:498,y:430,w:446,h:138,label:'PRIMITIVAS · QUEM CONTROLA',s:3,n:3,hot:[3]});
    [['tools','modelo decide',['ações','tools/call','find_customer(email)']],['resources','app decide',['dados para contexto','resources/read','crm://customers/42']],['prompts','usuário decide',['templates','prompts/get','/resumir-cliente']]].forEach((c,i)=>{
      const x = 514+i*142;
      s += D.box({x:x,y:452,w:130,h:44,t:c[0],sub:c[1],fs:13,s:3,n:3,badge:false,c:i===0?'dark':''});
      c[2].forEach((l,k)=>{ s += T(x+65,516+k*18,l,3,{c:k===0?'tmb':'t2'}); });
    });
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c=>{ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); }); },
  steps:[
    {t:'M × N vira M + N', d:'adaptadores por padrão', cap:'Sem padrão, cada host precisa de um adaptador para cada sistema. Com o <b>MCP</b>, cada host fala o protocolo e cada sistema vira um server: 4 hosts e 6 sistemas passam de 24 integrações para 10.',
      ex:'4\\times6=24\\ \\to\\ 4+6=10'},
    {t:'Host, client, server', d:'JSON-RPC 2.0', cap:'O <b>host</b> (IDE, chat, agente) mantém um <b>client</b> por server, em conexões 1:1. As mensagens são JSON-RPC 2.0 sobre stdio (processo local) ou Streamable HTTP (remoto, com OAuth 2.1).',
      sym:[['\\text{client}','conexão 1:1 mantida pelo host'],['\\text{server}','expõe capacidades']]},
    {t:'Initialize', d:'versão e capabilities', cap:'A sessão abre com <b>initialize</b>: client e server negociam a versão do protocolo e declaram capacidades. Só vale o que os dois anunciaram; depois o client envia initialized.',
      ex:'\\text{usável}=C_{\\text{client}}\\cap C_{\\text{server}}'},
    {t:'Três primitivas', d:'tools, resources, prompts', cap:'O server oferece três primitivas com controle distinto: <b>tools</b> (ações) quem decide é o modelo, <b>resources</b> (dados) a aplicação, <b>prompts</b> (templates) o usuário.',
      sym:[['\\text{tools}','controladas pelo modelo'],['\\text{resources}','controlados pela aplicação']]},
    {t:'Descobrir e chamar', d:'tools/list, tools/call', cap:'O client lista as ferramentas e chama uma com <b>tools/call</b>. O server consulta o sistema externo e devolve content, com isError sinalizando falha.',
      ex:'\\text{tools/call}\\ \\{\\text{name},\\ \\text{arguments}\\}'},
    {t:'Segurança', d:'allow-list e escopos', cap:'Servers executam código e acessam dados: mantenha uma <b>allow-list</b> de servers confiáveis e escopos mínimos. Descrições e resultados de ferramentas são entrada não confiável (tool poisoning).',
      sym:[['\\text{allow-list}','só servers aprovados'],['\\text{escopo}','permissão mínima']]}
  ],
  fm:[
    {n:0, tex:'M\\times N\\ \\longrightarrow\\ M+N', lbl:'integrações: 24 sem padrão, 10 com MCP (M = 4, N = 6)'},
    {n:1, tex:'\\text{req}=(\\text{id},\\ \\text{method},\\ \\text{params})', lbl:'JSON-RPC 2.0: requisição tem id; notificação não tem'},
    {n:2, tex:'C_{\\text{usável}}=C_{\\text{client}}\\cap C_{\\text{server}}', lbl:'só o que os dois lados anunciaram no initialize'},
    {n:3, tex:'P=\\{\\text{tools},\\ \\text{resources},\\ \\text{prompts}\\}', lbl:'primitivas: modelo, aplicação e usuário controlam'},
    {n:4, tex:'o=\\text{call}(\\text{name},\\ a),\\quad a\\models\\text{inputSchema}', lbl:'tools/call: argumentos validados contra o inputSchema'},
    {n:5, tex:'\\text{conectar}(s)\\iff s\\in\\mathcal{A}_{\\text{allow}}', lbl:'só servers da allow-list, com escopos mínimos'}
  ],
  charts:[
    {name:'Integrações × sistemas', prov:'calc', note:'Para M = 4 hosts, sem padrão são M × N adaptadores; com MCP, M + N conexões. Em N = 6 são 24 contra 10, e a diferença cresce a cada sistema novo.',
      fn: api => {
        const ns = Array.from({length:10},(_,i)=>i+1);
        return DL.C.lines({xmin:1, xmax:10, ymin:0, ymax:40, xl:'sistemas N (M = 4 hosts)', yl:'integrações', l:44,
          xt:[1,2,4,6,8,10], yt:[0,10,20,30,40], yf:v=>String(v), tf:v=>api.nf(v,0), endLabels:false,
          series:[{name:'M × N', pts:ns.map(n=>[n,M*n]), col:DL.SER[1]},{name:'M + N', pts:ns.map(n=>[n,M+n]), col:DL.SER[0]}],
          points:[{x:N, y:MN, col:DL.SER[1], label:String(MN), dy:-10},{x:N, y:MPN, col:DL.SER[0], label:String(MPN), dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Protocolo aberto para ligar aplicações de LLM (hosts) a fontes de contexto e ferramentas (servers). Mensagens JSON-RPC 2.0; três primitivas: tools, resources e prompts.',
    intuicao:'É o USB-C das integrações: o servidor é escrito uma vez e funciona em qualquer host compatível, em vez de um adaptador para cada par.',
    quando:'Quando vários hosts precisam das mesmas fontes (IDE, chat, agentes) ou quando se quer trocar de modelo ou host sem reescrever as integrações.',
    limite:'Servers de terceiros executam código e podem trazer injeção nas descrições; a qualidade de cada server varia; mais ferramentas expostas pioram a seleção.',
    custo:'Um processo ou serviço por server, latência de handshake e de cada chamada e tokens fixos das definições expostas ao modelo.'
  },
  refs:[
    {k:'paper', t:'Model Context Protocol (2025). Specification. modelcontextprotocol.io.', u:'https://modelcontextprotocol.io/specification'},
    {k:'read', t:'JSON-RPC Working Group (2013). JSON-RPC 2.0 Specification.', u:'https://www.jsonrpc.org/specification'},
    {k:'soft', t:'MCP Python SDK.', u:'https://github.com/modelcontextprotocol/python-sdk'}
  ],
  books:[]
});
})();
