/* Saída final — architecture_ai.html, T('final_output'). Referências: OpenAI Agents SDK, Results; Anthropic, Building effective agents (2024).
   Exemplo ilustrativo: agente de suporte (Billing) decide um estorno de US$ 120,00 da fatura INV-4471. Política: valor ≤ 100 → allow; acima → aprovação humana.
   Tokens e custo reaproveitam o exemplo do modelo "tracing": 3.372 de entrada e 470 de saída, US$ 0,0105 (2 e 8 US$ por milhão), trace_id 7f3a….
   Validação com reparo: chance q = 0,9 de saída válida por geração (suposta), até R = 2 reparos: P = 1 − (1 − q)^(R+1) = 0,999.
   Motivos de parada (exemplo de dashboard da página, ilustrativo): sucesso 86,5%, max_turns 6,2%, tripwire 2,1%, erro de ferramenta 4,0%, aprovação negada 1,2% (soma 100,0%). */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const kf = v => Math.round(v).toLocaleString('pt-BR');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const AMT = 120, LIM = 100, Q = .9, R = 2, PV = 1-Math.pow(1-Q,R+1);                   /* 0,999 */
const TIN = 3372, TOUT = 470, COST = (2*TIN+8*TOUT)/1e6;                              /* 0,0105 */
const STOP = [['final_output',86.5,'entregar'],['max_turns',6.2,'marcar parcial'],['tripwire',2.1,'bloquear'],['erro de ferramenta',4.0,'reprocessar'],['aprovação negada',1.2,'informar usuário']];
const SUMP = STOP.reduce((a,s)=>a+s[1],0);

DL.model({
  id:'final_output', name:'Saída final', full:'Compor, validar, despachar ações e entregar um resultado auto-descritivo', year:2024,
  authors:'OpenAI (Agents SDK, Results); Anthropic (Building effective agents)', venue:'OpenAI Agents SDK; Anthropic 2024',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'A saída final pode ser texto, objeto, artefato ou efeito no mundo. Compor, validar e despachar com política dá um resultado auto-descritivo: saída, último agente, stop_reason, uso e trace_id.',
  diaTitle:'tipos de saída, composição e validação, despachante de ações, envelope do resultado e motivos de parada',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · tipos e composição */
    const TY = [['texto','resposta'],['objeto','JSON tipado'],['artefato','arquivo, PR'],['efeito','enviar, criar']];
    const tiles = TY.map((t,i)=>D.box({x:30+i*108,y:56,w:98,h:44,c:i===1?'dark':'soft',t:t[0],sub:t[1],fs:12.5,s:0,n:0,badge:false})).join('');
    const JL = ['RefundDecision {','  answer: "Estorno em análise",','  requires_action: true,','  action: { type: "refund",','    amount: '+nf(AMT,2).replace(',','.')+',','    invoice: "INV-4471" },','  citations: [1, 2] }'];
    const jb = JL.map((t,i)=>D.txt(40,152+i*15,t,{c:'t2',a:'start',s:1,n:1,hot:[1],size:10.5})).join('');
    /* B · despachante */
    const DEC = [['allow',56,'soft'],['deny',98,'ghost'],['needs_approval',140,'dark']];
    /* C · envelope */
    const EV = [['output','RefundDecision (válido)'],['last_agent','Billing'],['stop_reason','final_output'],['usage',kf(TIN)+' ent. · '+kf(TOUT)+' saída · US$ '+nf(COST,4)],['trace_id','7f3a…'],['evidências','2 citações: [1] [2]']];
    const eb = EV.map((e,i)=>D.txt(46,358+i*24,e[0],{c:'tm',a:'start',s:3,n:3,hot:[3],size:11})+D.txt(140,358+i*24,e[1],{c:i===2?'tmb':'t2',a:'start',s:3,n:3,hot:[3],size:11.5})).join('');
    /* D · motivos */
    const sb = STOP.map((s,i)=>{ const y = 350+i*22, w = s[1]*1.9, top = i===0;
      return D.txt(486,y+10,s[0],{c:top?'tmb':'t2',a:'start',s:4,n:4,hot:[4],size:11})
        + `<rect class="grx" x="600" y="${y}" width="${w.toFixed(1)}" height="14" rx="3" fill="var(--bc)" fill-opacity="${top?.9:.4}" ${D.dat({s:4,n:4,hot:[4]})}/>`
        + D.txt(600+w+6,y+11,nf(s[1],1)+'%',{c:top?'tmb':'t2',a:'start',s:4,n:4,hot:[4],size:11})
        + D.txt(836,y+11,s[2],{c:top?'tmb':'t2',a:'start',s:5,n:5,hot:[5],size:11}); }).join('');
    return `
    <!-- A · tipos, composição e validação -->
    ${D.plate({x:16,y:30,w:440,h:250,label:'TIPOS DE SAÍDA E COMPOSIÇÃO',s:0,n:0,hot:[0,1]})}
    ${tiles}
    ${E([[187,100],[187,116]],{s:1,n:1})}
    ${D.box({x:30,y:116,w:206,h:154,c:'ghost',t:'',s:1,n:1,badge:false})}
    ${D.txt(133,134,'final_output (output_type)',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${jb}
    ${E([[236,164],[250,164]],{s:1,n:1})}
    ${D.box({x:250,y:116,w:196,h:96,c:'soft',t:'',s:1,n:1})}
    ${D.txt(348,134,'validar contra o contrato',{c:'tmb',s:1,n:1,hot:[1],size:11})}
    ${[['campos obrigatórios'],['tipos (amount ≥ 0)'],['citações ≥ 1']].map((r,i)=>D.txt(260,154+i*16,r[0],{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})+D.txt(436,154+i*16,'ok',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11})).join('')}
    ${D.txt(260,206,'falha: 1 reparo com o erro',{c:'t2',a:'start',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(250,232,'canal: chat → markdown + [1][2]',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.txt(250,250,'API → JSON · e-mail → HTML',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11})}
    ${D.txt(250,266,'P(válida) = 1 − 0,1^3 = '+nf(PV*100,1)+'%',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11})}

    <!-- B · despachante de ações -->
    ${D.plate({x:470,y:30,w:474,h:250,label:'DESPACHANTE DE AÇÕES',s:2,n:2,hot:[2]})}
    ${D.box({x:484,y:62,w:124,h:46,t:'ação',sub:'refund · US$ '+AMT,fs:13,s:2,n:2,badge:false})}
    ${E([[608,85],[634,85]],{s:2,n:2})}
    ${D.box({x:634,y:62,w:124,h:46,t:'política',sub:'limite US$ '+LIM,c:'soft',fs:13,s:2,n:2})}
    ${DEC.map(([t,y,c])=>E([[758,85],[774,85],[774,y+15],[790,y+15]],{s:2,n:2,flow:t==='needs_approval'?1:false,dash:t!=='needs_approval'})+D.box({x:790,y,w:140,h:30,c,t,fs:12.5,s:2,n:2,badge:false})).join('')}
    ${D.txt(484,134,'US$ '+AMT+' > limite US$ '+LIM,{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(484,152,'→ needs_approval',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(484,172,'regra por tipo: refund, e-mail, deploy',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}
    ${E([[860,170],[860,190],[549,190],[549,208]],{s:2,n:2})}
    ${D.box({x:484,y:208,w:130,h:44,t:'aprovação',sub:'humano: aprovou',c:'soft',fs:13,s:2,n:2,badge:false})}
    ${E([[614,230],[640,230]],{s:2,n:2})}
    ${D.box({x:640,y:208,w:170,h:44,t:'executar',sub:'chave idempotente',c:'dark',fs:13,s:2,n:2,badge:false})}
    ${E([[810,230],[836,230]],{s:2,n:2})}
    ${D.box({x:836,y:208,w:94,h:44,t:'auditoria',sub:'trace_id',c:'ghost',fs:12.5,s:2,n:2,badge:false})}
    ${D.txt(484,270,'mesma política e aprovação das ferramentas',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}

    <!-- C · envelope -->
    ${D.plate({x:16,y:294,w:440,h:252,label:'RESULTADO DO RUN · ENVELOPE',s:3,n:3,hot:[3]})}
    ${D.box({x:30,y:322,w:412,h:166,c:'ghost',t:'',s:3,n:3,badge:false})}
    ${D.txt(46,340,'RunResult = (',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}
    ${eb}
    ${D.txt(46,508,'autodescritivo: o chamador decide mostrar,',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11})}
    ${D.txt(46,526,'reprocessar ou escalar, e o time depura depois',{c:'t2',a:'start',s:3,n:3,hot:[3],size:11})}

    <!-- D · motivos de parada -->
    ${D.plate({x:470,y:294,w:474,h:252,label:'MOTIVOS DE PARADA E ENTREGA',s:4,n:4,hot:[4,5]})}
    ${D.txt(486,334,'stop_reason',{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5})}${D.txt(600,334,'% dos runs (exemplo)',{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5})}${D.txt(836,334,'o chamador faz',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10.5})}
    ${E([[484,340],[930,340]],{s:4,n:4,noarrow:true,flow:false})}
    ${sb}
    ${D.txt(486,484,'Σ = '+nf(SUMP,1)+'%  ·  sem sucesso: '+nf(100-STOP[0][1],1)+'%',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(486,504,'a distribuição revela onde o agente falha',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(486,526,'resposta parcial é marcada como parcial',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Tipos de saída', d:'texto, objeto, artefato, efeito', cap:'A saída de um agente pode ser <b>texto</b>, objeto estruturado, artefato (arquivo, PR, relatório) ou efeito colateral no mundo. Cada tipo pede um tratamento final diferente.',
      sym:[['y','saída final do run'],['\\text{tipo}','define o tratamento']]},
    {t:'Compor e validar', d:'contrato e reparo', cap:'O <b>compositor</b> formata a resposta para o canal, anexa 2 citações e valida contra o contrato. Se falhar, um reparo reenvia o erro ao modelo: com q = 0,9 e até 2 reparos, 99,9% saem válidas.',
      ex:'1-0{,}1^{3}=0{,}999'},
    {t:'Ação com política', d:'aprovar antes de executar', cap:'O <b>despachante de ações</b> aplica a mesma política das ferramentas. O estorno de US$ 120 passa do limite de US$ 100: pede aprovação humana e só então executa, com chave idempotente.',
      ex:'120>100\\Rightarrow\\text{aprovação}'},
    {t:'Resultado do run', d:'envelope auto-descritivo', cap:'O resultado é <b>auto-descritivo</b>: saída validada, último agente, stop_reason, uso (3.372 + 470 tokens, US$ 0,0105), trace_id e evidências. O chamador decide sem adivinhar.',
      ex:'3372+470=3842\\;\\text{tokens}'},
    {t:'Motivos de parada', d:'$\\hat\\pi_r$ por stop_reason', cap:'Acompanhar a distribuição de stop_reason mostra onde o agente falha: de cada 100 runs, 86,5 terminam em sucesso, 6,2 estouram max_turns e 4,0 falham em ferramenta (exemplo de dashboard).',
      ex:'100-86{,}5=13{,}5\\%\\;\\text{sem sucesso}'},
    {t:'Entrega', d:'cada motivo, uma ação', cap:'Cada motivo leva a uma ação do chamador: entregar, marcar como parcial, bloquear, reprocessar ou informar. A resposta parcial precisa ser <b>marcada como parcial</b>, para ninguém tomá-la por completa.',
      sym:[['\\text{parcial}','sinalizado no resultado'],['\\hat\\pi_{\\text{ok}}','86,5% entregues']]}
  ],
  fm:[
    {n:0, tex:'y\\in\\{\\text{texto},\\ \\text{objeto},\\ \\text{artefato},\\ \\text{efeito}\\}', lbl:'quatro tipos de saída final'},
    {n:1, tex:'P(\\text{válida})=1-(1-q)^{R+1}=0{,}999', lbl:'saída válida em até R reparos (q = 0,9; R = 2)'},
    {n:2, tex:'v(a)>L\\ \\Rightarrow\\ \\text{aprovação humana}', lbl:'política: valor acima do limite exige aprovação (120 > 100)'},
    {n:3, tex:'\\text{RunResult}=(y,\\ a_{\\text{último}},\\ \\text{stop\\_reason},', lbl:'estrutura do resultado de um run (1 de 2)'},
    {n:3, tex:'\\quad\\text{usage},\\ \\text{trace\\_id},\\ \\text{evidências})', lbl:'estrutura do resultado de um run (2 de 2)'},
    {n:4, tex:'\\hat\\pi_r=\\frac{\\#\\{\\text{runs com motivo }r\\}}{\\#\\text{runs}}', lbl:'fatia de cada motivo de parada'},
    {n:5, tex:'\\sum_r\\hat\\pi_r=1,\\quad\\hat\\pi_{\\text{final\\_output}}=0{,}865', lbl:'as fatias somam 100%; 86,5% terminam em sucesso'}
  ],
  charts:[
    {name:'Motivos de parada', prov:'sim', note:'Exemplo de dashboard, não medido: 86,5% terminam em final_output e 13,5% não. Max_turns (6,2%) e erro de ferramenta (4,0%) são os maiores culpados; cada motivo pede uma ação diferente do chamador.',
      fn: api => DL.C.bars({cats:STOP.map(s=>s[0]), series:[{name:'% dos runs', vals:STOP.map(s=>s[1])}], dec:1, unit:'%', xl:'% dos runs em produção (exemplo)', catHead:'stop_reason', hl:[0], max:100})(api)},
    {name:'Saída válida × reparos', prov:'calc', note:'P(válida) = 1 − (1 − q)^(R + 1), com q = 0,9 suposto por geração. Sem reparo são 90%; com 1 reparo, 99%; com 2, 99,9%. Cada reparo reenvia o erro do validador ao modelo e custa uma chamada.',
      fn: api => DL.C.bars({cats:['0 reparos','1 reparo','2 reparos','3 reparos'], series:[{name:'P(saída válida)', vals:[0,1,2,3].map(r=>(1-Math.pow(1-Q,r+1))*100)}], dec:2, unit:'%', xl:'chance de saída válida (q = 90%)', catHead:'Reparos', hl:[2], min:80, max:100.4})(api)}
  ],
  cards:{
    oque:'O tratamento final de um run: compor e validar a resposta, despachar ações com política e devolver um resultado auto-descritivo ao chamador.',
    intuicao:'É a entrega de uma encomenda com nota: conferem o pedido (validar), pedem assinatura para o que é caro (aprovação) e o recibo diz quem entregou, quando e quanto custou.',
    quando:'Sempre que a saída vai para uma tela, uma API ou o mundo real: enviar e-mail, criar PR, estornar, publicar. Quanto maior o efeito, mais política e auditoria.',
    limite:'Uma resposta final também pode causar dano; validar o formato não valida o conteúdo. Os percentuais de stop_reason são exemplo, não medição.',
    custo:'Validação e reparo somam chamadas (até R + 1 por saída); aprovações humanas somam latência. Em troca, menos incidentes e depuração mais barata.'
  },
  refs:[
    {k:'soft', t:'OpenAI Agents SDK. Results.', u:'https://openai.github.io/openai-agents-python/results/'},
    {k:'soft', t:'OpenAI Agents SDK. Running agents.', u:'https://openai.github.io/openai-agents-python/running_agents/'},
    {k:'soft', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'}
  ],
  books:[]
});
})();
