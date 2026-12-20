/* O turno do agente — ReAct (Yao et al., 2022); Anthropic, Building effective agents (2024); OpenAI Agents SDK (Agent, Runner, function_tool).
   Exemplo ilustrativo: pergunta "Qual é o SLA do endpoint de RAG?". c0 = 180 (system) + 90 (esquema da ferramenta) + 14 (usuário) = 284 tokens.
   Turno 1: a1 = tool_calls search_docs (38 tok); observação o1 = 3 trechos (620 tok) => c1 = 942. Turno 2: a2 = final (42 tok) => c2 = 984.
   Distribuição do tipo da saída: softmax dos logits (final 0,2; tool_calls 2,8; handoff -0,3). Orçamento: 10 turnos, janela de 128k tokens. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fmtInt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const TS = 180, TT = 90, TU = 14, C0 = TS+TT+TU;                       // 284
const A1 = 38, O1 = 620, A2 = 42, C1 = C0+A1+O1, C2 = C1+A2;           // 942, 984
const TMAX = 10, WIN = 128000, TURNS = 2;
const LOG = {final:.2, tool:2.8, handoff:-.3};
const ZS = Object.values(LOG).reduce((a,l)=>a+Math.exp(l),0), PR = {}; Object.keys(LOG).forEach(k=>PR[k]=Math.exp(LOG[k])/ZS);
const PER = A1+O1;                                                     // 658 tokens por turno com ferramenta
const cum = (T,per) => C0*T + per*T*(T-1)/2;                           // tokens de entrada lidos em T turnos
const CUM2 = cum(2,PER);                                               // 284 + 942 = 1.226

DL.model({
  id:'agent_turn', name:'O turno do agente', full:'Raciocinar, decidir, agir: o loop ReAct e a classificação da saída', year:2022,
  authors:'Shunyu Yao, Jeffrey Zhao, Dian Yu, Nan Du, Izhak Shafran, Karthik Narasimhan & Yuan Cao', venue:'ICLR 2023 (arXiv 2210.03629)',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'Um agente é um LLM em loop: a cada turno lê o contexto e emite uma de três coisas, resposta final, chamada de ferramenta ou handoff. O runtime classifica a saída e devolve a observação.',
  diaTitle:'contexto c_t, política do modelo, classificação da saída, observação e orçamento de turnos',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · contexto */
    const RW = [['system','instruções','Responda com evidências. Use search_docs quando precisar.',TS],
                ['tools','esquemas','search_docs(query: str) → str',TT],
                ['user','mensagem','Qual é o SLA do endpoint de RAG?',TU]];
    let ctx = '';
    RW.forEach((r,i) => {
      const y = 60+i*48;
      ctx += D.box({x:32,y,w:104,h:40,c:i===0?'dark':'soft',t:r[0],sub:r[1],fs:13.5,s:0,n:0,badge:i===0?undefined:false});
      ctx += D.txt(148,y+14,r[2],{c:'t2',a:'start',s:0,n:0,hot:[0],size:11.5});
      ctx += `<rect class="grx" x="148" y="${y+22}" width="${(r[3]/TS*260).toFixed(1)}" height="12" rx="3" fill="var(--bc)" fill-opacity="${i===0?.85:.5}" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      ctx += D.txt(148+r[3]/TS*260+8,y+32,r[3]+' tok',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11});
    });
    /* B · distribuição do tipo de saída */
    const PB = [['final',PR.final,0],['tool_calls',PR.tool,1],['handoff',PR.handoff,2]];
    let pb = '';
    PB.forEach((p,i) => {
      const y = 138+i*22;
      pb += D.txt(612,y+12,p[0],{c:i===1?'tmb':'t2',a:'start',s:1,n:1,hot:[1],size:11.5});
      pb += `<rect class="grx" x="696" y="${y}" width="${(p[1]*190).toFixed(1)}" height="16" rx="3" fill="var(--bc)" fill-opacity="${i===1?.88:.35}" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      pb += D.txt(696+p[1]*190+8,y+12,nf(p[1],2),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5});
    });
    /* D · contexto cresce */
    const SC = .25, X0 = 640;
    const seg = (y,parts,s) => { let x = X0, r = '';
      parts.forEach((p,i) => { const w = p[0]*SC; r += `<rect class="grx" x="${(x+(i?1:0)).toFixed(1)}" y="${y}" width="${Math.max(2,w-(i?1:0)).toFixed(1)}" height="24" rx="2" fill="var(--bc)" fill-opacity="${p[1]}" ${D.dat({s,n:s,hot:[s]})}/>`; x += w; });
      return r; };
    const BASE = .3, ACT = .6, OBS = .9, FIN = 1;
    const sq = (x,t,op,tx) => `<rect class="grx" x="${x}" y="428" width="10" height="10" rx="2" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s:3,n:3,hot:[3]})}/>` + D.txt(x+14,437,t,{c:'tm',a:'start',s:3,n:3,hot:[3],size:11});
    return `
    <!-- A · contexto c_t -->
    ${D.plate({x:16,y:30,w:560,h:250,label:'CONTEXTO c₀ · ENTRADA DO TURNO 1',s:0,n:0,hot:[0]})}
    ${ctx}
    ${D.txt(32,226,'c₀ = '+TS+' + '+TT+' + '+TU+' = '+C0+' tokens',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:13})}
    ${D.txt(32,250,'o modelo relê todo o contexto a cada turno',{c:'t2',a:'start',s:0,n:0,hot:[0],size:11.5})}

    <!-- B · política -->
    ${E([[576,155],[590,155]],{s:1,n:1,flow:false})}
    ${D.plate({x:590,y:30,w:354,h:250,label:'MODELO · π(a | c)',s:1,n:1,hot:[1]})}
    ${D.box({x:606,y:54,w:322,h:50,t:'LLM · πθ(a | c₀)',sub:'lê '+C0+' tokens e gera a₁',fs:14,s:1,n:1})}
    ${D.txt(612,126,'tipo da próxima saída (softmax dos logits)',{c:'tm',a:'start',s:1,n:1,hot:[1],size:11})}
    ${pb}
    ${D.box({x:606,y:210,w:322,h:58,c:'ghost',t:'',s:1,n:1,badge:false,hot:[1]})}
    ${D.txt(618,229,'thought: preciso do SLA, vou buscar',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(618,247,'tool_call: search_docs("SLA endpoint RAG")',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(920,262,'a₁ = '+A1+' tok',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5})}

    <!-- C · runtime -->
    ${D.plate({x:16,y:300,w:560,h:244,label:'RUNTIME · CLASSIFICA E EXECUTA',s:2,n:2,hot:[2,3,4]})}
    ${D.box({x:30,y:340,w:118,h:144,c:'dark',t:'',s:2,n:2})}
    ${D.txt(89,368,'runtime',{c:'t1',s:2,n:2,hot:[2],size:14})}
    ${D.txt(89,394,'há tool_calls?',{c:'t2',s:2,n:2,hot:[2],size:11})}${D.txt(89,414,'há handoff?',{c:'t2',s:2,n:2,hot:[2],size:11})}${D.txt(89,434,'output_type ok?',{c:'t2',s:2,n:2,hot:[2],size:11})}
    ${E([[148,362],[190,362]],{s:2,n:2})}${E([[148,412],[190,412]],{s:2,n:2})}${E([[148,462],[190,462]],{s:2,n:2})}
    ${D.box({x:190,y:340,w:128,h:44,t:'tool_calls',sub:'search_docs(...)',fs:13.5,s:2,n:2,badge:false})}
    ${D.box({x:190,y:390,w:128,h:44,c:'ghost',t:'handoff',sub:'não neste caso',fs:13.5,s:2,n:2,badge:false})}
    ${D.box({x:190,y:440,w:128,h:44,t:'final',sub:'output_type ok',fs:13.5,s:4,n:4})}
    ${E([[318,362],[342,362]],{s:3,n:3})}
    ${D.box({x:342,y:340,w:100,h:44,t:'executa',sub:'search_docs',fs:13.5,s:3,n:3})}
    ${E([[442,362],[462,362]],{s:3,n:3})}
    ${D.box({x:462,y:340,w:102,h:44,t:'observação',sub:'+'+O1+' tokens',c:'dark',fs:13.5,s:3,n:3,badge:false})}
    ${E([[318,412],[342,412]],{s:2,n:2,dash:true,flow:false})}
    ${D.box({x:342,y:390,w:222,h:44,c:'ghost',t:'outro agente',sub:'transfere o controle',fs:13.5,s:2,n:2,badge:false})}
    ${E([[318,462],[342,462]],{s:4,n:4})}
    ${D.box({x:342,y:440,w:222,h:44,c:'dark',t:'resposta ao usuário',sub:'valida o tipo e encerra',fs:13.5,s:4,n:4,badge:false})}
    ${D.txt(296,516,'turno 1 → tool_calls · turno 2 → final',{c:'tmb',s:4,n:4,hot:[4],size:12})}

    <!-- D · contexto cresce -->
    ${D.plate({x:590,y:300,w:354,h:244,label:'O CONTEXTO CRESCE A CADA TURNO',s:3,n:3,hot:[3,4,5]})}
    ${D.txt(628,348,'c₀',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:13})}${D.txt(628,382,'c₁',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:13})}${D.txt(628,416,'c₂',{c:'tmb',a:'end',s:4,n:4,hot:[4],size:13})}
    ${seg(330,[[C0,BASE]],3)}${D.txt(X0+C0*SC+8,347,String(C0),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${seg(364,[[C0,BASE],[A1,ACT],[O1,OBS]],3)}${D.txt(X0+C1*SC+8,381,String(C1),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${seg(398,[[C0,BASE],[A1,ACT],[O1,OBS],[A2,FIN]],4)}${D.txt(X0+C2*SC+8,415,String(C2),{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5})}
    ${sq(606,'base',BASE)}${sq(660,'ação a',ACT)}${sq(724,'observação o',OBS)}${sq(826,'resposta',FIN)}
    ${D.box({x:602,y:452,w:106,h:46,t:'turnos',sub:TURNS+' de '+TMAX,fs:13.5,s:5,n:5})}
    ${D.box({x:716,y:452,w:106,h:46,t:'tokens',sub:fmtInt(C2)+' de 128k',fs:13.5,s:5,n:5,badge:false})}
    ${D.box({x:830,y:452,w:100,h:46,t:'parada',sub:'final',c:'dark',fs:13.5,s:5,n:5,badge:false})}
    ${D.txt(767,522,'o runtime confere o orçamento em todo turno',{c:'t2',s:5,n:5,hot:[5],size:11.5})}
    `;
  },
  steps:[
    {t:'Contexto c_t', d:'instruções + histórico', cap:'Todo turno começa pelo contexto c_t: instruções do sistema, esquemas das ferramentas e a mensagem do usuário. No início são 284 tokens, e o modelo relê tudo isso a cada turno.',
      ex:'180+90+14=284\\;\\text{tokens}'},
    {t:'Modelo emite a_t', d:'$a_t\\sim\\pi_\\theta(\\cdot\\mid c_t)$', cap:'O LLM é a política π: dado c_t, ele amostra a próxima saída. Aqui 89% da probabilidade cai em tool_calls: o modelo conclui que precisa buscar o SLA e emite uma chamada estruturada de 38 tokens.',
      ex:`\\pi(\\textsf{tool})=${nf(PR.tool,2).replace(',','{,}')}`},
    {t:'Runtime classifica', d:'final · tool_calls · handoff', cap:'O runtime não adivinha: inspeciona a saída tipada. Há tool_calls? Há handoff? A saída satisfaz o output_type? Cada resposta do modelo cai em exatamente uma de três classes.',
      sym:[['\\mathsf{final}','resposta que encerra o run'],['\\mathsf{handoff}','passa o controle a outro agente']]},
    {t:'Ferramenta e obs.', d:'$o_t=\\mathrm{env}(a_t)$', cap:'A chamada search_docs roda no ambiente e devolve três trechos: a observação o₁, de 620 tokens, volta ao contexto. Ele cresce de 284 para 942 tokens.',
      ex:'284+38+620=942\\;\\text{tokens}'},
    {t:'Turno 2: final', d:'$c_{t+1}=c_t\\oplus a_t\\oplus o_t$', cap:'Com a evidência no contexto, o segundo turno emite uma resposta final de 42 tokens: o SLA é 99% das respostas em menos de 4 s. O runtime valida o output_type e encerra.',
      ex:'942+42=984\\;\\text{tokens}'},
    {t:'Orçamento de turnos', d:'$t<T_{max}$ e $|c_t|<W$', cap:'Em todo turno o runtime confere o orçamento: 2 de 10 turnos e 984 de 128 mil tokens. Sem saída final ou com o limite estourado, o run para com um motivo de parada registrado.',
      sym:[['T_{\\max}','máximo de turnos (10)'],['W','janela de contexto (128k)']], ms:5200}
  ],
  fm:[
    {n:0, tex:'|c_0|=|s|+|\\text{tools}|+|u|=180+90+14', lbl:'contexto inicial: sistema, ferramentas e usuário'},
    {n:1, tex:'a_t\\sim\\pi_\\theta(\\cdot\\mid c_t)', lbl:'o modelo amostra a ação a partir do contexto'},
    {n:2, tex:'\\mathrm{type}(a_t)\\in\\{\\mathsf{final},\\mathsf{tool},\\mathsf{handoff}\\}', lbl:'o runtime classifica a saída em três tipos'},
    {n:3, tex:'o_t=\\mathrm{env}(a_t)', lbl:'a observação é o resultado da ferramenta no ambiente'},
    {n:3, tex:'c_{t+1}=c_t\\oplus a_t\\oplus o_t', lbl:'atualização do contexto: 284 + 38 + 620 = 942'},
    {n:4, tex:'c_2=c_1\\oplus a_2=942+42=984', lbl:'turno 2: a resposta final fecha o run'},
    {n:5, tex:'t<T_{\\max}\\ \\wedge\\ |c_t|<W', lbl:'orçamento: turnos (10) e janela (128k tokens)'}
  ],
  charts:[
    {name:'Tokens lidos × turnos', prov:'calc', note:'Cada turno relê todo o contexto, então os tokens de entrada acumulados crescem quase com T². Com 658 tokens novos por turno (ação 38 + observação 620), 20 turnos leem 130.700 tokens; com observações de 120, 35.700. No exemplo, 2 turnos leem 1.226.',
      fn: api => { const ts = []; for (let t=1; t<=20; t++) ts.push(t);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:140000, xl:'turnos T', yl:'tokens de entrada lidos', l:56,
          xt:[1,5,10,15,20], yt:[0,35000,70000,105000,140000], yf:v=>(v/1000)+'k', endLabels:true, tf:v=>api.nf(v,0),
          series:[{name:'obs. 620', pts:ts.map(t=>[t,cum(t,PER)]), col:DL.SER[1], w:2.4},{name:'obs. 120', pts:ts.map(t=>[t,cum(t,38+120)]), col:DL.SER[0], w:2.4}],
          points:[{x:2, y:CUM2, col:DL.SER[1], label:'2 turnos: 1.226', dx:8, dy:-10}]})(api); }},
    {name:'Erros se acumulam', prov:'calc', note:'Se cada passo acerta com probabilidade p e os passos são independentes, a tarefa de n passos tem sucesso p^n. Com p = 0,95 e 10 passos, só 60% das execuções chegam ao fim sem erro: valide cada observação.',
      fn: api => { const ns = []; for (let n=1; n<=20; n++) ns.push(n);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:1.02, xl:'passos n', yl:'P(sucesso) = p^n', l:46,
          xt:[1,5,10,15,20], yt:[0,.25,.5,.75,1], yf:v=>nf(v,2), endLabels:true, tf:v=>api.nf(v,2),
          series:[{name:'p = 0,99', pts:ns.map(n=>[n,Math.pow(.99,n)]), col:DL.SER[0], w:2.4},{name:'p = 0,95', pts:ns.map(n=>[n,Math.pow(.95,n)]), col:DL.SER[1], w:2.4},{name:'p = 0,90', pts:ns.map(n=>[n,Math.pow(.90,n)]), col:DL.SER[2], w:2.4}],
          points:[{x:10, y:Math.pow(.95,10), col:DL.SER[1], label:'0,60', dx:8, dy:-8}]})(api); }}
  ],
  cards:{
    oque:'Um agente é um LLM em loop: a cada turno lê o contexto e emite uma resposta final, chamadas de ferramenta ou um handoff; o runtime classifica, executa e devolve a observação.',
    intuicao:'É um assistente que, a cada rodada, decide entre responder, consultar um colega (ferramenta) ou passar o caso adiante, e anota o que descobriu antes da próxima rodada.',
    quando:'Quando o caminho até a resposta não é conhecido de antemão. Se o fluxo é fixo, prefira um workflow determinístico: mais barato, mais rápido e previsível.',
    limite:'Erros se acumulam: um passo errado contamina os seguintes. O contexto cresce a cada turno e o custo de leitura cresce quase com o quadrado dos turnos.',
    custo:'Latência e tokens por tarefa dependem do número de turnos: cada turno custa uma chamada ao modelo mais a execução da ferramenta.'
  },
  refs:[
    {k:'paper', t:'Yao, S.; Zhao, J.; Yu, D.; Du, N.; Shafran, I.; Narasimhan, K.; Cao, Y. (2022). ReAct: Synergizing Reasoning and Acting in Language Models. ICLR 2023. arXiv:2210.03629.', u:'https://arxiv.org/abs/2210.03629'},
    {k:'soft', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK, documentation.', u:'https://openai.github.io/openai-agents-python/'},
    {k:'paper', t:'Shinn, N. et al. (2023). Reflexion: Language Agents with Verbal Reinforcement Learning. arXiv:2303.11366.', u:'https://arxiv.org/abs/2303.11366'}
  ],
  books:[]
});
})();
