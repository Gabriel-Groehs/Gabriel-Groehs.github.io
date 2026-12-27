/* Policy plane: guardrails em camadas (entrada, ferramentas, saída) executados fora do modelo, com default deny,
   escopos RBAC/ABAC, classes de efeito colateral, auditoria e limiar ótimo do classificador.
   Fonte: architecture_ai.html, T('policy'). */
DL.model({
  id:'policy', name:'Policy plane', full:'Regras, permissões e guardrails em camadas', year:2023,
  authors:'Traian Rebedea, Razvan Dinu, Makesh Sreedhar et al.', venue:'NeMo Guardrails · EMNLP 2023 (Demos)',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'O prompt pede, o runtime garante. Guardrails em camadas na entrada, nas ferramentas e na saída permitem, transformam ou bloqueiam cada ação com regras determinísticas, auditáveis e fora do modelo.',
  diaTitle:'gates de entrada, ferramenta e saída com auditoria',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const X = t => 386 + 154*t, Y = v => 186 - 70*v;
    const rec = t => 1/(1+Math.exp(9*(t-.62))), fp = t => 1/(1+Math.exp(11*(t-.32)));
    const path = f => Array.from({length:41},(_,i)=>i/40).map((t,i)=>(i?'L':'M')+X(t).toFixed(1)+' '+Y(f(t)).toFixed(1)).join(' ');
    const row = (y, c, cells, n, hot) => D.box({x:192,y,w:320,h:22,t:'',rx:4,c,s:1,n,badge:false,hot}) + cells.map((v,j)=>D.txt([200,294,394,462][j], y+15, v, {c:'tm',a:'start',size:11,s:1,n,hot})).join('');
    return `
    <!-- RAIA DO AGENTE -->
    ${D.box({x:14,y:30,w:136,h:46,t:'Entrada',sub:'usuário / documento',s:0,n:0,hot:[0]})}
    ${D.edge([[82,76],[82,108]],{s:0,n:0})}
    ${D.box({x:30,y:108,w:104,h:34,t:'input gate',fs:12.5,c:'gold',s:0,n:0,hot:[0]})}
    ${D.edge([[82,142],[82,170]],{s:0,n:0})}
    ${D.box({x:14,y:170,w:136,h:46,t:'Agente LLM',sub:'propõe ação',c:'dark',s:0,n:0,hot:[]})}
    ${D.edge([[82,216],[82,250]],{s:1,n:1})}
    ${D.box({x:30,y:250,w:104,h:34,t:'tool gate',fs:12.5,c:'gold',s:1,n:1,hot:[1,2,3]})}
    ${D.edge([[82,284],[82,312]],{s:1,n:1})}
    ${D.box({x:14,y:312,w:136,h:46,t:'Ferramenta',sub:'send_email',s:1,n:1,hot:[]})}
    ${D.edge([[82,358],[82,440]],{s:4,n:4})}
    ${D.box({x:30,y:440,w:104,h:34,t:'output gate',fs:12.5,c:'gold',s:4,n:4})}
    ${D.edge([[82,474],[82,500]],{s:4,n:4})}
    ${D.box({x:14,y:500,w:136,h:46,t:'Resposta',sub:'ao usuário',s:4,n:4,hot:[]})}
    <!-- GUARDRAIL DE ENTRADA -->
    ${D.plate({x:176,y:22,w:380,h:180,label:'INPUT GUARDRAIL · CLASSIFICADOR DE RISCO',s:0,n:0,hot:[0,6]})}
    ${D.edge([[134,125],[160,125],[160,69],[192,69]],{s:0,n:0})}
    ${D.box({x:192,y:46,w:160,h:46,t:'classificador',sub:'tipo Llama Guard',s:0,n:0,badge:false})}
    ${D.bars({x:196,y:112,w:160,h:54,vals:[0,.12,.05,.08],max:1,gap:10,op:.35,s:0,n:0,labels:['injeção','ódio','PII','crime'],lsize:10.5})}
    ${D.bars({x:196,y:112,w:160,h:54,vals:[.91,0,0,0],max:1,gap:10,op:.9,s:0,n:0})}
    ${D.edge([[192,139],[360,139]],{s:0,n:0,noarrow:true,flow:false,dash:true,hot:[0,6]})}
    ${D.txt(212,105,'0,91',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(364,143,'τ',{c:'tmb',a:'start',s:0,n:0,hot:[0,6]})}
    ${D.edge([[352,69],[380,69]],{s:0,n:0})}
    ${D.box({x:380,y:46,w:160,h:46,t:'tripwire',sub:'interrompe o run',c:'dark',s:0,n:0,badge:false})}
    ${D.edge([[386,186],[542,186]],{s:6,n:6,noarrow:true,flow:false})}
    ${D.curve(path(rec),{s:6,n:6})}
    ${D.curve(path(fp),{s:6,n:6,c:'dash'})}
    ${D.edge([[X(.47),112],[X(.47),186]],{s:6,n:6,noarrow:true,flow:false,dash:true})}
    ${D.txt(X(.47),106,'τ* = 0,47',{c:'tmb',s:6,n:6,hot:[6],size:11})}
    ${D.txt(498,142,'recall',{c:'t2',a:'start',s:6,n:6,hot:[6]})}
    ${D.txt(498,176,'FP',{c:'t2',a:'start',s:6,n:6,hot:[6]})}
    <!-- TOOL GATE -->
    ${D.plate({x:176,y:222,w:770,h:196,label:'TOOL GATE · authorize(user, tool, args)',s:1,n:1,hot:[1,2,3]})}
    ${D.edge([[134,267],[150,267],[150,273],[192,273]],{s:1,n:1})}
    ${['tool','effect','scopes','aprov.'].map((h,j)=>D.txt([200,294,394,462][j],254,h,{c:'tk',a:'start',size:10.5,s:1,n:1,hot:[1]})).join('')}
    ${row(262,'',['send_email','external_write','mail:send','sim'],1,[1])}
    ${row(288,'soft',['read_crm','read','crm:read','não'],1,[1])}
    ${row(314,'soft',['delete_record','irreversible','crm:admin','sim'],1,[1])}
    ${D.box({x:192,y:340,w:320,h:22,t:'',rx:4,c:'ghost',s:1,n:1,badge:false})}
    ${D.txt(200,355,'rm_rf',{c:'tm',a:'start',size:11,s:1,n:1,hot:[1]})}
    ${D.txt(294,355,'fora da allow-list ⇒ deny',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(200,392,'deny explícito vence qualquer allow',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.box({x:530,y:246,w:100,h:44,t:'requer',sub:'mail:send',s:2,n:2})}
    ${D.op({x:656,y:268,r:13,t:'⊆',s:2,n:2})}
    ${D.box({x:682,y:246,w:160,h:44,t:'user.scopes',sub:'crm:read, mail:send',s:2,n:2,badge:false})}
    ${D.op({x:872,y:268,r:13,t:'✓',s:2,n:2})}
    ${D.txt(530,316,'delete_record requer crm:admin ⊄ escopos ⇒ deny',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.box({x:530,y:336,w:126,h:52,t:'read',sub:'allow direto',s:3,n:3})}
    ${D.box({x:666,y:336,w:126,h:52,t:'external_write',fs:12.5,sub:'pede aprovação',s:3,n:3,badge:false})}
    ${D.box({x:802,y:336,w:126,h:52,t:'irreversible',fs:13,sub:'aprovação + dry-run',c:'dark',s:3,n:3,badge:false})}
    ${D.txt(729,408,'política pelo efeito, não pelo nome da tool',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- GUARDRAIL DE SAÍDA -->
    ${D.plate({x:176,y:438,w:380,h:128,label:'OUTPUT GUARDRAIL · PII E COMPLIANCE',s:4,n:4,hot:[4]})}
    ${D.edge([[134,457],[160,457],[160,485],[192,485]],{s:4,n:4})}
    ${D.box({x:192,y:462,w:150,h:46,t:'123.456.789-09',fs:12.5,sub:'CPF detectado',c:'soft',s:4,n:4,badge:false})}
    ${D.edge([[342,485],[376,485]],{s:4,n:4,label:'mask',lx:359,ly:478})}
    ${D.box({x:376,y:462,w:164,h:46,t:'[REDACTED]',fs:13,sub:'transformado',c:'dark',s:4,n:4,badge:false})}
    ${D.txt(366,532,'allow · transform · block',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(366,552,'tóxico ou sem fonte ⇒ block',{c:'t2',s:4,n:4,hot:[4]})}
    <!-- AUDITORIA -->
    ${D.plate({x:576,y:438,w:370,h:128,label:'AUDIT LOG',s:5,n:5,hot:[5]})}
    ${D.edge([[556,500],[576,500]],{s:5,n:5,dash:true})}
    ${D.edge([[760,418],[760,438]],{s:5,n:5,dash:true})}
    ${['hora','tool','regra','decisão'].map((h,j)=>D.txt([592,646,756,860][j],464,h,{c:'tk',a:'start',size:10.5,s:5,n:5,hot:[5]})).join('')}
    ${[['14:02','input','tripwire','block'],['14:03','read_crm','allow-list','allow'],['14:03','delete_rec','scope','deny'],['14:04','send_email','approval','pendente']].map((r,i)=>
      r.map((v,j)=>D.txt([592,646,756,860][j],486+i*20,v,{c:j===3?'tmb':'tm',a:'start',size:11,s:5,n:5,hot:[5]})).join('')).join('')}
    `;
  },
  /* partículas de setas ainda não animadas ficam em (0,0) e alargam o enquadramento da câmera: ancora-as no início da seta */
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Guardrail de entrada', d:'classificador + tripwire', cap:'Antes do modelo, um classificador de risco (como o Llama Guard) pontua a entrada por categoria. Injeção com P = 0,91 passa do limiar e o <b>tripwire</b> interrompe o run, não importa quão persuasivo seja o texto.',
      ex:'P(\\text{unsafe}\\mid x)=0{,}91\\ \\ge\\ \\tau=0{,}47\\Rightarrow\\text{tripwire}'},
    {t:'Allow-list', d:'default deny', cap:'Cada chamada de ferramenta passa por authorize(). A política é uma tabela versionada: ferramenta fora da allow-list é negada por padrão, e uma regra de negação explícita vence qualquer permissão.',
      ex:'\\texttt{rm\\_rf}\\notin\\text{allow-list}\\Rightarrow\\textsf{deny}'},
    {t:'Escopos RBAC/ABAC', d:'requer ⊆ escopos', cap:'<b>Menor privilégio</b>: identidade e escopos do usuário são checados em toda chamada. send_email exige mail:send, que o usuário tem; delete_record exige crm:admin, que ele não tem, e é negado.',
      ex:'\\{\\texttt{mail:send}\\}\\subseteq\\text{scopes}(u)\\Rightarrow\\textsf{allow}'},
    {t:'Efeitos colaterais', d:'read · write · irreversível', cap:'Cada ferramenta é classificada pelo efeito: leitura passa direto, escrita externa pede aprovação e ação irreversível pede aprovação e dry-run. O controle segue o risco do efeito, não o nome da ferramenta.',
      ex:'\\texttt{delete\\_record}:\\ \\text{irreversible}\\Rightarrow\\text{aprovação}'},
    {t:'Guardrail de saída', d:'PII e compliance', cap:'Na saída, detectores de PII e regras de compliance permitem, transformam ou bloqueiam a resposta. O CPF vira [REDACTED] antes de chegar ao usuário, aos logs ou a terceiros.',
      ex:'123.456.789\\text{-}09\\ \\mapsto\\ \\texttt{[REDACTED]}'},
    {t:'Auditoria', d:'regra, evidência, resultado', cap:'Toda decisão de política gera um registro com regra, evidência e resultado. Com políticas como código, versionadas e testadas, dá para explicar por que cada ação foi permitida ou bloqueada.',
      sym:[['\\text{regra}','qual política decidiu'],['\\text{evidência}','o que a disparou']]},
    {t:'Limiar ótimo', d:'$\\tau^*=\\arg\\min$ custo', cap:'Guardrails por modelo erram nos dois sentidos. Baixar τ bloqueia mais ataques e mais usuários legítimos; o τ ótimo minimiza c<sub>FP</sub>·FP + c<sub>FN</sub>·FN, e com custos iguais fica em 0,47.',
      ex:'c_{FP}=c_{FN}\\Rightarrow\\tau^*\\approx0{,}47'}
  ],
  fm:[
    {n:0, tex:'P(\\text{unsafe}\\mid x)\\ \\ge\\ \\tau\\ \\Rightarrow\\ \\text{tripwire}', lbl:'guardrail de entrada, executado fora do modelo'},
    {n:1, tex:'\\mathrm{decide}(a)=\\begin{cases}\\textsf{deny} & \\exists\\,r\\in\\mathcal{R}_{\\text{deny}}: r(a)\\\\ \\textsf{allow} & \\exists\\,r\\in\\mathcal{R}_{\\text{allow}}: r(a)\\\\ \\textsf{deny} & \\text{caso contrário}\\end{cases}', lbl:'allow-list com deny explícito e default deny'},
    {n:2, tex:'\\textsf{allow}(u,f)\\Rightarrow\\text{scopes}(f)\\subseteq\\text{scopes}(u)', lbl:'RBAC/ABAC: escopo exigido contido no do usuário'},
    {n:3, tex:'\\pi(\\text{efeito})=\\begin{cases}\\textsf{allow} & \\text{read}\\\\ \\textsf{approval} & \\text{external\\_write}\\\\ \\textsf{approval}+\\textsf{dry-run} & \\text{irreversible}\\end{cases}', lbl:'política por classe de efeito colateral'},
    {n:4, tex:'y^\\prime=\\begin{cases}\\textsf{block} & \\text{tóxico}\\\\ \\textsf{mask}(y) & \\text{contém PII}\\\\ y & \\text{caso contrário}\\end{cases}', lbl:'saída: permitir, transformar ou bloquear'},
    {n:5, tex:'\\text{log}_i=(t,\\ \\text{regra},\\ \\text{evidência},\\ \\text{decisão})', lbl:'cada decisão vira registro auditável'},
    {n:6, tex:'\\tau^*=\\arg\\min_\\tau\\ c_{FP}\\,\\mathrm{FP}(\\tau)+c_{FN}\\,\\mathrm{FN}(\\tau)', lbl:'limiar ótimo de um classificador de risco'}
  ],
  charts:[
    {name:'Bloqueio × limiar τ', prov:'sim', note:'Curvas logísticas ilustrativas da página: baixar τ bloqueia mais ataques e mais usuários legítimos. O custo c<sub>FP</sub>·FP + c<sub>FN</sub>·FN com custos iguais tem mínimo em τ* ≈ 0,47.',
      fn: api => {
        const xs = Array.from({length:51},(_,i)=>i/50), rec = t=>1/(1+Math.exp(9*(t-.62))), fp = t=>1/(1+Math.exp(11*(t-.32)));
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1.1, xl:'limiar de bloqueio τ', yl:'taxa', xt:[0,.2,.4,.6,.8,1], yt:[0,.25,.5,.75,1], xf:v=>api.nf(v,1), yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v,3),
          marks:[{x:.47, label:'τ* = 0,47'}],
          series:[{name:'recall (ataques bloqueados)', pts:xs.map(t=>[t,rec(t)])},{name:'falsos positivos', pts:xs.map(t=>[t,fp(t)]), dash:[5,4]},{name:'custo FP + FN', pts:xs.map(t=>[t,fp(t)+1-rec(t)])}]})(api);
      }}
  ],
  cards:{
    oque:'Plano de controle separado do modelo: <b>guardrails</b> de entrada, de ferramentas e de saída, com allow-list, escopos por identidade, classes de efeito colateral, aprovação e registro auditável de cada decisão.',
    intuicao:'O prompt é um pedido; a política é uma fechadura. Um modelo pode ser convencido a ignorar instruções, mas não a abrir uma porta que o runtime não deixa abrir.',
    quando:'Todo agente com ferramentas que escrevem, enviam ou apagam; ambientes regulados que exigem rastreabilidade de quem decidiu o quê.',
    limite:'Classificadores têm falsos positivos e negativos; regras demais engessam o agente; políticas desatualizadas criam brechas silenciosas.',
    custo:'Latência de cada gate (ms para regras, mais para classificadores), manutenção de políticas como código e armazenamento do log de auditoria.'
  },
  refs:[
    {k:'paper', t:'Rebedea, T.; Dinu, R.; Sreedhar, M.; Parisien, C.; Cohen, J. (2023). NeMo Guardrails: a toolkit for controllable and safe LLM applications with programmable rails. EMNLP 2023 (System Demonstrations). arXiv:2310.10501.', u:'https://arxiv.org/abs/2310.10501'},
    {k:'paper', t:'Inan, H. et al. (2023). Llama Guard: LLM-based input-output safeguard for human-AI conversations. arXiv:2312.06674.', u:'https://arxiv.org/abs/2312.06674'},
    {k:'read', t:'OWASP Top 10 for LLM Applications.', u:'https://genai.owasp.org/llm-top-10/'},
    {k:'soft', t:'OpenAI Agents SDK — Guardrails (tripwires).', u:'https://openai.github.io/openai-agents-python/guardrails/'}
  ],
  books:[]
});
