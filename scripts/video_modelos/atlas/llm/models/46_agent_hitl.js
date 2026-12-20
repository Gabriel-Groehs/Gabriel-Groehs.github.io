/* Human-in-the-loop: gate por risco, interrupt() com checkpoint persistível, revisão humana e retomada com Command(resume).
   Fonte: architecture_ai.html, T('hitl'). Mecanismo: LangGraph (interrupt/Command) e OpenAI Agents SDK. */
DL.model({
  id:'hitl', name:'Human-in-the-loop', full:'Aprovações com interrupção e retomada', year:2024,
  authors:'LangChain (LangGraph) · Anthropic', venue:'LangGraph: interrupt e Command',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Pagamentos, e-mails externos e deleções não devem sair de um agente sozinho. O runtime mede o risco, pausa o run num checkpoint, pede aprovação humana e retoma exatamente de onde parou.',
  diaTitle:'gate de risco, checkpoint e retomada',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const cx = i => 409.2 + i*44.4;
    return `
    <!-- AÇÃO PROPOSTA -->
    ${D.box({x:14,y:36,w:120,h:52,t:'Agente LLM',sub:'nó agent',c:'dark',s:0,n:0})}
    ${D.edge([[134,62],[166,62]],{s:0,n:0})}
    ${D.box({x:166,y:22,w:176,h:160,t:'',c:'soft',s:0,n:0,badge:false})}
    ${D.txt(178,44,'proposed_action',{c:'tmb',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(178,68,'tool: send_email',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(178,88,'to: cliente@ext.com',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(178,108,'anexo: contrato.pdf',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(178,128,'why: confirmar prazo',{c:'tm',a:'start',s:0,n:0,hot:[0]})}
    ${D.txt(178,160,'efeito: externo',{c:'t2',a:'start',s:0,n:0,hot:[0]})}
    <!-- RISCO -->
    ${D.edge([[342,102],[372,102]],{s:1,n:1})}
    ${D.plate({x:372,y:22,w:252,h:176,label:'RISCO POR AÇÃO · risk(a)',s:1,n:1,hot:[1]})}
    ${D.bars({x:392,y:52,w:212,h:96,vals:[.10,.30,0,0,0],max:1,gap:10,op:.35,s:1,n:1,labels:['read','draft','email','pay','delete'],lsize:10.5})}
    ${D.bars({x:392,y:52,w:212,h:96,vals:[0,0,.82,.90,.95],max:1,gap:10,op:.9,s:1,n:1})}
    ${D.edge([[388,81],[608,81]],{s:1,n:1,noarrow:true,flow:false,dash:true})}
    ${D.txt(392,75,'limiar 0,7',{c:'t2',a:'start',s:1,n:1,hot:[1]})}
    ${D.txt(cx(2),64,'0,82',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${D.txt(498,186,'risk(send_email) = 0,82 ≥ 0,7',{c:'tmb',s:1,n:1,hot:[1]})}
    <!-- PERDA ESPERADA -->
    ${D.edge([[624,102],[654,102]],{s:2,n:2})}
    ${D.plate({x:654,y:22,w:292,h:176,label:'PERDA ESPERADA × CUSTO HUMANO',s:2,n:2,hot:[2]})}
    ${D.txt(670,52,'P(erro | a) = 0,05',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(670,72,'impacto(a) = R$ 20.000',{c:'tm',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(670,98,'perda esperada = 0,05 × 20.000',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.box({x:670,y:104,w:200,h:18,t:'',rx:3,s:2,n:2,badge:false})}
    ${D.txt(876,118,'R$ 1.000',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(670,142,'c_humano (5 min de revisão)',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.box({x:670,y:148,w:10,h:18,t:'',rx:3,s:2,n:2,badge:false,c:'soft'})}
    ${D.txt(688,162,'R$ 50',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(670,190,'1.000 > 50 ⇒ pedir aprovação',{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    <!-- INTERRUPT + CHECKPOINT -->
    ${D.plate({x:656,y:228,w:290,h:338,label:'CHECKPOINT',s:3,n:3,hot:[3]})}
    ${D.edge([[800,198],[800,250]],{s:3,n:3,label:'interrupt()',lx:808,ly:243,la:'start'})}
    ${D.box({x:700,y:250,w:200,h:46,t:'interrupt(payload)',sub:'pausa no nó execute_action',s:3,n:3})}
    ${D.edge([[800,296],[800,324]],{s:3,n:3})}
    ${D.box({x:672,y:324,w:258,h:204,t:'',c:'gold',s:3,n:3,badge:false})}
    ${D.txt(688,346,'checkpointer (Postgres)',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${[['thread_id','t-91'],['node','execute_action'],['step','7'],['messages','14'],['pending','send_email']].map((r,i)=>
      D.txt(688,372+i*22,r[0],{c:'tm',a:'start',s:3,n:3,hot:[3]})+D.txt(784,372+i*22,r[1],{c:'tmb',a:'start',s:3,n:3,hot:[3]})).join('')}
    ${D.txt(688,494,'estado: INTERROMPIDO',{c:'tmb',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(688,514,'sobrevive a horas de espera',{c:'t2',a:'start',s:3,n:3,hot:[3]})}
    <!-- REVISOR -->
    ${D.edge([[672,424],[628,424]],{s:4,n:4})}
    ${D.plate({x:334,y:228,w:294,h:338,label:'PAINEL DO REVISOR',s:4,n:4,hot:[4]})}
    ${D.box({x:350,y:254,w:262,h:46,t:'Revisor humano',sub:'vê ação, argumentos e porquê',s:4,n:4})}
    ${D.txt(352,324,'ação: send_email → cliente@ext.com',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(352,344,'por quê: confirmar prazo do contrato',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(352,364,'risco 0,82 · perda esperada R$ 1.000',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    ${D.box({x:350,y:380,w:80,h:36,t:'Aprovar',fs:13,c:'dark',s:4,n:4,badge:false})}
    ${D.box({x:441,y:380,w:80,h:36,t:'Editar',fs:13,s:4,n:4,badge:false})}
    ${D.box({x:532,y:380,w:80,h:36,t:'Rejeitar',fs:13,c:'ghost',s:4,n:4,badge:false})}
    ${D.txt(352,446,'d = {"type": "approve"}',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(352,466,'| {"type": "edit", "edited": a′}',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(352,486,'| {"type": "reject"}',{c:'tm',a:'start',s:4,n:4,hot:[4]})}
    ${D.txt(352,524,'aprovar tudo vira “clique automático”',{c:'t2',a:'start',s:4,n:4,hot:[4]})}
    <!-- RETOMADA -->
    ${D.edge([[334,395],[300,395]],{s:5,n:5})}
    ${D.box({x:30,y:372,w:270,h:46,t:'Command(resume=d)',sub:'graph.invoke(cmd, config)',s:5,n:5})}
    ${D.edge([[165,372],[165,338]],{s:5,n:5})}
    ${D.op({x:165,y:326,r:12,t:'d',fs:13,s:5,n:5})}
    ${D.edge([[165,314],[165,282]],{s:5,n:5})}
    ${D.edge([[153,326],[69,326],[69,282]],{s:5,n:5})}
    ${D.edge([[177,326],[261,326],[261,282]],{s:5,n:5})}
    ${D.box({x:24,y:236,w:90,h:46,t:'approve',sub:'run(action)',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:120,y:236,w:90,h:46,t:'edit',sub:'run(edited)',fs:13,s:5,n:5,badge:false})}
    ${D.box({x:216,y:236,w:90,h:46,t:'reject',sub:'obs. rejeição',fs:13,c:'ghost',s:5,n:5,badge:false})}
    ${D.edge([[69,236],[69,88]],{s:5,n:5,label:'observação',lx:76,ly:170,la:'start'})}
    ${D.txt(24,452,'MÉTRICAS',{c:'tk',a:'start',size:10.5,s:5,n:5,hot:[]})}
    ${D.txt(24,474,'% ações revisadas · % rejeitadas',{c:'t2',a:'start',s:5,n:5,hot:[]})}
    ${D.txt(24,494,'tempo até aprovação',{c:'t2',a:'start',s:5,n:5,hot:[]})}
    ${D.txt(24,514,'incidentes pós-aprovação',{c:'t2',a:'start',s:5,n:5,hot:[]})}
    `;
  },
  /* partículas de setas ainda não animadas ficam em (0,0) e alargam o enquadramento da câmera: ancora-as no início da seta */
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed .pt:not([cx])').forEach(c=>{ const p = c.parentNode.querySelector('path.ln'); if (!p) return; const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); },
  steps:[
    {t:'Ação proposta', d:'ferramenta + args + porquê', cap:'O agente propõe <b>send_email</b> para um cliente externo, com anexo e justificativa. Antes de executar, o runtime trata a proposta como candidata: ações externas, pagamentos e deleções passam por um gate.',
      sym:[['a_t','ação proposta'],['\\text{why}','justificativa mostrada ao revisor']]},
    {t:'Gate de risco', d:'$\\text{risk}(a)\\ge0{,}7$', cap:'Cada ação recebe um escore de risco por reversibilidade e impacto. Leituras e rascunhos ficam abaixo do limiar; e-mail externo (0,82), pagamento e deleção passam de 0,7 e seguem para revisão humana.',
      ex:'\\text{risk}(\\texttt{send\\_email})=0{,}82\\ \\ge\\ 0{,}7'},
    {t:'Perda esperada', d:'$P\\cdot\\text{impacto}>c_h$', cap:'A regra de decisão compara a perda esperada com o custo de interromper alguém. Com 5% de chance de erro e impacto de R$ 20 mil, a perda esperada (R$ 1.000) supera os R$ 50 de cinco minutos de revisão.',
      ex:'0{,}05\\times20.000=1.000\\ >\\ 50'},
    {t:'interrupt()', d:'estado serializado', cap:'O run pausa no nó execute_action e todo o estado é <b>serializado</b> num checkpointer (thread t-91, passo 7, 14 mensagens, ação pendente). O processo pode até reiniciar: nada se perde enquanto o humano decide.',
      sym:[['\\text{thread\\_id}','chave do run pausado'],['\\text{checkpoint}','estado persistido']]},
    {t:'Revisão humana', d:'aprovar, editar, rejeitar', cap:'O revisor vê a ação, os argumentos, a justificativa e o risco, e pode aprovar, <b>editar</b> os argumentos ou rejeitar. Aprovações sem contexto viram “clique automático”: o painel precisa explicar o porquê.',
      sym:[['d','decisão do revisor'],['a\\prime','ação editada']]},
    {t:'Retomada', d:'Command(resume=d)', cap:'A decisão volta como <b>Command(resume=d)</b> e o grafo continua exatamente do checkpoint. Aprovar executa a ação, editar executa a versão corrigida e rejeitar devolve ao agente a observação “Ação rejeitada pelo revisor”.',
      ex:'d=\\text{reject}\\Rightarrow o_t=\\text{“Ação rejeitada”}'}
  ],
  fm:[
    {n:0, tex:'a_t=\\langle\\texttt{send\\_email},\\ \\text{args},\\ \\text{why}\\rangle', lbl:'a ação proposta: ferramenta, argumentos e justificativa'},
    {n:1, tex:'\\text{risk}(a)\\ \\ge\\ \\tau=0{,}7\\ \\Rightarrow\\ \\texttt{interrupt}', lbl:'gate por risco (reversibilidade × impacto)'},
    {n:2, tex:'\\text{aprovar}\\iff P(\\text{erro}\\mid a)\\cdot\\mathrm{impacto}(a)>c_{\\text{humano}}', lbl:'perda esperada supera o custo da interrupção'},
    {n:3, tex:'\\text{ckpt}_t=\\mathrm{serialize}\\big(\\text{thread},\\ \\text{nó},\\ \\text{msgs},\\ a_t\\big)', lbl:'estado persistível no ponto de interrupção'},
    {n:4, tex:'d\\in\\{\\textsf{approve},\\ \\textsf{edit}(a^\\prime),\\ \\textsf{reject}\\}', lbl:'as três decisões do revisor'},
    {n:5, tex:'s_{t+1}=\\mathrm{resume}\\big(\\text{ckpt}_t,\\ d\\big)', lbl:'retomada exatamente de onde parou'}
  ],
  charts:[
    {name:'Revisão × limiar de risco', prov:'sim', note:'Curvas logísticas ilustrativas da página: limiar baixo manda quase tudo para revisão e gera fadiga; limiar alto deixa passar incidentes. O equilíbrio (≈ 0,55) depende do custo de cada erro.',
      fn: api => {
        const xs = Array.from({length:51},(_,i)=>i/50);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1, xl:'limiar de risco τ', yl:'fração das ações', xt:[0,.2,.4,.6,.8,1], yt:[0,.25,.5,.75,1], xf:v=>api.nf(v,1), yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%',
          marks:[{x:.55, label:'equilíbrio'}],
          series:[{name:'% enviado a revisão', pts:xs.map(t=>[t, 1/(1+Math.exp(12*(t-.45)))])},{name:'% incidentes não revisados', pts:xs.map(t=>[t, .3/(1+Math.exp(-10*(t-.7)))])}]})(api);
      }}
  ],
  cards:{
    oque:'Padrão de controle em que o runtime <b>pausa</b> o agente antes de ações de risco, persiste o estado, coleta a decisão de um humano (aprovar, editar, rejeitar) e <b>retoma</b> o run do mesmo ponto.',
    intuicao:'É o “dois cliques” das ações perigosas: o agente prepara tudo, um humano confere e o trabalho continua de onde parou, sem refazer nada.',
    quando:'Pagamentos, e-mails externos, deleções, mudanças em produção e qualquer ação irreversível ou de alto impacto (OWASP LLM06: excessive agency).',
    limite:'Revisão vira gargalo e fadiga; aprovar sem contexto vira carimbo. Exige estado serializável e idempotência na retomada.',
    custo:'Latência humana (minutos a horas), armazenamento de checkpoints por thread e interface de revisão com ação, argumentos e justificativa.'
  },
  refs:[
    {k:'paper', t:'LangChain (2024). LangGraph — Human-in-the-loop: interrupt e Command (documentação).', u:'https://langchain-ai.github.io/langgraph/concepts/human_in_the_loop/'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'read', t:'OWASP Top 10 for LLM Applications — LLM06: Excessive Agency.', u:'https://genai.owasp.org/llm-top-10/'}
  ],
  books:[]
});
