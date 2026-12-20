/* Hook Lifecycle Architecture — hooks como interceptores determinísticos do ciclo de vida do agente. Convenção de eventos e de
   saída (exit 0 / exit 2, JSON em stdin) inspirada nos hooks do Claude Code (Anthropic, documentação oficial); a álgebra de
   decisão (allow ⊏ modify ⊏ deny), a latência sequencial × paralela e a política fail-open × fail-closed são formalização didática
   do autor. Números ILUSTRATIVOS: todos saem das constantes abaixo (latências em ms por hook, uma execução com 6 chamadas
   de ferramenta, prevalência de chamadas ruins p = 2 %). */
(function(){
const U = DL.util, nf = U.nf;
const tw = s => Math.round(7.1 * s.length + 22);
const tx = (v, d = 1) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}');
/* eventos: nome, matcher exibido, regex, hooks [nome, ms], 'veta?' */
const TOOLS = ['Read','Grep','Bash','Edit','Bash','Write'];
const RE_PRE = /^(Bash|Edit|Write)$/;
const EV = [
  {e:'SessionStart',     m:'*',                 hooks:[['load-context',18]],                              veto:false, n:1},
  {e:'UserPromptSubmit', m:'*',                 hooks:[['redact-pii',9],['add-trace-ids',2]],             veto:true,  n:1},
  {e:'PreToolUse',       m:'Bash|Edit|Write',   hooks:[['policy',4],['secret-scan',11],['approval',3]],   veto:true,  n:TOOLS.filter(t => RE_PRE.test(t)).length},
  {e:'PostToolUse',      m:'.*',                hooks:[['sanitize',6],['audit-log',2]],                   veto:false, n:TOOLS.length},
  {e:'SubagentStop',     m:'*',                 hooks:[['merge-validate',8]],                             veto:true,  n:1},
  {e:'PreCompact',       m:'*',                 hooks:[['save-state',25]],                                veto:false, n:1},
  {e:'Stop',             m:'*',                 hooks:[['schema-gate',14],['lint-gate',35]],              veto:true,  n:1}
];
EV.forEach(v => { v.seq = v.hooks.reduce((a, h) => a + h[1], 0); v.par = Math.max(...v.hooks.map(h => h[1])); v.tseq = v.n * v.seq; v.tpar = v.n * v.par; });
const TSEQ = EV.reduce((a, v) => a + v.tseq, 0), TPAR = EV.reduce((a, v) => a + v.tpar, 0);
const PRE = EV[2], POST = EV[3];
const NMATCH = PRE.n, NT = TOOLS.length;
const FIXED_SEQ = TSEQ - PRE.tseq - POST.tseq, FIXED_PAR = TPAR - PRE.tpar - POST.tpar;
const PBAD = 0.02;
const cost = (n, par) => (par ? FIXED_PAR : FIXED_SEQ) + n * ((NMATCH / NT) * (par ? PRE.par : PRE.seq) + (par ? POST.par : POST.seq));

DL.model({
  id:'hook_arch', name:'Hook Lifecycle Architecture', full:'Eventos do ciclo de vida, matchers, decisão allow/modify/deny e custo de latência dos hooks',
  year:2025, authors:'Síntese do autor sobre os hooks do Claude Code e padrões de middleware', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`Hooks são programas determinísticos que o harness dispara em eventos fixos do ciclo de vida (SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, SubagentStop, PreCompact, Stop). Cada hook recebe um payload JSON, devolve allow, modify ou deny, e soma latência ao caminho crítico: no exemplo, ${NT} chamadas de ferramenta custam ${nf(TSEQ,0)} ms de hooks em série, ou ${nf(TPAR,0)} ms em paralelo.`,
  diaTitle:'evento → matcher → payload JSON (stdin) → decisão agregada (allow ⊏ modify ⊏ deny) → exit code → latência somada',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    let g = '';
    /* 1 · ciclo de vida */
    g += D.plate({x:18,y:18,w:924,h:128,label:'CICLO DE VIDA · 7 EVENTOS',tw:tw('CICLO DE VIDA · 7 EVENTOS'),s:0,n:0,hot:[0]});
    const bw = 106, gp = 22, x0 = 34;
    EV.forEach((v,i)=>{ const x = x0 + i*(bw+gp);
      g += D.box({x,y:40,w:bw,h:42,t:v.e,sub:v.veto?'pode vetar':'só reage',s:0,n:0,badge:false,fs:10,fs2:9.5,c:v.veto?'':'ghost'});
      if (i<EV.length-1) g += D.edge([[x+bw,61],[x+bw+gp,61]],{s:0,n:0,flow:false});
      g += T(x+bw/2,104,`${v.n} disparo${v.n>1?'s':''}`,0,{a:'middle',size:9.5}) + T(x+bw/2,119,`${v.hooks.length} hook${v.hooks.length>1?'s':''}`,0,{a:'middle',size:9.5}) + T(x+bw/2,134,`${v.seq} ms / disparo`,0,{a:'middle',size:9.5,c:'tmb'}); });
    g += Bd(18,18,0);
    /* 2 · matcher */
    g += D.plate({x:18,y:162,w:300,h:176,label:'MATCHER',tw:tw('MATCHER'),s:1,n:1,hot:[1]});
    g += T(30,190,`PreToolUse: matcher = "${PRE.m}"`,1,{c:'tmb',size:10.5});
    TOOLS.forEach((t,i)=>{ const x = 30 + (i%3)*94, y = 202 + Math.floor(i/3)*30, on = RE_PRE.test(t);
      g += rc(x,y,86,22,1,'var(--bc)',on?.28:.07) + T(x+8,y+15,t,1,{size:10.5,c:on?'tmb':'t2'}) + T(x+78,y+15,on?'✓':'–',1,{a:'end',size:11,c:on?'tmb':'t2'}); });
    g += T(30,278,`casam ${NMATCH} de ${NT} chamadas: dispara ${NMATCH}×`,1,{size:10.5,c:'tmb'});
    g += T(30,296,`PostToolUse usa "${POST.m}": dispara ${POST.n} de ${NT}`,1,{size:10});
    g += T(30,314,'sem casar, o hook nem inicia (custo 0)',1,{size:10,c:'t2'});
    g += Bd(18,162,1);
    /* 3 · payload */
    g += D.plate({x:336,y:162,w:300,h:176,label:'PAYLOAD · STDIN JSON',tw:tw('PAYLOAD · STDIN JSON'),s:2,n:2,hot:[2]});
    g += `<g ${D.dat({s:2,n:2,hot:[2]})}><rect x="348" y="178" width="276" height="100" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/>`
       + ['{ "session_id": "a1f3c0",','  "hook_event_name": "PreToolUse",','  "tool_name": "Bash",','  "tool_input": { "command":','     "rm -rf build/" },','  "tool_use_id": "toolu_01x" }'].map((s,i)=>`<text class="tm" x="356" y="${195+i*15}" style="font-size:9.5px">${s}</text>`).join('') + '</g>';
    g += T(348,298,'hook = processo externo: lê o JSON no stdin',2,{size:10});
    g += T(348,314,'e responde por stdout + exit code',2,{size:10});
    g += D.edge([[318,250],[336,250]],{s:2,n:2,flow:false,label:'',lx:327,ly:244});
    g += Bd(336,162,2);
    /* 4 · decisão */
    g += D.plate({x:654,y:162,w:288,h:176,label:'DECISÃO AGREGADA',tw:tw('DECISÃO AGREGADA'),s:3,n:3,hot:[3]});
    [['policy','allow',0],['secret-scan','allow',0],['approval','deny',1]].forEach(([h,d,bad],i)=>{ const y = 190 + i*17;
      g += T(668,y,h,3,{size:10.5}) + rc(780,y-11,70,15,3,'var(--bc)',bad?.55:.14) + T(815,y,d,3,{a:'middle',size:10.5,c:bad?'tmb':'t2'}); });
    g += T(668,248,'allow  ⊏  modify  ⊏  deny   →   deny',3,{size:10.5,c:'tmb'});
    g += `<g ${D.dat({s:3,n:3,hot:[3]})}><rect x="666" y="258" width="264" height="52" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/>`
       + ['{ "decision": "deny",','  "reason": "rm -rf sem aprovação" }'].map((s,i)=>`<text class="tm" x="674" y="${275+i*15}" style="font-size:9.5px">${s}</text>`).join('') + '</g>';
    g += T(668,328,'exit 2 → a chamada não executa',3,{size:10});
    g += D.edge([[636,250],[654,250]],{s:3,n:3,flow:false});
    g += Bd(654,162,3);
    /* 5 · latência */
    g += D.plate({x:18,y:354,w:460,h:212,label:`LATÊNCIA · PreToolUse (${PRE.hooks.length} hooks)`,tw:tw(`LATÊNCIA · PreToolUse (${PRE.hooks.length} hooks)`),s:4,n:4,hot:[4]});
    const kx = 14, bx = 140;
    const sect = (y0,title,par)=>{ let s = T(30,y0,title,4,{c:'tmb',size:10.5}), t = 0;
      PRE.hooks.forEach(([h,l],i)=>{ const y = y0 + 10 + i*17, st = par ? 0 : t;
        s += T(30,y+10,h,4,{size:10}) + rc(bx+st*kx,y,l*kx,12,4,'var(--bc)',.3+.2*i) + T(bx+(st+l)*kx+5,y+10,`${l} ms`,4,{size:9.5,c:'t2'}); t += l; });
      return s; };
    g += sect(380,'em série:  L = Σ ℓ',false) + T(30,455,`L = ${PRE.hooks.map(h=>h[1]).join(' + ')} = ${PRE.seq} ms`,4,{size:10.5,c:'tmb'});
    g += sect(474,'em paralelo:  L = max ℓ',true) + T(30,549,`L = máx = ${PRE.par} ms (mas decisões só valem no fim)`,4,{size:10.5,c:'tmb'});
    g += Bd(18,354,4);
    /* 6 · tabela de eventos */
    g += D.plate({x:496,y:354,w:446,h:130,label:'EVENTOS × CUSTO POR EXECUÇÃO',tw:tw('EVENTOS × CUSTO POR EXECUÇÃO'),s:5,n:5,hot:[5]});
    g += T(508,378,'evento',5,{size:9.5,c:'tmb'}) + T(660,378,'disp.',5,{a:'end',size:9.5,c:'tmb'}) + T(712,378,'ℓ seq',5,{a:'end',size:9.5,c:'tmb'}) + T(772,378,'total',5,{a:'end',size:9.5,c:'tmb'});
    const ks = 140 / Math.max(...EV.map(v=>v.tseq));
    EV.forEach((v,i)=>{ const y = 391 + i*12.4;
      g += T(508,y,v.e,5,{size:9.5,c:'t1'}) + T(660,y,`× ${v.n}`,5,{a:'end',size:9.5}) + T(712,y,`${v.seq} ms`,5,{a:'end',size:9.5}) + T(772,y,`${v.tseq} ms`,5,{a:'end',size:9.5,c:'tmb'}) + rc(782,y-8,v.tseq*ks,8,5,'var(--bc)',.75); });
    g += T(508,391+7*12.4,`Σ série ${nf(TSEQ,0)} ms   ·   Σ paralelo ${nf(TPAR,0)} ms`,5,{size:9.5,c:'tmb'});
    g += Bd(496,354,5);
    /* 7 · saída e falhas */
    g += D.plate({x:496,y:498,w:446,h:68,label:'EXIT CODE E FALHA',tw:tw('EXIT CODE E FALHA'),s:6,n:6,hot:[6]});
    g += T(508,523,'exit 0 → segue (stdout vira contexto para o modelo)',6,{size:10});
    g += T(508,538,'exit 2 → bloqueia; stderr volta ao modelo como motivo',6,{size:10});
    g += T(508,553,'outro código ou timeout → erro não bloqueante (fail-open)',6,{size:10,c:'tmb'});
    g += Bd(496,498,6);
    return g;
  },
  steps:[
    {t:'Eventos do ciclo de vida', d:'$\\mathcal E=\\{e_1,\\dots,e_7\\}$', cap:`O <b>hook</b> é um ponto de interceptação em um evento fixo do ciclo de vida: <b>SessionStart</b>, <b>UserPromptSubmit</b>, <b>PreToolUse</b>, <b>PostToolUse</b>, <b>SubagentStop</b>, <b>PreCompact</b> e <b>Stop</b>. Eventos que podem vetar (UserPromptSubmit, PreToolUse, SubagentStop, Stop) funcionam como portões; os demais só reagem. Diferente do modelo, o hook é código determinístico.`,
      sym:[['e','evento do ciclo de vida'],['H_e','lista ordenada de hooks registrados em e']], ex:`\\textstyle\\sum_e n_e=${EV.reduce((a,v)=>a+v.n,0)}\\ \\text{disparos}`},
    {t:'Matcher', d:'$\\mathrm{regex}(m)\\ \\text{casa com a ferramenta}$', cap:`Em PreToolUse e PostToolUse o hook declara um <b>matcher</b> (expressão regular sobre o nome da ferramenta). No exemplo, "${PRE.m}" casa com ${NMATCH} das ${NT} chamadas (Read e Grep passam sem custo), enquanto PostToolUse com "${POST.m}" dispara ${POST.n} vezes. O matcher é o primeiro filtro de custo.`,
      sym:[['m','padrão (regex) do hook'],['n_e','número de disparos do evento na execução']], ex:`n_{\\text{Pre}}=${NMATCH}\\ \\text{de}\\ ${NT}`},
    {t:'Payload JSON', d:'$x=(\\text{sessão},e,\\text{tool},\\text{input})$', cap:`O harness serializa o evento em <b>JSON</b> e o entrega no <b>stdin</b> do hook: identificador da sessão, nome do evento, ferramenta, argumentos (<code>tool_input</code>) e o <code>tool_use_id</code> que correlaciona com o trace. O hook é um processo separado, em qualquer linguagem; só o contrato JSON importa.`,
      sym:[['x','payload de entrada do hook'],['\\texttt{tool\\_use\\_id}','chave de correlação com spans']]},
    {t:'Decisão agregada', d:'$d=\\bigsqcup_i d_i$', cap:`Cada hook devolve <b>allow</b>, <b>modify</b> (reescreve a entrada, por exemplo mascarando um segredo) ou <b>deny</b>. A decisão final é o supremo no reticulado allow ⊏ modify ⊏ deny: um único deny vence. No exemplo, policy e secret-scan liberam, mas o hook approval nega o <code>rm -rf</code>, e o resultado é deny com motivo devolvido ao modelo.`,
      sym:[['d_i','decisão do hook i'],['\\sqcup','supremo: o mais restritivo vence'],['f_i','transformação aplicada por um hook modify']], ex:'d=\\max(\\mathrm{allow},\\mathrm{allow},\\mathrm{deny})=\\mathrm{deny}'},
    {t:'Latência somada', d:'$L^{seq}=\\sum\\ell_i,\\ L^{par}=\\max\\ell_i$', cap:`Hooks de PreToolUse rodam no caminho crítico. Em série a latência é a soma (${PRE.hooks.map(h=>h[1]).join(' + ')} = ${PRE.seq} ms); em paralelo vale o mais lento (${PRE.par} ms), com o custo de que as decisões só valem quando todos terminam e modificações concorrentes precisam de regra de composição.`,
      sym:[['\\ell_i','latência do hook i (ms)'],['L','latência do evento']], ex:`L^{seq}=${PRE.seq}\\ \\text{ms},\\ L^{par}=${PRE.par}\\ \\text{ms}`},
    {t:'Custo por execução', d:'$T=\\sum_e n_e\\,L_e$', cap:`O custo de uma execução é a soma, sobre os eventos, de disparos vezes latência: ${nf(TSEQ,0)} ms em série e ${nf(TPAR,0)} ms em paralelo para ${NT} chamadas de ferramenta. O Stop concentra ${EV[6].seq} ms em um único disparo (lint-gate); PreToolUse e PostToolUse crescem linearmente com o número de chamadas.`,
      sym:[['n_e','disparos do evento e'],['L_e','latência por disparo']], ex:`T=${nf(TSEQ,0)}\\ \\text{ms}`},
    {t:'Exit code e falha', d:'$P(\\text{inseguro passa})=f\\,p$', cap:`Contrato de saída: <b>exit 0</b> segue, <b>exit 2</b> bloqueia (e o stderr vira motivo), outros códigos ou <b>timeout</b> são erros não bloqueantes. Isso é <b>fail-open</b>: se o hook de segurança quebra com probabilidade f, uma fração f das chamadas ruins (p = ${nf(PBAD*100,0)} %) passa sem checagem. O contrário, <b>fail-closed</b>, bloqueia ${nf(PBAD>0?100*(1-PBAD):0,0)} % das chamadas boas que caem na falha.`,
      sym:[['f','probabilidade de falha/timeout do hook'],['p','prevalência de chamadas ruins']], ex:`f=5\\,\\%\\Rightarrow ${tx(1000*0.05*PBAD,0)}\\ \\text{inseguras por mil}`}
  ],
  fm:[
    {n:0, tex:'\\mathcal E=\\{e_{\\text{Start}},e_{\\text{Prompt}},e_{\\text{Pre}},e_{\\text{Post}},e_{\\text{Sub}},e_{\\text{Compact}},e_{\\text{Stop}}\\}', lbl:'eventos'},
    {n:1, tex:'h_i\\ \\text{dispara em }(e,\\text{tool})\\iff \\mathrm{regex}(m_i)\\ \\text{casa com tool}', lbl:'matcher'},
    {n:2, tex:'x=(\\text{session\\_id},\\,e,\\,\\text{tool\\_name},\\,\\text{tool\\_input},\\,\\text{tool\\_use\\_id})\\ \\xrightarrow{\\text{stdin}}\\ h_i', lbl:'payload'},
    {n:3, tex:'d=\\bigsqcup_{i}d_i,\\quad \\mathrm{allow}\\sqsubset\\mathrm{modify}\\sqsubset\\mathrm{deny},\\qquad a\'=f_k\\circ\\cdots\\circ f_1(a)', lbl:'decisão e composição das modificações', hot:[3]},
    {n:4, tex:'L_e^{seq}=\\textstyle\\sum_i\\ell_i,\\qquad L_e^{par}=\\max_i\\ell_i', lbl:'latência por evento'},
    {n:5, tex:'T_{hooks}=\\textstyle\\sum_{e}n_e\\,L_e', lbl:'custo por execução'},
    {n:6, tex:'P_{\\text{open}}(\\text{ruim passa})=f\\,p', lbl:'fail-open: chamada ruim passa sem checagem'},
    {n:6, tex:'P_{\\text{closed}}(\\text{bloqueio indevido})=f\\,(1-p)', lbl:'fail-closed: chamada boa é bloqueada'}
  ],
  charts:[
    {name:'Latência por evento', prov:'calc', note:`<b>Cálculo exato</b> com as latências por hook do exemplo. Em série, a latência por disparo é a soma; em paralelo, o máximo. O Stop domina (${EV[6].seq} ms em série, ${EV[6].par} ms em paralelo) por causa do lint-gate de ${EV[6].hooks[1][1]} ms; já PreToolUse cai de ${PRE.seq} para ${PRE.par} ms.`,
      fn: api => DL.C.bars({cats:EV.map(v=>v.e), series:[{name:'em série', vals:EV.map(v=>v.seq), col:DL.SER[4]},{name:'em paralelo', vals:EV.map(v=>v.par), col:DL.SER[2]}], dec:0, unit:' ms', max:58, labelAll:true, catHead:'Evento'})(api)},
    {name:'Overhead × chamadas', prov:'calc', note:`<b>Cálculo exato</b> de T(n) = eventos fixos + n·(fração casada de PreToolUse·L + L<sub>Post</sub>). A fração casada é ${NMATCH}/${NT}. Para n = ${NT}: ${nf(cost(NT,false),0)} ms em série (confere com o total da tabela) e ${nf(cost(NT,true),0)} ms em paralelo; a cada chamada extra o custo cresce ${nf(cost(NT+1,false)-cost(NT,false),1)} ms (série) ou ${nf(cost(NT+1,true)-cost(NT,true),1)} ms (paralelo).`,
      fn: api => { const Ns = Array.from({length:30},(_,i)=>i+1);
        return DL.C.lines({series:[{name:'em série', pts:Ns.map(n=>[n,cost(n,false)]), col:DL.SER[4], w:2.4},{name:'em paralelo', pts:Ns.map(n=>[n,cost(n,true)]), col:DL.SER[2], w:2.4}],
          xmin:1, xmax:30, ymin:0, ymax:Math.ceil(cost(30,false)/100)*100, xt:[1,5,10,15,20,25,30], xl:'chamadas de ferramenta na execução (n)', yl:'latência total dos hooks (ms)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)+' ms',
          marks:[{x:NT, label:'exemplo: n = '+NT}]})(api); }},
    {name:'Fail-open × fail-closed', prov:'calc', note:`<b>Cálculo exato</b> por mil chamadas, com prevalência de chamadas ruins p = ${nf(PBAD*100,0)} %. Fail-open deixa passar f·p·1000 chamadas ruins; fail-closed bloqueia f·(1−p)·1000 chamadas boas. Com f = 5 %: ${nf(1000*.05*PBAD,0)} inseguras contra ${nf(1000*.05*(1-PBAD),0)} bloqueios indevidos. A escolha depende do custo de cada erro, não da taxa de falha.`,
      fn: api => { const Fs = Array.from({length:21},(_,i)=>i*0.5);
        return DL.C.lines({series:[{name:'fail-open: ruins que passam', pts:Fs.map(f=>[f,1000*f/100*PBAD]), col:DL.SER[4], w:2.4},{name:'fail-closed: boas bloqueadas', pts:Fs.map(f=>[f,1000*f/100*(1-PBAD)]), col:DL.SER[2], w:2.4}],
          xmin:0, xmax:10, ymin:0, ymax:100, xt:[0,2,4,6,8,10], xl:'taxa de falha do hook f (%)', yl:'por mil chamadas', xf:v=>nf(v,0)+'%', yf:v=>nf(v,0), tf:v=>nf(v,1)})(api); }}
  ],
  cards:{
    oque:'Pontos de interceptação determinísticos no ciclo de vida do agente: código externo disparado em eventos fixos (início de sessão, prompt, antes e depois de cada ferramenta, fim de subagente, compactação, parada), que recebe um payload JSON e devolve allow, modify ou deny.',
    intuicao:'Instruções no prompt são pedidos; hooks são leis. O que não pode falhar (bloquear rm -rf, mascarar segredo, validar o schema antes de responder) sai do modelo e vai para código que sempre roda.',
    quando:'Quando uma regra tem de valer em 100 % das execuções: política de ferramentas, auditoria, redação de PII, gates de qualidade no Stop. Para preferências flexíveis, instrução ou skill é mais barato.',
    limite:'Hooks somam latência no caminho crítico, podem se contradizer, e um hook que quebra vira brecha (fail-open) ou indisponibilidade (fail-closed). Hooks que modificam entrada precisam de regra de composição e de testes próprios.',
    custo:`Latência: ${nf(TSEQ,0)} ms por execução do exemplo em série (${nf(TPAR,0)} ms em paralelo); sem tokens extras, exceto o stderr devolvido ao modelo quando há deny. Manutenção: cada hook é código a testar, versionar e observar.`
  },
  refs:[
    {k:'soft', t:'Anthropic. Claude Code — Hooks reference (eventos, payload JSON, exit codes).', u:'https://docs.claude.com/en/docs/claude-code/hooks'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'paper', t:'Greshake, K. et al. (2023). Not what you\'ve signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection. arXiv:2302.12173.', u:'https://arxiv.org/abs/2302.12173'},
    {k:'soft', t:'Model Context Protocol — especificação e documentação oficial.', u:'https://modelcontextprotocol.io/'}
  ],
  books:[['aieng','Agentes, ferramentas e avaliação de sistemas sobre foundation models'],['releaseit','Padrões de estabilidade: timeouts, circuit breakers e fail-fast'],['agentsapps','Projeto de agentes com guardrails e controle de ferramentas']],
  flow:'hook_arch'
});
})();
