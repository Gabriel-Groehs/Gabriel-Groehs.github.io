/* Tool Execution Architecture — uso de ferramentas (function calling) com validação, autorização, execução resiliente e observação.
   Base: Schick et al. (2023) Toolformer (arXiv:2302.04761; critério de utilidade da chamada L⁻ − L⁺ ≥ τ_f), JSON Schema (validação de
   argumentos), padrões de function tools do OpenAI Agents SDK e do MCP, e o padrão timeout/retry com backoff exponencial e jitter
   (AWS Builders' Library; circuit breaker em Nygard, "Release It!"). Fórmulas de retry: P(sucesso) = 1 − p^(k+1) e latência esperada
   E[L] = Σ_j p^j · (b_j + (1−p)·s + p·T). Números do exemplo (ms, taxas, pontuações) são ILUSTRATIVOS e saem das constantes abaixo. */
(function(){
const U = DL.util, nf = U.nf;
const TO = 800, SOK = 250, B0 = 200, PF = .3, QX = .5, KMAX = 3, CBF = 5, CBS = 30, RAW = 9000, OBS = 1500, AMAX = 365, ABAD = 400;
const bj = j => B0 * Math.pow(2, j - 1);                                     // espera antes da tentativa j (j ≥ 1)
const psucc = (p, k) => 1 - Math.pow(p, k + 1);
const elat = (p, k) => { let e = 0; for (let j = 0; j <= k; j++) e += Math.pow(p, j) * ((j ? bj(j) : 0) + (1 - p) * SOK + p * TO); return e; };
const wlat = k => { let e = (k + 1) * TO; for (let j = 1; j <= k; j++) e += bj(j); return e; };
const eexec = (p, k, q) => { let e = 0; for (let j = 0; j <= k; j++) e += Math.pow(p, j) * ((1 - p) + p * q); return e; };
const TL = TO + B0 + TO + 2 * B0 + SOK;                                      // cenário do diagrama: 2 timeouts e sucesso na 3ª
const REG = [['consultar_limite','leitura',.91],['buscar_contratos','leitura',.34],['registrar_parecer','escrita',.22],['bloquear_conta','irreversível',.09]];
const td = (v,d) => nf(v,d).replace(',','{,}'), tt = v => nf(v,0).replace(/\./g,'\\,');
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'tool_arch', name:'Tool Execution Architecture', full:'Registro, schema, validação, permissão, envelope, timeout e retry, normalização e auditoria de uma chamada de ferramenta',
  year:2023, authors:'Síntese do autor sobre Toolformer (Schick et al.), JSON Schema, OpenAI Agents SDK e MCP', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`Uma chamada de ferramenta atravessa oito camadas determinísticas entre o texto do modelo e o efeito no mundo: registro, schema, validação, permissão, envelope, execução com timeout e retry, normalização e auditoria. No exemplo, duas falhas por timeout e um sucesso levam ${nf(TL,0)} ms; com taxa de falha ${nf(PF*100,0)} % por tentativa, ${KMAX} retries sobem a chance de sucesso a ${nf(psucc(PF,KMAX)*100,1)} %.`,
  diaTitle:'intenção → registro e seleção → schema e chamada → validação → efeito e permissão → envelope → timeout e retry → parse e normalização → auditoria',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:9.5},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const pl = (x,y,w,h,label,n)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]}) + Bd(x,y,n);
    const dash = (x,y,w,h,n)=>`<g ${D.dat({s:n,n,hot:[n]})}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    let g = '';
    /* 1 · registro e seleção */
    g += pl(18,18,270,196,'REGISTRY & SELECTOR',0);
    g += T(30,46,'tool',0,{c:'tmb'}) + T(136,46,'risco',0,{c:'tmb'}) + T(214,46,'sim.',0,{c:'tmb'});
    REG.forEach(([nm,rk,s],i)=>{ const y = 66 + i * 20, on = i === 0;
      g += T(30,y,nm,0,{c:on?'tmb':'t1'}) + T(136,y,rk,0,{c:on?'tmb':'t1'}) + rc(214,y-8,s*34,8,0,'var(--bc)',on?.9:.35) + T(214+s*34+4,y,nf(s,2),0,{c:'t1',size:9.5}); });
    g += T(30,160,'intenção: “qual o limite do C-118?”',0,{c:'t1'}) + T(30,174,'sim = cos(e(intenção), e(descrição))',0,{c:'t2'}) + T(30,188,'registry: nome · schema · risco · dono',0,{c:'t2'});
    /* 2 · schema + chamada */
    g += pl(300,18,360,196,'JSON SCHEMA & CALL',1);
    g += dash(312,44,336,118,1);
    [[0,'{ "name": "consultar_limite",'],[1,'"input_schema": {"type": "object",'],[2,'"properties": {'],[3,'"cliente_id": {"type": "string",'],[4,'"pattern": "^C-[0-9]{3}$"},'],[3,'"moeda": {"enum": ["BRL","USD"]},'],[3,'"janela_dias": {"type":"integer","maximum":'+AMAX+'}},'],[2,'"required": ["cliente_id","moeda"],'],[2,'"additionalProperties": false } }']].forEach(([ind,l],i)=>{ g += T(320+ind*9,58+i*12.5,l,1,{c:'tm'}); });
    g += T(312,176,'chamada gerada pelo modelo (texto estruturado)',1,{c:'tmb'}) + T(312,189,'{"name":"consultar_limite","arguments":',1,{c:'tm'}) + T(324,202,'{"cliente_id":"C-118","moeda":"BRL"}}',1,{c:'tm'});
    g += D.edge([[288,116],[300,116]],{s:1,n:1,flow:false});
    /* 3 · validação */
    g += pl(672,18,270,196,'ARGUMENT VALIDATION',2);
    g += T(684,46,'campo',2,{c:'tmb'}) + T(752,46,'valor',2,{c:'tmb'}) + T(806,46,'regra',2,{c:'tmb'}) + T(878,46,'resultado',2,{c:'tmb'});
    [['cliente_id','"C-118"','pattern','ok'],['moeda','"BRL"','enum','ok'],['janela_dias',String(ABAD),'max '+AMAX,'falha']].forEach((r,i)=>{ const y = 66 + i * 18, bad = i === 2;
      g += T(684,y,r[0],2,{c:'t1'}) + T(752,y,r[1],2,{c:'t1'}) + T(806,y,r[2],2,{c:'t1'}) + T(878,y,r[3],2,{c:bad?'tmb':'t2'}); });
    g += T(684,134,'falha → erro estruturado ao modelo:',2,{c:'tmb'}) + T(684,148,`{"error": "janela_dias ≤ ${AMAX}"}`,2,{c:'tm'}) + T(684,166,'o modelo corrige e chama de novo',2,{c:'t1'}) + T(684,180,'antes da rede: falha barata, zero efeito',2,{c:'t2'});
    g += D.edge([[660,116],[672,116]],{s:2,n:2,flow:false});
    /* 4 · efeito e permissão */
    g += pl(18,226,270,168,'SIDE EFFECT & PERMISSION',3);
    g += T(30,254,'classe',3,{c:'tmb'}) + T(112,254,'política',3,{c:'tmb'});
    [['leitura','escopo; sem aprovação'],['escrita','escopo + idempotency key'],['irreversível','escopo + aprovação humana']].forEach((r,i)=>{ const y = 272 + i * 18; g += T(30,y,r[0],3,{c:i===0?'tmb':'t1'}) + T(112,y,r[1],3,{c:i===0?'tmb':'t1'}); });
    g += T(30,338,'identidade: analista@risco',3,{c:'t1'}) + T(30,352,'scopes: [credito:read]',3,{c:'t1'}) + T(30,366,'RBAC: exige credito:read, permitido',3,{c:'tmb'}) + T(30,380,'default: negar o que não foi concedido',3,{c:'t2'});
    /* 5 · envelope */
    g += pl(300,226,300,168,'EXECUTION ENVELOPE',4);
    g += dash(312,250,276,92,4);
    ['{ "tool": "consultar_limite",','"args": {"cliente_id": "C-118"},','"identity": "analista@risco",','"idem_key": "run42-t3-a1f9",','"deadline_ms": '+TO+',','"policies": ["P-02", "P-07"] }'].forEach((l,i)=>{ g += T(i?330:322,266+i*14,l,4,{c:'tm'}); });
    g += T(312,360,'congelado: o que foi aprovado é o que roda',4,{c:'tmb'}) + T(312,374,'dry-run simula a escrita, sem efeito',4,{c:'t2'});
    g += D.edge([[288,310],[300,310]],{s:4,n:4,flow:false});
    /* 6 · timeout e retry */
    g += pl(612,226,330,168,'TIMEOUT & RETRY',5);
    const x0 = 686, k = .092;
    const AT = [['tent. 1',0,TO,0,'timeout'],['espera',TO,TO+B0,1,`espera ${B0} ms`],['tent. 2',TO+B0,TO+B0+TO,0,'timeout'],['espera',TO+B0+TO,TO+B0+TO+2*B0,1,`espera ${2*B0} ms`],['tent. 3',TL-SOK,TL,2,`ok ${SOK} ms`]];
    AT.forEach(([nm,a,b,ty,lb],i)=>{ const y = 248 + i * 19, w = (b-a)*k;
      g += T(624,y+9,nm,5,{c:'t1'}) + rc(x0+a*k,y,w,12,5,ty===0?'#b9c3ce':'var(--bc)',ty===2?.9:ty===1?.3:.8);
      if (ty===0) g += T(x0+a*k+5,y+9,lb,5,{c:'t1',size:9.5}); else if (ty===1) g += (i===1 ? T(x0+b*k+4,y+9,lb,5,{c:'t2'}) : T(x0+a*k-4,y+9,lb,5,{c:'t2',a:'end'})); else g += T(x0+a*k-4,y+9,lb,5,{c:'tmb',a:'end'}); });
    g += T(624,358,`total ${nf(TL,0)} ms: 2 timeouts e sucesso`,5,{c:'tmb'}) + T(624,372,`disjuntor abre após ${CBF} falhas; meia-abertura em ${CBS} s`,5,{c:'t2'});
    g += D.edge([[600,310],[612,310]],{s:5,n:5,flow:false});
    /* 7 · parse e normalização */
    g += pl(18,406,456,156,'RESULT PARSER & NORMALIZER',6);
    const kb = 170 / RAW;
    g += T(30,436,`bruto ${nf(RAW,0)} tok`,6,{c:'t1'}) + rc(30,442,RAW*kb,10,6,'#b9c3ce',.85) + T(30,472,`normalizado ${nf(OBS,0)} tok`,6,{c:'tmb'}) + rc(30,478,OBS*kb,10,6,'var(--bc)',.9);
    g += T(30,508,'parse → separa sucesso de erro',6,{c:'t1'}) + T(30,522,'trunca no teto L_obs, remove instruções',6,{c:'t2'}) + T(30,536,'injetadas e estrutura o retorno',6,{c:'t2'});
    g += T(214,434,'resposta',6,{c:'tmb'}) + T(306,434,'tipo',6,{c:'tmb'}) + T(392,434,'ação',6,{c:'tmb'});
    [['400 args inválidos','não retentável','devolve'],['401 / 403','não retentável','nega'],['429 / 503 / timeout','retentável','backoff'],['200 + conteúdo','sucesso','normaliza']].forEach((r,i)=>{ const y = 454 + i * 20; g += T(214,y,r[0],6,{c:'t1'}) + T(306,y,r[1],6,{c:i===2?'tmb':'t1'}) + T(392,y,r[2],6,{c:'t1'}); });
    g += T(214,540,'só o que é retentável gasta retry',6,{c:'t2'});
    g += D.edge([[474,484],[486,484]],{s:6,n:6,flow:false});
    /* 8 · auditoria + estado */
    g += pl(486,406,456,156,'AUDIT SPAN & STATE',7);
    g += T(498,436,'span de auditoria',7,{c:'tmb'}) + dash(498,442,222,72,7);
    ['{"span": "tool:consultar_limite",',`"dur_ms": ${TL}, "attempts": 3,`,'"outcome": "ok", "user": "analista",','"corr_id": "r42-t3"}'].forEach((l,i)=>{ g += T(i?508:506,458+i*14,l,7,{c:'tm'}); });
    g += T(732,436,'tool_result (ao modelo)',7,{c:'tmb'}) + dash(732,442,198,72,7);
    ['{"role": "tool",','"tool_call_id": "call_7",','"content": {"limite_brl":','1200000, "moeda": "BRL"}}'].forEach((l,i)=>{ g += T(i===3?752:742,458+i*14,l,7,{c:'tm'}); });
    g += T(498,534,'estado: c_t+1 = c_t ⊕ a_t ⊕ Õ_t  e o laço decide o próximo turno',7,{c:'t1'}) + T(498,548,'o audit guarda quem, o quê, quanto tempo e com qual resultado',7,{c:'t2'});
    return g;
  },
  steps:[
    {t:'Intenção e registro', d:'$i^*=\\arg\\max_i\\cos(e(x),e(d_i))$', cap:`O modelo expressa uma <b>intenção</b> de ação: consultar, calcular ou alterar algo fora dele. O <b>Tool Registry</b> descreve cada capacidade (nome, schema, risco, dono) e o <b>selector</b> compara a intenção com as descrições. No exemplo, <b>consultar_limite</b> tem similaridade ${nf(REG[0][2],2)}; a ferramenta irreversível, ${nf(REG[3][2],2)}. A ideia de o modelo decidir <i>quando</i> chamar uma API vem do <b>Toolformer</b>, que mantém uma chamada só se ela reduz a perda dos tokens seguintes.`,
      sym:[['d_i','descrição da ferramenta i'],['e(\\cdot)','embedding do texto'],['\\tau_f','limiar de utilidade da chamada (Toolformer)']], ex:`\\cos(e(x),e(d_1))=${td(REG[0][2],2)}`},
    {t:'Schema e chamada', d:'$a_t=(f,\\,x),\\ \\ x\\in L(S_f)$', cap:`Cada ferramenta publica um <b>JSON Schema</b> de entrada: tipos, <code>pattern</code>, <code>enum</code>, limites, campos obrigatórios e <code>additionalProperties: false</code>. O modelo gera a chamada como texto estruturado (nome e <i>arguments</i>). Escolher a ferramenta e montar os argumentos são decisões distintas: acertar uma não garante a outra.`,
      sym:[['f','ferramenta escolhida'],['x','argumentos gerados'],['S_f','schema de entrada de f'],['L(S_f)','conjunto de objetos que o schema aceita']]},
    {t:'Validação', d:'$\\mathrm{ok}(x)=\\bigwedge_k C_k(x_k)\\ \\land\\ R\\subseteq\\mathrm{keys}(x)$', cap:`O <b>Schema Validator</b> confere cada campo contra o schema <i>antes</i> de qualquer rede. No exemplo, <code>janela_dias = ${ABAD}</code> viola o máximo de ${AMAX}: a chamada é recusada com um erro estruturado, o modelo corrige e tenta de novo. Falhar aqui custa uns poucos tokens e nenhum efeito colateral.`,
      sym:[['C_k','restrição do campo k (tipo, padrão, intervalo)'],['R','conjunto de campos obrigatórios']], ex:`${ABAD}>${AMAX}\\ \\Rightarrow\\ \\mathrm{ok}(x)=\\text{falso}`},
    {t:'Efeito e permissão', d:'$\\mathrm{allow}=\\mathrm{scopes}(u)\\supseteq\\mathrm{req}(f)\\ \\land\\ \\mathrm{aprov}$', cap:`O <b>Side-Effect Classifier</b> marca a ferramenta como <b>leitura</b>, <b>escrita</b> ou <b>irreversível</b>, e isso decide a política: leitura exige só escopo; escrita exige escopo e <i>idempotency key</i>; ação irreversível exige também <b>aprovação humana</b>. A permissão é do usuário (RBAC, escopos), não do modelo: intenção não é autorização.`,
      sym:[['u','identidade do usuário ou serviço'],['\\mathrm{req}(f)','escopos exigidos por f'],['\\mathrm{aprov}','aprovação humana, exigida nas irreversíveis']]},
    {t:'Envelope de execução', d:'$e=(f,x,u,\\kappa,\\tau)$', cap:`Aprovada, a chamada vira um <b>envelope imutável</b>: ferramenta, argumentos, identidade, <b>idempotency key</b> κ, prazo τ e as políticas aplicadas. O que foi aprovado é exatamente o que executa. Quando a ferramenta suporta, um <i>dry-run</i> simula a escrita antes; a chave κ torna o retry seguro porque o servidor executa no máximo uma vez por κ.`,
      sym:[['\\kappa','chave de idempotência'],['\\tau','prazo (deadline) da chamada'],['e','envelope congelado']]},
    {t:'Timeout e retry', d:'$b_j=b_0\\,2^{\\,j-1}$', cap:`O executor impõe <b>timeout</b> de ${TO} ms por tentativa e, nas falhas retentáveis, espera com <b>backoff exponencial</b> (${B0} ms, ${2*B0} ms, …; com <i>jitter</i> na prática). No exemplo, duas tentativas estouram o prazo e a terceira responde em ${SOK} ms: <b>${nf(TL,0)} ms</b> no total. Um <b>circuit breaker</b> abre após ${CBF} falhas seguidas para não derrubar um serviço que já está mal.`,
      sym:[['T','timeout por tentativa'],['b_j','espera antes da tentativa j'],['p','probabilidade de falha transitória'],['k','número de retries']], ex:`${TO}+${B0}+${TO}+${2*B0}+${SOK}=${tt(TL)}\\ \\text{ms}`, ms:5600},
    {t:'Parse e normalização', d:'$\\tilde o=\\mathrm{norm}(\\mathrm{parse}(o)),\\ |\\tilde o|\\le L_{obs}$', cap:`O <b>Result Parser</b> separa sucesso de erro e classifica o erro (retentável ou não); o <b>Observation Normalizer</b> reduz o resultado ao que o modelo precisa: aqui ${nf(RAW,0)} tokens viram ${nf(OBS,0)}, truncados e sem instruções injetadas. A saída de ferramenta é entrada não confiável: é a superfície da <i>indirect prompt injection</i>.`,
      sym:[['o','resultado bruto'],['\\tilde o','observação normalizada'],['L_{obs}','teto de tokens da observação']], ex:`${tt(RAW)}\\to${tt(OBS)}\\ \\text{tokens}`},
    {t:'Auditoria e estado', d:'$c_{t+1}=c_t\\oplus a_t\\oplus\\tilde o_t$', cap:`Cada chamada gera um <b>span de auditoria</b>: ferramenta, duração (${nf(TL,0)} ms), tentativas, resultado, usuário e <i>correlation id</i>. A observação normalizada entra no contexto como mensagem de ferramenta (<code>tool_result</code>) e o laço do agente decide o próximo turno. Sem esse registro, não dá para reproduzir nem auditar o que o agente fez.`,
      sym:[['c_t','contexto do turno t'],['\\oplus','anexar ao histórico']], ms:5200}
  ],
  fm:[
    {n:0, tex:'i^*=\\arg\\max_i\\ \\cos\\big(e(x),\\,e(d_i)\\big)', lbl:'seleção por capacidade'},
    {n:0, tex:'\\text{manter a chamada se}\\ \\ L_i^{-}-L_i^{+}\\ \\ge\\ \\tau_f', lbl:'Toolformer: a chamada tem de reduzir a perda', hot:[1]},
    {n:1, tex:'a_t=(f,\\,x),\\qquad x\\in L(S_f)', lbl:'chamada estruturada conforme o schema'},
    {n:2, tex:'\\mathrm{ok}(x)=\\textstyle\\bigwedge_{k}C_k(x_k)\\ \\land\\ R\\subseteq\\mathrm{keys}(x)', lbl:'validação estrutural'},
    {n:3, tex:'\\mathrm{allow}(a_t)=\\big[\\mathrm{scopes}(u)\\supseteq\\mathrm{req}(f)\\big]\\ \\land\\ \\big[\\mathrm{cls}(f)\\neq\\text{irrev.}\\ \\lor\\ \\mathrm{aprov}\\big]', lbl:'autorização e aprovação'},
    {n:4, tex:'e=(f,\\,x,\\,u,\\,\\kappa,\\,\\tau),\\qquad \\#\\mathrm{exec}(f,x,\\kappa)\\le 1', lbl:'envelope e idempotência'},
    {n:5, tex:'P(\\text{sucesso})=1-p^{\\,k+1},\\qquad b_j=b_0\\,2^{\\,j-1}', lbl:'retry com backoff exponencial'},
    {n:5, tex:'\\mathbb{E}[L]=\\textstyle\\sum_{j=0}^{k}p^{\\,j}\\big(b_j+(1-p)\\,s+p\\,T\\big)', lbl:'latência esperada (b_0=0)', hot:[4]},
    {n:6, tex:'\\tilde o=\\mathrm{norm}(\\mathrm{parse}(o)),\\qquad |\\tilde o|\\le L_{obs}', lbl:'observação segura'},
    {n:7, tex:'c_{t+1}=c_t\\oplus a_t\\oplus\\tilde o_t', lbl:'retorno ao estado do agente'}
  ],
  charts:[
    {name:'Sucesso × retries', prov:'calc', note:`<b>Cálculo exato</b> de P(sucesso) = 1 − p<sup>k+1</sup>: falhas transitórias independentes com probabilidade p por tentativa. Com p = ${nf(PF,1)} e k = ${KMAX} retries: ${nf(psucc(PF,KMAX)*100,1)} %; sem retry, ${nf(psucc(PF,0)*100,0)} %. Falhas reais costumam ser correlacionadas (serviço fora do ar), por isso o disjuntor existe: retry só ajuda contra falha <i>transitória</i>.`,
      fn: api => { const Ks = [0,1,2,3,4,5,6];
        return DL.C.lines({series:[.1,.3,.5].map((p,i)=>({name:'p = '+nf(p,1), pts:Ks.map(k=>[k, psucc(p,k)*100]), col:DL.SER[i], w:2.2})),
          xmin:0, xmax:6, ymin:40, ymax:100, xt:Ks, xl:'retries (k)', yl:'P(sucesso)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true, marks:[{x:KMAX, label:'k = '+KMAX}]})(api); }},
    {name:'Latência × retries', prov:'calc', note:`<b>Cálculo exato</b> com timeout ${TO} ms, resposta bem-sucedida em ${SOK} ms e espera ${B0}·2<sup>j−1</sup> ms. A latência no <b>pior caso</b> soma todos os timeouts e esperas (k = ${KMAX}: ${nf(wlat(KMAX),0)} ms); a <b>esperada</b> com p = ${nf(PF,1)} é só ${nf(elat(PF,KMAX),0)} ms. O custo do retry está na cauda, não na média.`,
      fn: api => { const Ks = [0,1,2,3,4,5,6];
        return DL.C.lines({series:[
          {name:'pior caso', pts:Ks.map(k=>[k, wlat(k)]), col:DL.SER[4], w:2.4},
          {name:'esperada (p = '+nf(PF,1)+')', pts:Ks.map(k=>[k, elat(PF,k)]), col:DL.SER[0], w:2.4}],
          xmin:0, xmax:6, ymin:0, ymax:7000, xt:Ks, xl:'retries (k)', yl:'latência (ms)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)+' ms', marks:[{x:KMAX, label:'k = '+KMAX}]})(api); }},
    {name:'Escrita duplicada', prov:'calc', note:`<b>Cálculo exato</b> do número esperado de execuções de uma <i>escrita</i> quando uma fração q = ${nf(QX,1)} das tentativas que estouram o timeout já tinha executado no servidor. Sem idempotency key, k = ${KMAX} e p = ${nf(PF,1)} dão ${nf(eexec(PF,KMAX,QX),2)} execuções em média (${nf((eexec(PF,KMAX,QX)-1)*100,0)} % de escritas a mais); com a chave, o servidor deduplica e o valor é 1.`,
      fn: api => { const Ks = [0,1,2,3,4,5,6];
        return DL.C.lines({series:[.1,.3,.5].map((p,i)=>({name:'sem chave, p = '+nf(p,1), pts:Ks.map(k=>[k, eexec(p,k,QX)]), col:DL.SER[i], w:2.2})).concat([{name:'com idempotency key', pts:Ks.map(k=>[k,1]), col:'#8a96a3', w:1.6, dash:[5,4]}]),
          xmin:0, xmax:6, ymin:.9, ymax:1.6, xt:Ks, xl:'retries (k)', yl:'execuções esperadas', xf:v=>nf(v,0), yf:v=>nf(v,1), tf:v=>nf(v,2), marks:[{x:KMAX, label:'k = '+KMAX}]})(api); }}
  ],
  cards:{
    oque:'A cadeia determinística que fica entre o texto do modelo e o efeito no mundo: registro e seleção, schema JSON, validação de argumentos, classificação de efeito e permissão, envelope de execução, timeout e retry, normalização do resultado e auditoria.',
    intuicao:'O modelo só propõe; o runtime decide, valida e executa. Cada camada barra um tipo de erro antes que ele custe mais: estrutura antes da rede, autorização antes do efeito, idempotência antes do retry, normalização antes do contexto.',
    quando:'Sempre que o agente age fora do próprio texto: consultas, cálculos, escritas, APIs. Quanto maior o efeito (escrita, irreversível), mais camadas ativas; para leituras baratas, validar e auditar costuma bastar.',
    limite:'Validação estrutural não garante correção semântica (um valor válido pode estar errado); retry só ajuda falha transitória; a saída da ferramenta é entrada não confiável; schemas ruins ou descrições vagas fazem o modelo errar a escolha.',
    custo:'Os schemas ocupam tokens em todo turno, validação e permissão somam microssegundos, e o retry soma latência na cauda (pior caso = timeouts + esperas). Normalizar a observação economiza tokens a cada turno seguinte.'
  },
  refs:[
    {k:'paper', t:'Schick, T. et al. (2023). Toolformer: Language Models Can Teach Themselves to Use Tools. arXiv:2302.04761.', u:'https://arxiv.org/abs/2302.04761'},
    {k:'soft', t:'OpenAI Agents SDK — Tools (function tools) e running agents.', u:'https://openai.github.io/openai-agents-python/running_agents/'},
    {k:'soft', t:'Model Context Protocol — Tools (especificação).', u:'https://modelcontextprotocol.io/specification/2025-06-18/server/tools'},
    {k:'read', t:'JSON Schema — especificação e documentação.', u:'https://json-schema.org/'},
    {k:'read', t:'Amazon Builders\' Library. Timeouts, retries, and backoff with jitter.', u:'https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/'},
    {k:'paper', t:'Greshake, K. et al. (2023). Not what you\'ve signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection. arXiv:2302.12173.', u:'https://arxiv.org/abs/2302.12173'}
  ],
  books:[['aieng','Agentes e uso de ferramentas em aplicações com foundation models'],['releaseit','Timeouts, retries, circuit breakers e bulkheads'],['aiagents','Ações e ferramentas em agentes'],['sre','Retries, sobrecarga e falhas em cascata']],
  flow:'tool_arch'
});
})();
