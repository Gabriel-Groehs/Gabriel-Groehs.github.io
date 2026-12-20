/* Ferramentas e function calling — Schick et al. (2023, Toolformer), Patil et al. (2023, Gorilla), guia da Anthropic.
   Conteúdo: architecture_ai.html, T('tools'). Exemplo ilustrativo (sim): ferramenta search_orders; logits z = (3,4; 1,1; 0,3; 0,6);
   três chamadas de 0,42, 0,80 e 0,31 s; observação bruta de 4.200 tokens normalizada para 380. Tudo sai das constantes abaixo. */
(function(){
const NAMES = ['search_orders','issue_refund','get_weather','sem ferramenta'];
const Z = [3.4,1.1,.3,.6];
const EZ = Z.map(Math.exp), SZ = EZ.reduce((a,b)=>a+b,0), P = EZ.map(v=>v/SZ);
const TT = [.42,.80,.31], TSEQ = TT.reduce((a,b)=>a+b,0), TPAR = Math.max(...TT);
const TALL = [.42,.80,.31,.55,.64,.27];
const RAW = 4200, NORM = 380, CUT = 1-NORM/RAW;
const f2 = v => v.toFixed(2).replace('.',','), f1 = v => v.toFixed(1).replace('.',',');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'tools', name:'Function calling', full:'Ferramentas: o modelo propõe, o runtime valida e executa', year:2023,
  authors:'Timo Schick, Jane Dwivedi-Yu, Roberto Dessì et al.', venue:'NeurIPS 2023 (Toolformer)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'O modelo não executa nada: ele propõe uma chamada estruturada. O runtime valida o schema, autoriza, executa em paralelo com timeout e devolve uma observação enxuta.',
  diaTitle:'schema da ferramenta, seleção, pipeline de execução, paralelismo, observação e erro acionável',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const T = (x,y,t,n,o={}) => D.txt(x,y,t,Object.assign({s:n,n:n,hot:[n]},o));
    let s = '';
    /* ---------- A · registro da ferramenta ---------- */
    s += D.plate({x:16,y:30,w:300,h:262,label:'REGISTRO · NOME + DESCRIÇÃO + SCHEMA',s:0,n:0,hot:[0]});
    s += D.box({x:32,y:56,w:268,h:40,t:'search_orders',sub:'type: function',fs:13.5,s:0,n:0,c:'dark'});
    s += D.box({x:32,y:104,w:268,h:82,t:'',s:0,n:0,c:'ghost',badge:false});
    s += T(44,121,'description (é um prompt):',0,{c:'tmb',a:'start',size:11.5});
    ['“Busca pedidos de um cliente. Use','p/ status, entrega ou histórico.','Retorna no máximo 10 pedidos.”'].forEach((l,i)=>{ s += T(44,139+i*16,l,0,{c:'t2',a:'start'}); });
    s += D.box({x:32,y:194,w:268,h:24,t:'customer_email: string, obrigatório',fs:12,s:0,n:0,c:'soft',rx:5,badge:false});
    s += D.box({x:32,y:222,w:268,h:24,t:'status: enum {open, shipped, …}',fs:12,s:0,n:0,c:'soft',rx:5,badge:false});
    s += D.box({x:32,y:250,w:268,h:24,t:'additionalProperties: false',fs:12,s:0,n:0,c:'soft',rx:5,badge:false});
    /* ---------- B · seleção ---------- */
    s += D.plate({x:328,y:30,w:300,h:262,label:'SELEÇÃO · ARGMAX p(τ | c)',s:1,n:1,hot:[1]});
    s += D.box({x:344,y:56,w:268,h:36,t:'c: “onde está meu pedido?”',fs:12.5,s:1,n:1,c:'ghost'});
    s += T(452,113,'p(τ | c, desc)',1,{c:'tm',a:'end',size:11});
    NAMES.forEach((nm,i)=>{
      const y = 122+i*32, w = Math.max(4,130*P[i]);
      s += T(452,y+16,nm,1,{c:'t2',a:'end'});
      s += D.box({x:462,y:y,w:w,h:22,c:i===0?'dark':'soft',rx:4,s:1,n:1,badge:false,hot:[1]});
      s += T(462+w+6,y+16,f2(P[i]),1,{c:i===0?'tmb':'t2',a:'start'});
    });
    s += D.box({x:344,y:252,w:268,h:30,t:'τ* = search_orders (p = '+f2(P[0])+')',fs:12.5,s:1,n:1,badge:false});
    /* ---------- C · tool_call ---------- */
    s += D.plate({x:640,y:30,w:304,h:262,label:'TOOL_CALL · O MODELO PROPÕE',s:1,n:1,hot:[1]});
    s += D.box({x:654,y:54,w:276,h:126,t:'',s:1,n:1,c:'ghost',badge:false});
    ['{ "type": "function_call",','  "name": "search_orders",','  "call_id": "c1",','  "arguments": {','    "customer_email": "ana@x.com",','    "status": "shipped" } }'].forEach((l,i)=>{ s += T(664,73+i*17,l,1,{c:'tm',a:'start',size:11}); });
    s += E([[792,180],[792,206]],{s:1,n:1});
    s += D.box({x:654,y:208,w:276,h:46,t:'Runtime',sub:'valida · autoriza · executa',fs:13.5,s:1,n:1,c:'dark',badge:false});
    s += T(792,278,'o modelo só propõe; nada roda ainda',1,{c:'t2'});
    s += E([[612,267],[634,267],[634,231],[654,231]],{s:1,n:1,flow:false});
    /* ---------- pipeline ---------- */
    s += D.plate({x:16,y:306,w:928,h:112,label:'PIPELINE DO RUNTIME · 8 ESTÁGIOS',s:2,n:2,hot:[2]});
    const ST = [['1 args','JSON'],['2 schema','strict'],['3 permissão','orders:read'],['4 aprovação','só escrita'],['5 execução','timeout 5 s'],['6 parse','dict'],['7 normalizar','≤ 10 itens'],['8 span','trace']];
    const RS = ['ana@x.com','tipos ✓','escopo ✓','leitura: não','0,42 s ✓','JSON ok','25 → 10','id c1'];
    ST.forEach((q,i)=>{
      const x = 32+i*114;
      s += D.box({x:x,y:334,w:104,h:50,t:q[0],sub:q[1],fs:12,s:2,n:2,badge:false,c:i===3?'soft':(i===4?'dark':'')});
      if (i<7) s += E([[x+105,359],[x+113,359]],{s:2,n:2,flow:false});
      s += T(x+52,404,RS[i],2,{c:'tm',size:11});
    });
    /* ---------- D · paralelo ---------- */
    s += D.plate({x:16,y:430,w:300,h:138,label:'PARALELO · MAX × SOMA',s:3,n:3,hot:[3]});
    const K = 120;
    s += T(30,467,'seq',3,{c:'tm',a:'start',size:11});
    let a0 = 104;
    TT.forEach((t,i)=>{ s += D.box({x:a0,y:454,w:t*K-1,h:20,c:i===1?'dark':'soft',rx:3,s:3,n:3,badge:false,hot:[3]}); a0 += t*K; });
    s += T(104,492,'Σ = '+f2(TSEQ)+' s',3,{c:'tmb',a:'start'});
    s += T(30,516,'par',3,{c:'tm',a:'start',size:11});
    TT.forEach((t,i)=>{ s += D.box({x:104,y:494+i*15,w:t*K,h:12,c:i===1?'dark':'soft',rx:3,s:3,n:3,badge:false,hot:[3]}); });
    s += T(212,527,'max = '+f2(TPAR)+' s',3,{c:'tmb',a:'start'});
    s += T(166,560,'ganho '+f2(TSEQ)+' / '+f2(TPAR)+' ≈ '+f1(TSEQ/TPAR)+'×',3,{c:'t2'});
    /* ---------- E · observação ---------- */
    s += D.plate({x:328,y:430,w:300,h:138,label:'OBSERVAÇÃO · ALTO SINAL',s:4,n:4,hot:[4]});
    const U = 250/RAW;
    s += D.box({x:344,y:452,w:RAW*U,h:22,t:'bruta · 4.200 tokens',fs:12,c:'soft',rx:4,s:4,n:4,badge:false});
    s += D.box({x:344,y:482,w:NORM*U,h:22,c:'dark',rx:4,s:4,n:4,badge:false});
    s += T(344+NORM*U+8,498,'normalizada · 380 tokens',4,{c:'tmb',a:'start'});
    s += T(478,522,'UUID de 36 caracteres → PED-1042',4,{c:'t2'});
    s += T(478,540,'25 pedidos → 10 + next_page',4,{c:'t2'});
    s += T(478,558,'−'+Math.round(CUT*100)+'% de tokens na observação',4,{c:'tmb'});
    /* ---------- F · erro acionável ---------- */
    s += D.plate({x:640,y:430,w:304,h:138,label:'ERRO ACIONÁVEL · RETRY',s:5,n:5,hot:[5]});
    s += D.box({x:656,y:452,w:272,h:26,t:'status = "enviado"  ✗',fs:12.5,s:5,n:5,c:'ghost'});
    s += E([[792,478],[792,492]],{s:5,n:5});
    s += D.box({x:656,y:494,w:272,h:40,t:'erro: status deve ser um de',sub:'open, shipped, delivered, cancelled',fs:12.5,s:5,n:5,c:'gold',badge:false});
    s += T(792,556,'tentativa 2/3 · status = "shipped"  ✓',5,{c:'tmb'});
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c=>{ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); }); },
  steps:[
    {t:'Ferramenta = schema', d:'nome, descrição, schema', cap:'Cada ferramenta é descrita por nome, descrição e <b>JSON Schema</b> dos parâmetros. A descrição é um prompt: decide quando o modelo usa a ferramenta, e additionalProperties: false barra argumentos inventados.',
      ex:'\\text{tool}=(\\text{name},\\,\\text{desc},\\,\\text{schema})'},
    {t:'Selecionar e propor', d:'$\\arg\\max_\\tau p(\\tau\\mid c)$', cap:'Dado o contexto e as descrições, o modelo escolhe a ferramenta mais provável e emite um <b>tool_call</b> estruturado. Ele propõe; quem executa é o runtime.',
      ex:'p(\\text{search\\_orders})=0{,}83'},
    {t:'Pipeline do runtime', d:'validar, autorizar, rodar', cap:'O runtime valida o schema, checa a permissão, pede aprovação se a ação escreve, executa com <b>timeout</b>, faz o parse, normaliza a observação e registra o span. Ler pedidos não exige aprovação.',
      ex:'\\text{schema}\\ \\checkmark,\\ \\text{escopo}\\ \\checkmark,\\ 0{,}42\\ \\text{s}'},
    {t:'Chamadas paralelas', d:'max versus soma', cap:'Chamadas independentes saem juntas: o tempo é o da mais lenta, não a soma. Com três chamadas de 0,42, 0,80 e 0,31 s, são <b>0,80 s</b> em vez de 1,53 s.',
      ex:'T_{\\text{par}}=0{,}80\\ \\text{vs}\\ T_{\\text{seq}}=1{,}53'},
    {t:'Observação enxuta', d:'alto sinal, poucos tokens', cap:'A resposta bruta da API lotaria o contexto. O runtime pagina (10 de 25), troca UUIDs por IDs legíveis e devolve só o essencial: <b>380 tokens</b> em vez de 4.200.',
      ex:'1-\\tfrac{380}{4200}\\approx91\\%'},
    {t:'Erro acionável', d:'retry com a mensagem', cap:'Se os argumentos falham no schema, o erro volta ao modelo dizendo <b>o que corrigir</b>, não só “inválido”. Na 2ª tentativa ele troca “enviado” por shipped e a chamada passa.',
      ex:'k=2\\le K_{\\max}=3'}
  ],
  fm:[
    {n:0, tex:'\\text{tool}=(\\text{name},\\ \\text{desc},\\ \\text{schema})', lbl:'o que o modelo enxerga de cada ferramenta'},
    {n:1, tex:'\\tau^*=\\arg\\max_{\\tau\\in\\mathcal{T}}\\ p_\\theta(\\tau\\mid c_t,\\ \\mathrm{desc}(\\mathcal{T}))', lbl:'seleção condicionada ao contexto (p = 0,83)'},
    {n:2, tex:'\\text{exec}\\iff\\text{schema}(a)\\wedge\\text{perm}(\\tau,u)', lbl:'executa só se válida e autorizada (+ aprovação se escreve)'},
    {n:3, tex:'T_{\\text{par}}=\\max_i t_i\\ \\le\\ T_{\\text{seq}}=\\sum_i t_i', lbl:'latência: 0,80 s em paralelo contra 1,53 s em sequência'},
    {n:4, tex:'r=1-\\frac{\\text{tokens}(o)}{\\text{tokens}(\\text{bruta})}', lbl:'redução da observação: 380 de 4.200 tokens'},
    {n:5, tex:'a_{k+1}=\\mathrm{LLM}(c,\\ a_k,\\ e_k),\\quad k\\le K_{\\max}', lbl:'o erro e_k volta ao modelo; no máximo 3 tentativas'}
  ],
  charts:[
    {name:'Paralelo × sequencial', prov:'calc', note:'Latência acumulada de k chamadas independentes (0,42; 0,80; 0,31; 0,55; 0,64; 0,27 s): a soma cresce a cada chamada, o máximo para na mais lenta. Em k = 3 são 1,53 s contra 0,80 s.',
      fn: api => {
        const ks = TALL.map((_,i)=>i+1);
        const seq = ks.map(k=>TALL.slice(0,k).reduce((a,b)=>a+b,0)), par = ks.map(k=>Math.max(...TALL.slice(0,k)));
        return DL.C.lines({xmin:1, xmax:6, ymin:0, ymax:3.2, xl:'chamadas independentes k', yl:'latência (s)', l:46,
          xt:[1,2,3,4,5,6], yt:[0,.8,1.6,2.4,3.2], yf:v=>String(+v.toFixed(1)).replace('.',','), tf:v=>api.nf(v,0), endLabels:false,
          series:[{name:'T_seq = Σ tᵢ', pts:ks.map((k,i)=>[k,seq[i]]), col:DL.SER[1]},{name:'T_par = máx tᵢ', pts:ks.map((k,i)=>[k,par[i]]), col:DL.SER[0]}],
          points:[{x:3, y:seq[2], col:DL.SER[1], label:'1,53', dy:-10},{x:3, y:par[2], col:DL.SER[0], label:'0,80', dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Ferramentas estendem o modelo além do texto. Cada uma é nome, descrição e JSON Schema; o modelo <b>propõe</b> a chamada, e o runtime valida, autoriza, executa e devolve a observação.',
    intuicao:'O modelo é um cliente fazendo um pedido por formulário: o balcão (runtime) confere o preenchimento, checa a permissão, busca o item e entrega só o que foi pedido.',
    quando:'Sempre que o agente precisa de dados frescos ou de ações: buscar, calcular, ler e escrever em sistemas. Poucas ferramentas, com fronteiras claras e nomes inequívocos.',
    limite:'Descrição ruim gera seleção errada; muitas ferramentas sobrepostas confundem; respostas enormes lotam o contexto; ferramenta de escrita sem aprovação é risco.',
    custo:'As definições entram no prompt a cada chamada (tokens fixos) e cada ida ao runtime soma latência; paralelizar chamadas independentes e enxugar observações reduz os dois.'
  },
  refs:[
    {k:'paper', t:'Schick, T.; Dwivedi-Yu, J.; Dessì, R.; Raileanu, R.; Lomeli, M.; Zettlemoyer, L.; Cancedda, N.; Scialom, T. (2023). Toolformer: language models can teach themselves to use tools. NeurIPS 2023. arXiv:2302.04761.', u:'https://arxiv.org/abs/2302.04761'},
    {k:'paper', t:'Patil, S. G.; Zhang, T.; Wang, X.; Gonzalez, J. E. (2023). Gorilla: large language model connected with massive APIs. arXiv:2305.15334.', u:'https://arxiv.org/abs/2305.15334'},
    {k:'read', t:'Anthropic (2025). Writing effective tools for agents.', u:'https://www.anthropic.com/engineering/writing-tools-for-agents'}
  ],
  books:[]
});
})();
