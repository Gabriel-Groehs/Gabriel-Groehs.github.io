/* Agentic Harness — Reference Runtime. Arquitetura-síntese (fora do livro) apoiada em: Yao et al. (2023) ReAct (ICLR 2023,
   arXiv:2210.03629), Anthropic (2024) "Building effective agents", OpenAI Agents SDK (runner, guardrails, handoffs, tracing)
   e a especificação do Model Context Protocol. Formalização didática do laço: contexto c_t, ação a_t ~ π(·|c_t), observação
   normalizada, parada por objetivo ou orçamento. Números do exemplo (tokens) são ILUSTRATIVOS e todos saem de run() abaixo:
   contexto fixo c0 = 6.000 tokens, cada turno acrescenta Δ = 1.800 (ação 300 + observação normalizada 1.500). */
(function(){
const U = DL.util, nf = U.nf;
const SEG = [['sistema e políticas',1500],['skills carregadas',2000],['memória recuperada',1000],['objetivo e sessão',500],['schemas das tools',1000]];
const C0 = SEG.reduce((a, s) => a + s[1], 0), DACT = 300, DOBS = 1500, DELTA = DACT + DOBS, RAW = 9000, TMAX = 12;
const cum = (T, c0 = C0, d = DELTA) => T * c0 + d * T * (T - 1) / 2;          // Σ_{t=0}^{T-1} (c0 + tΔ)
function cumCompact(T, lim = 40000, keep = 12000){ let ctx = C0, s = 0; for (let t = 0; t < T; t++){ s += ctx; ctx += DELTA; if (ctx > lim) ctx = keep; } return s; }
const pSucc = (p, T) => 1 - Math.pow(1 - p, T);
const ROUTE = [['direto',.08],['workflow',.12],['agente',.71],['delegar',.09]];
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'agentic', name:'Agentic Harness — Reference Runtime', full:'Planos de controle, runtime, execução, laço, saída e observabilidade de um agente com ferramentas',
  year:2024, authors:'Síntese do autor sobre ReAct (Yao et al.), Anthropic e OpenAI Agents SDK', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`O harness é o programa em volta do modelo: monta o contexto, aplica políticas e orçamento, executa as ações em ferramentas, MCP ou subagentes, devolve observações limpas e decide quando parar. No exemplo, cada turno soma ${nf(DELTA,0)} tokens a um contexto de ${nf(C0,0)}; ${TMAX} turnos consomem ${nf(cum(TMAX)/1000,1)} mil tokens de entrada, o custo cresce com o quadrado do número de turnos.`,
  diaTitle:'controle → contexto c_t → ação a_t → ferramenta / MCP / subagente → observação → laço (continua ou para) → saída; traces em tudo',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const sb = D.sb;
    let g = '';
    /* 1-2 · plano de controle */
    g += D.plate({x:18,y:18,w:300,h:186,label:'CONTROL PLANE',tw:tw('CONTROL PLANE'),s:0,n:0,hot:[0,1]});
    g += D.box({x:30,y:40,w:132,h:34,t:'User / Event',sub:'objetivo g',s:0,n:0,badge:false,fs:11.5,fs2:9.5});
    g += D.box({x:174,y:40,w:132,h:34,t:'Session',sub:'run id · histórico',s:0,n:0,badge:false,fs:11.5,fs2:9.5});
    g += D.box({x:30,y:86,w:132,h:34,t:'Policy',sub:'regras determinísticas',s:1,n:1,badge:false,fs:11.5,fs2:9.5,c:'ghost'});
    g += D.box({x:174,y:86,w:132,h:34,t:'Budget',sub:`T ≤ ${TMAX} · tokens · custo`,s:0,n:0,badge:false,fs:11.5,fs2:9.5,c:'ghost'});
    g += T(30,140,'Router: p(rota | x)',1,{c:'tmb',size:10.5});
    ROUTE.forEach(([r,p],i)=>{ const y = 148 + i * 13, on = i === 2;
      g += T(30,y+9,r,1,{size:9.5,c:on?'tmb':'t2'}) + rc(92,y+1,p*200,9,1,on?'var(--bc)':'#c7ced6',on?.85:.7) + T(96+p*200,y+9,nf(p,2),1,{size:9.5}); });
    g += Bd(18,18,0);
    /* 3 · runtime core */
    g += D.plate({x:336,y:18,w:300,h:282,label:'RUNTIME CORE',tw:tw('RUNTIME CORE'),s:2,n:2,hot:[2]});
    g += T(350,44,'janela de contexto c'+sb('','t')+'  (tokens)',2,{c:'tmb',size:10.5});
    const k = 210 / 6000; let yy = 52;
    SEG.forEach(([nm,v],i)=>{ g += rc(350,yy,Math.max(18,v*k*1.0),14,2,'var(--bc)',.25+.12*i) + T(350+Math.max(18,v*k)+6,yy+11,`${nm} · ${nf(v,0)}`,2,{size:9.5,c:'t1'}); yy += 17; });
    g += rc(350,yy,DELTA*k,14,4,'#d9822b',.6,[4,5]) + T(350+DELTA*k+6,yy+11,`+ turno: ação ${nf(DACT,0)} + obs. ${nf(DOBS,0)}`,4,{size:9.5,c:'t1',hot:[4,5]}); yy += 17;
    g += T(350,yy+12,`c₀ = ${nf(C0,0)}  ·  cresce Δ = ${nf(DELTA,0)} por turno`,2,{c:'t2',size:10});
    g += D.box({x:350,y:206,w:270,h:40,t:'model turn  π'+sb('','θ')+'(a | c'+sb('','t')+')',sub:'texto final ou chamada de ferramenta',s:2,n:2,badge:false,c:'dark',fs:12.5,fs2:9.5});
    g += `<g ${D.dat({s:2,n:2,hot:[2,3]})}><rect x="350" y="256" width="270" height="34" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/><text class="tm" x="358" y="270" style="font-size:9.5px">a_t = { "tool": "buscar_contratos",</text><text class="tm" x="366" y="284" style="font-size:9.5px">"args": { "cliente": "C-118" } }</text></g>`;
    g += D.edge([[485,246],[485,256]],{s:2,n:2,flow:false});
    g += D.edge([[318,64],[326,64],[326,60],[350,60]],{s:2,n:2,label:'c₀',lx:330,ly:54});
    g += Bd(336,18,2);
    /* 4 · execution fabric */
    g += D.plate({x:654,y:18,w:288,h:186,label:'EXECUTION FABRIC',tw:tw('EXECUTION FABRIC'),s:3,n:3,hot:[3]});
    g += D.box({x:668,y:42,w:124,h:44,t:'Tool Adapter',sub:'schema · permissão',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += D.box({x:804,y:42,w:124,h:44,t:'MCP Client',sub:'JSON-RPC tools/call',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += D.box({x:668,y:98,w:260,h:40,t:'Handoff / Sub-agent',sub:'subtarefa com contexto próprio',s:3,n:3,badge:false,fs:11.5,fs2:9.5});
    g += T(668,158,'ação fora do modelo: efeitos reais,',3,{c:'t2',size:10}) + T(668,172,'por isso com política, timeout e retry',3,{c:'t2',size:10});
    g += T(668,192,'tool policy: allow(a'+sb('','t')+') antes de executar',1,{c:'tmb',size:10,hot:[1,3]});
    g += D.edge([[620,273],[644,273],[644,64],[668,64]],{s:3,n:3,label:'a'+sb('','t'),lx:648,ly:168,la:'start'});
    g += D.edge([[792,64],[804,64]],{s:3,n:3,flow:false});
    g += Bd(654,18,3);
    /* 5 · observação */
    g += D.plate({x:654,y:216,w:288,h:84,label:'OBSERVATION NORMALIZER',tw:tw('OBSERVATION NORMALIZER'),s:4,n:4,hot:[4]});
    const kk = 250 / RAW;
    g += T(668,244,`bruto ${nf(RAW,0)} tok`,4,{size:9.5,c:'t2'}) + rc(740,236,RAW*kk*.75,10,4,'#c7ced6',.8);
    g += T(668,264,`o~ ${nf(DOBS,0)} tok`,4,{size:9.5,c:'tmb'}) + rc(740,256,DOBS*kk*.75,10,4,'var(--bc)',.85);
    g += T(668,288,'trunca, resume, remove instruções injetadas',4,{c:'t2',size:9.5});
    g += D.edge([[798,138],[798,150],[938,150],[938,226],[942,226]],{s:4,n:4,flow:false,noarrow:true});
    g += Bd(654,216,4);
    /* 6 · laço */
    g += D.plate({x:336,y:318,w:300,h:242,label:'LOOP CONTROLLER',tw:tw('LOOP CONTROLLER'),s:5,n:5,hot:[5]});
    const cx = 430, cy = 438, R = 62;
    g += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--bc)" stroke-width="1.6" stroke-dasharray="4 4" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += D.op({x:cx,y:cy-R,r:15,t:'obs',fs:10,s:5,n:5}) + D.op({x:cx+R,y:cy,r:15,t:'aval',fs:10,s:5,n:5}) + D.op({x:cx,y:cy+R,r:15,t:'gate',fs:10,s:5,n:5}) + D.op({x:cx-R,y:cy,r:15,t:'t+1',fs:10,s:5,n:5});
    g += T(cx,cy-4,'Observe →',5,{a:'middle',c:'t2',size:9.5}) + T(cx,cy+10,'Evaluate → Gate',5,{a:'middle',c:'t2',size:9.5});
    g += T(512,352,'estado do laço',5,{c:'tmb',size:10.5});
    g += T(512,370,`t = 4 de T_max = ${TMAX}`,5,{size:10}) + T(512,386,`tokens: ${nf(cum(4)/1000,1)} mil`,5,{size:10});
    g += T(512,410,'gate decide:',5,{c:'tmb',size:10.5});
    ['continua','tenta outra via','escala p/ humano','finaliza'].forEach((t,i)=>{ g += T(520,428+i*15,'· '+t,5,{size:10,c:i===3?'tmb':'tm'}); });
    g += D.edge([[798,300],[798,309],[cx,309],[cx,cy-R-15]],{s:5,n:5,label:'õ'+sb('','t'),lx:612,ly:305});
    g += D.edge([[cx-R-15,cy],[352,cy],[352,309],[352,300]],{s:5,n:5,dash:true,label:'continua',lx:356,ly:470,la:'start'});
    g += Bd(336,318,5);
    /* 7 · trace */
    g += D.plate({x:18,y:222,w:300,h:338,label:'TRACE & AUDIT',tw:tw('TRACE & AUDIT'),s:6,n:6,hot:[6]});
    const SP = [['run',0,100,0],['router',0,4,1],['model turn 1',4,18,1],['tool: buscar_contratos',18,34,2],['model turn 2',34,47,1],['MCP: tools/call',47,61,2],['sub-agent',61,82,2],['model turn 3',82,93,1],['output + guardrail',93,100,1]];
    const sx = v => 132 + v * 1.7;
    SP.forEach(([nm,a,b,dep],i)=>{ const y = 252 + i * 22;
      g += T(30+dep*8,y+10,nm,6,{size:9.5,c:i?'t1':'tmb'}) + rc(sx(a),y+1,Math.max(3,(b-a)*1.7),12,6,i?'var(--bc)':'#5f6b78',i?.3+.08*dep:.35); });
    g += T(30,462,'cada span: início, fim, tokens, custo, erro',6,{c:'t2',size:10}) + T(30,478,'audit: políticas aplicadas e evidências',6,{c:'t2',size:10});
    g += T(30,502,'eval store: casos para regressão do agente',6,{c:'t2',size:10});
    g += T(132,526,'0',6,{c:'t2',size:9}) + T(302,526,'100% da duração',6,{a:'end',c:'t2',size:9});
    g += D.edge([[336,280],[318,280]],{s:6,n:6,dash:true,label:'spans',lx:327,ly:274});
    g += Bd(18,222,6);
    /* 8 · saída */
    g += D.plate({x:654,y:318,w:288,h:242,label:'OUTPUT PLANE',tw:tw('OUTPUT PLANE'),s:7,n:7,hot:[7]});
    g += D.box({x:668,y:344,w:260,h:42,t:'Output Composer',sub:'schema · citações · formato',s:7,n:7,badge:false,fs:12,fs2:9.5});
    g += D.box({x:668,y:404,w:260,h:42,t:'Action Dispatcher',sub:'resposta ou efeito, com aprovação',s:7,n:7,badge:false,fs:12,fs2:9.5,c:'ghost'});
    g += D.box({x:668,y:464,w:260,h:42,t:'Final Result',sub:'resposta · artefato · efeito externo',s:7,n:7,badge:false,c:'dark',fs:12,fs2:9.5});
    g += D.edge([[798,386],[798,404]],{s:7,n:7,flow:false}) + D.edge([[798,446],[798,464]],{s:7,n:7,flow:false});
    g += T(668,530,'output policy: só sai o que passa no schema',7,{c:'t2',size:9.5}) + T(668,544,'e nos guardrails de saída',7,{c:'t2',size:9.5});
    g += D.edge([[cx,cy+R+15],[cx,552],[646,552],[646,365],[668,365]],{s:7,n:7,label:'finaliza',lx:600,ly:546});
    g += Bd(654,318,7);
    return g;
  },
  steps:[
    {t:'Control Plane', d:'$s_0=(g,\\,h,\\,B)$', cap:`O run nasce limitado. A entrada vira um <b>objetivo</b> g, a sessão traz identidade e histórico h, e o <b>orçamento</b> B fixa limites de turnos (aqui T<sub>max</sub> = ${TMAX}), tokens, custo e tempo antes que qualquer token seja gerado. Autonomia sem limite não é um modo de operação.`,
      sym:[['g','objetivo do run'],['h','histórico e metadados da sessão'],['B','orçamento: turnos, tokens, custo, tempo']]},
    {t:'Router e Policy', d:'$\\arg\\max_\\rho p(\\rho\\mid x)$', cap:`O <b>router</b> escolhe o caminho: responder direto, seguir um workflow fixo, abrir um agente ou delegar. No exemplo, “agente” tem p = 0,71. A <b>policy</b> é determinística e transversal: valida a entrada, cada chamada de ferramenta e a saída, sem depender do julgamento do modelo.`,
      sym:[['\\rho','rota escolhida'],['\\mathrm{allow}(a)','conjunção das regras sobre a ação a']], ex:'p(\\text{agente}\\mid x)=0{,}71'},
    {t:'Runtime Core', d:'$a_t\\sim\\pi_\\theta(\\cdot\\mid c_t)$', cap:`A cada turno o harness monta a <b>janela de contexto</b> c<sub>t</sub>: sistema e políticas, skills, memória recuperada, objetivo e os schemas das ferramentas (c₀ = ${nf(C0,0)} tokens no exemplo), mais o histórico. O modelo devolve texto final ou uma <b>ação</b> estruturada (nome da ferramenta e argumentos em JSON).`,
      sym:[['c_t','contexto montado no turno t'],['\\pi_\\theta','o LLM como política'],['a_t','ação: texto ou chamada de ferramenta']], ex:`c_0=${nf(C0,0).replace('.','\\,')}\\ \\text{tokens}`},
    {t:'Execution Fabric', d:'$o_t=\\mathrm{exec}(a_t)$', cap:`A ação sai do modelo e vira efeito real: uma função local pelo <b>Tool Adapter</b> (schema e permissão), uma capacidade remota por <b>MCP</b> (chamada JSON-RPC tools/call a um servidor) ou uma subtarefa delegada a um <b>subagente</b> com contexto próprio. Antes de executar, a tool policy decide se a ação é permitida.`,
      sym:[['o_t','resultado bruto da execução'],['\\mathrm{MCP}','Model Context Protocol']]},
    {t:'Observação', d:'$\\tilde o_t=\\mathrm{norm}(o_t)$', cap:`Todo resultado volta como <b>observação normalizada</b>: o bruto de ${nf(RAW,0)} tokens vira ${nf(DOBS,0)}, truncado ou resumido, com instruções injetadas removidas. Sem esse passo, um retorno longo estoura a janela e um texto malicioso vindo da ferramenta vira instrução para o modelo.`,
      sym:[['\\tilde o_t','observação limpa que entra em c_{t+1}'],['L_{obs}','teto de tokens por observação']], ex:`${RAW/1000|0}\\,000\\to ${nf(DOBS,0).replace('.','\\,')}\\ \\text{tokens}`},
    {t:'Laço e parada', d:'$\\mathrm{stop}\\iff\\mathrm{done}\\lor t\\ge T_{max}$', cap:`O <b>Loop Controller</b> não é uma etapa final, é o ciclo: observa, avalia o progresso contra o objetivo e o gate decide continuar, tentar outra via, escalar para uma pessoa ou finalizar. Cada turno soma Δ = ${nf(DELTA,0)} tokens ao contexto, então o total de entrada cresce com o <b>quadrado</b> dos turnos: ${TMAX} turnos = ${nf(cum(TMAX),0)} tokens.`,
      sym:[['T_{max}','limite de turnos'],['\\Delta','tokens acrescentados por turno'],['p','chance de concluir em um turno']], ex:`\\textstyle\\sum_{t=0}^{${TMAX-1}}(c_0+t\\Delta)=${nf(cum(TMAX),0).replace(/\./g,'\\,')}`, ms:5600},
    {t:'Trace e Audit', d:'spans do run', cap:`A observabilidade é um plano transversal: cada router, turno do modelo, ferramenta, chamada MCP, subagente e guardrail vira um <b>span</b> com início, fim, tokens, custo e erro. O audit guarda as políticas aplicadas e as evidências; o eval store guarda casos para testar regressões do agente.`,
      sym:[['\\text{span}','intervalo instrumentado de uma operação']]},
    {t:'Output Plane', d:'$y=\\mathrm{compose}(s_T)$', cap:`Só quando o gate finaliza, o <b>Output Composer</b> aplica schema, citações e formato; a output policy confere a saída; o <b>Action Dispatcher</b> entrega a resposta ou executa o efeito externo (com aprovação humana quando o efeito é irreversível). O resultado fecha o contrato do run.`,
      sym:[['y','saída final do run'],['s_T','estado ao parar']], ms:5200}
  ],
  fm:[
    {n:0, tex:'s_0=(g,\\ h,\\ B),\\quad B=(T_{max},\\,N_{tok},\\,\\$_{max},\\,\\tau_{max})', lbl:'estado inicial e orçamento'},
    {n:1, tex:'\\rho^*=\\arg\\max_{\\rho}\\,p(\\rho\\mid x),\\quad \\mathrm{allow}(a)=\\textstyle\\bigwedge_j \\mathrm{regra}_j(a)', lbl:'roteamento e política determinística'},
    {n:2, tex:'c_t=[\\,\\text{sistema};\\ \\text{skills};\\ m_t;\\ h_{<t};\\ \\tilde o_{t-1}\\,],\\quad a_t\\sim\\pi_\\theta(\\cdot\\mid c_t)', lbl:'contexto e ação do turno'},
    {n:3, tex:'o_t=\\mathrm{exec}(a_t)\\ \\text{se}\\ \\mathrm{allow}(a_t),\\quad \\mathrm{exec}\\in\\{\\mathrm{tool},\\,\\mathrm{MCP},\\,\\mathrm{subagente}\\}', lbl:'execução fora do modelo', hot:[1,3]},
    {n:4, tex:'\\tilde o_t=\\mathrm{norm}(o_t),\\quad |\\tilde o_t|\\le L_{obs}', lbl:'observação normalizada'},
    {n:5, tex:'\\mathrm{stop}_t\\iff \\mathrm{done}(s_t)\\ \\lor\\ t\\ge T_{max}\\ \\lor\\ \\textstyle\\sum_{i\\le t}n_i\\ge N_{tok}', lbl:'critério de parada'},
    {n:5, tex:'\\textstyle\\sum_{t=0}^{T-1} n^{in}_t=T\\,c_0+\\Delta\\,\\frac{T(T-1)}{2},\\qquad P(\\text{sucesso}\\le T)=1-(1-p)^T', lbl:'custo quadrático e chance de concluir (tentativas independentes)', hot:[5]},
    {n:6, tex:'\\mathrm{custo}=\\textstyle\\sum_t\\big(p_{in}\\,n^{in}_t+p_{out}\\,n^{out}_t\\big)', lbl:'o que o trace soma por span'},
    {n:7, tex:'y=\\mathrm{compose}(s_T)\\quad \\text{s.a.}\\quad \\mathrm{schema}(y)\\ \\land\\ \\mathrm{allow}_{out}(y)', lbl:'contrato de saída'}
  ],
  charts:[
    {name:'Tokens × turnos', prov:'calc', note:`<b>Cálculo exato</b> com os números ilustrativos do diagrama: contexto fixo c₀ = ${nf(C0,0)} e Δ = ${nf(DELTA,0)} tokens por turno. Sem compactação, a entrada acumulada é T·c₀ + Δ·T(T−1)/2. Com <b>compactação</b> (resumir o histórico para 12 mil tokens quando o contexto passa de 40 mil), o crescimento volta a ser quase linear. Em ${TMAX} turnos: ${nf(cum(TMAX)/1000,1)} mil contra ${nf(cumCompact(TMAX)/1000,1)} mil.`,
      fn: api => { const Ts = Array.from({length:40},(_,i)=>i+1);
        return DL.C.lines({series:[
          {name:'sem compactação', pts:Ts.map(T=>[T, cum(T)/1000]), col:DL.SER[4], w:2.4},
          {name:'com compactação', pts:Ts.map(T=>[T, cumCompact(T)/1000]), col:DL.SER[2], w:2.4},
          {name:'só o contexto fixo (T·c₀)', pts:Ts.map(T=>[T, T*C0/1000]), col:'#8a96a3', w:1.4, dash:[5,4]}],
          xmin:1, xmax:40, ymin:0, ymax:1700, xt:[1,10,20,30,40], xl:'turnos do laço (T)', yl:'tokens de entrada acumulados (mil)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil',
          marks:[{x:TMAX, label:'T_max = '+TMAX}]})(api); }},
    {name:'Sucesso × limite de turnos', prov:'calc', note:`<b>Cálculo exato</b> de 1 − (1 − p)<sup>T</sup>: chance de concluir até o turno T se cada turno tiver probabilidade p de resolver, de forma independente. É uma hipótese otimista (erros de agentes costumam se acumular), mas mostra o compromisso do orçamento: com p = 0,15, T<sub>max</sub> = ${TMAX} dá ${nf(pSucc(.15,TMAX)*100,0)}%; dobrar o limite custa bem mais que o dobro em tokens.`,
      fn: api => { const Ts = Array.from({length:30},(_,i)=>i+1), P = [.15,.3,.5];
        return DL.C.lines({series:P.map((p,i)=>({name:'p = '+nf(p,2), pts:Ts.map(T=>[T, pSucc(p,T)*100]), col:DL.SER[i], w:2.2})),
          xmin:1, xmax:30, ymin:0, ymax:100, xt:[1,5,10,15,20,25,30], xl:'limite de turnos T_max', yl:'P(sucesso)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true,
          marks:[{x:TMAX, label:'T_max = '+TMAX}]})(api); }}
  ],
  cards:{
    oque:'A arquitetura de referência do programa que envolve o LLM num sistema agêntico: planos de controle (sessão, roteamento, política, orçamento), núcleo de execução do agente (contexto, skills, memória, hooks), malha de execução (ferramentas, MCP, subagentes), laço com critério de parada, plano de saída e observabilidade transversal.',
    intuicao:'O modelo decide; o harness garante. Tudo que é determinístico (limites, permissões, formato, registro) fica fora do modelo, e tudo que vem de fora (resultados de ferramentas) é limpo antes de voltar a ele.',
    quando:'Quando a tarefa exige vários passos com ferramentas e o caminho não é conhecido de antemão. Se o caminho é fixo, um workflow é mais barato e previsível; o router existe para escolher entre os dois.',
    limite:'Erros se acumulam ao longo dos turnos, o custo cresce com o quadrado do número de turnos sem compactação, e resultados de ferramentas são uma superfície de injeção de prompt. Avaliar agentes exige casos de ponta a ponta, não só métricas por chamada.',
    custo:'Dominado pelos tokens de entrada repetidos a cada turno (contexto + histórico). Compactação, cache de prompt, observações curtas e limites de turnos são as alavancas principais; ferramentas e subagentes somam latência.'
  },
  refs:[
    {k:'paper', t:'Yao, S. et al. (2023). ReAct: Synergizing Reasoning and Acting in Language Models. ICLR 2023. arXiv:2210.03629.', u:'https://arxiv.org/abs/2210.03629'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK — overview e running agents.', u:'https://openai.github.io/openai-agents-python/'},
    {k:'soft', t:'Model Context Protocol — especificação e documentação oficial.', u:'https://modelcontextprotocol.io/'},
    {k:'read', t:'Greshake, K. et al. (2023). Not what you\'ve signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection. arXiv:2302.12173.', u:'https://arxiv.org/abs/2302.12173'}
  ],
  books:[['aieng','Agentes, ferramentas e avaliação de sistemas sobre foundation models'],['aima','Agentes racionais: percepção, ação e ambiente'],['aiagents','Agentes com ações, memória e planejamento'],['obs','Traces e spans para depurar sistemas distribuídos']],
  flow:'agentic'
});
})();
