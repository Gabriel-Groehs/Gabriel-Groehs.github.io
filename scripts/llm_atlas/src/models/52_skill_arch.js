/* Skill Architecture — skills como pacotes de instruções carregados sob demanda (progressive disclosure). Base: documentação de Agent Skills
   (Claude Docs: overview e best practices): três níveis de carga, (1) metadados name + description sempre no contexto, (2) corpo do SKILL.md ao
   disparar, (3) arquivos de referência e scripts só quando o passo pede (scripts executam; só a saída entra no contexto). Contratos de
   entrada/saída e pinning de versão são formalização didática do autor. Números do exemplo (tokens, versões, similaridades, erros) são
   ILUSTRATIVOS e saem das constantes abaixo; a simulação do matcher usa rng semeado. */
(function(){
const U = DL.util, nf = U.nf;
const META = 100, BODY = 3500, REFB = 2500, SOUT = 200, NS = 20, THETA = .5, MAXFIX = 3, ERRS = [2,1,0];
const SK = [['pdf-forms','1.0.2','preencher formulários PDF',.12],['credit-memo','1.2.0','redigir parecer de crédito',.86],['sql-audit','0.9.1','auditar consultas SQL',.31],['doc-style','2.0.0','padronizar estilo de docs',.44]];
const eagerN = N => N * (META + BODY);
const progN = N => N * META + BODY + REFB + SOUT;
const EAG = eagerN(NS), PRG = progN(NS);
let NX = 1; while (progN(NX) >= eagerN(NX) && NX < 99) NX++;
const SIM = (() => { const r = U.rng(5150), g = () => U.gauss(r), M = 4000, rel = [], irr = [];
  for (let i = 0; i < M; i++){ rel.push(Math.min(1, Math.max(0, .72 + .15 * g()))); for (let j = 0; j < NS - 1; j++) irr.push(Math.min(1, Math.max(0, .35 + .15 * g()))); }
  const ths = Array.from({length:15},(_,i)=>.2 + i * .05), miss = ths.map(t => rel.filter(v => v < t).length / M * 100), fl = ths.map(t => irr.filter(v => v >= t).length / irr.length * 100);
  const i5 = ths.findIndex(t => Math.abs(t - THETA) < 1e-9); return {ths, miss, fl, i5}; })();
const SESS = Array.from({length:15},(_,i)=>i + 1);
const T2 = 3, T3 = 7;                                                       // turno em que o corpo e a referência entram
const sessProg = t => NS * META + (t >= T2 ? BODY : 0) + (t >= T3 ? REFB + SOUT : 0);
const td = (v,d) => nf(v,d).replace(',','{,}'), tt = v => nf(v,0).replace(/\./g,'\\,');
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'skill_arch', name:'Skill Architecture', full:'Skills como pacotes de instruções versionados, carregados sob demanda por progressive disclosure, com contrato, workflow e validação',
  year:2025, authors:'Síntese do autor sobre Agent Skills (Anthropic)', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes'],
  summary:`Uma skill é um pacote de instruções, referências e scripts que o agente carrega por camadas: só os metadados ficam sempre no contexto (≈ ${META} tokens por skill), o corpo do SKILL.md entra quando a skill dispara e os arquivos auxiliares só quando o passo pede. No exemplo, ${NS} skills instaladas custam ${nf(PRG,0)} tokens com carga progressiva, contra ${nf(EAG,0)} se tudo fosse carregado de antemão.`,
  diaTitle:'catálogo (só metadados) → relevância e política → contrato e versão → progressive disclosure em 3 níveis → schema de entrada → workflow e tools → validação e correção → resultado estruturado',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:9.5},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const pl = (x,y,w,h,label,n)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]}) + Bd(x,y,n);
    const dash = (x,y,w,h,n)=>`<g ${D.dat({s:n,n,hot:[n]})}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    let g = '';
    /* 1 · catálogo */
    g += pl(18,18,300,196,'SKILL REGISTRY',0);
    g += T(30,46,'skill',0,{c:'tmb'}) + T(106,46,'versão',0,{c:'tmb'}) + T(160,46,'descrição (frontmatter)',0,{c:'tmb'});
    SK.forEach((s,i)=>{ const y = 66 + i * 20, on = i === 1; g += T(30,y,s[0],0,{c:on?'tmb':'t1'}) + T(106,y,s[1],0,{c:'t1'}) + T(160,y,s[2],0,{c:on?'tmb':'t1'}); });
    g += T(30,152,`… e mais ${NS - SK.length} skills (N = ${NS})`,0,{c:'t2'});
    g += T(30,172,`só metadados: ≈ ${META} tokens por skill`,0,{c:'tmb'}) + T(30,186,`N · ${META} = ${nf(NS*META,0)} tokens sempre no contexto`,0,{c:'t1'}) + T(30,200,'o corpo não entra até a skill disparar',0,{c:'t2'});
    /* 2 · relevância e política */
    g += pl(330,18,300,196,'MATCHER & POLICY',1);
    g += T(342,46,'tarefa: “redigir o parecer de crédito',1,{c:'t1'}) + T(342,60,'do cliente C-118”',1,{c:'t1'});
    const xb = 424, kb = 130;
    SK.forEach((s,i)=>{ const y = 86 + i * 20, on = s[3] >= THETA;
      g += T(342,y+8,s[0],1,{c:on?'tmb':'t1'}) + rc(xb,y,s[3]*kb,9,1,'var(--bc)',on?.9:.35) + T(xb+s[3]*kb+5,y+8,nf(s[3],2),1,{c:'t1'}); });
    g += `<line x1="${xb+THETA*kb}" y1="76" x2="${xb+THETA*kb}" y2="166" stroke="var(--bc)" stroke-dasharray="3 3" ${D.dat({s:1,n:1,hot:[1]})}/>` + T(xb+THETA*kb+4,74,`θ = ${nf(THETA,1)}`,1,{c:'tmb'});
    g += T(342,182,`só credit-memo passa o limiar θ`,1,{c:'tmb'}) + T(342,196,'policy: escopo, prioridade, conflito',1,{c:'t2'});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    /* 3 · contrato e versão */
    g += pl(642,18,300,196,'CONTRACT & VERSION',2);
    g += dash(654,44,276,94,2);
    ['{ "skill": "credit-memo",','"version": "1.2.0",','"digest": "sha256:9f2c…",','"permissions": ["read:docs"],','"input": "memo_in_v1",','"output": "memo_out_v1" }'].forEach((l,i)=>{ g += T(i?666:662,60+i*13,l,2,{c:'tm'}); });
    g += T(654,162,'versão fixada: o run é reproduzível',2,{c:'tmb'}) + T(654,176,'permissões declaradas antes de carregar',2,{c:'t1'}) + T(654,190,'a skill evolui sem mexer no agente',2,{c:'t2'});
    g += D.edge([[630,116],[642,116]],{s:2,n:2,flow:false});
    /* 4 · progressive disclosure */
    g += pl(18,226,456,168,'PROGRESSIVE DISCLOSURE',3);
    g += T(30,254,'credit-memo/',3,{c:'tmb'}) + T(30,268,'  SKILL.md',3,{c:'t1'}) + T(172,268,'nível 2',3,{c:'tmb'});
    g += T(30,282,'  references/ratios.md',3,{c:'t1'}) + T(172,282,'nível 3',3,{c:'tmb'}) + T(30,296,'  scripts/validate.py',3,{c:'t1'}) + T(172,296,'n3 · roda',3,{c:'tmb'});
    g += T(30,316,'frontmatter: name + description',3,{c:'t1'}) + T(172,316,'nível 1',3,{c:'tmb'});
    g += T(30,350,'n1: sempre · n2: ao disparar',3,{c:'t2'}) + T(30,364,'n3: só se o passo pedir',3,{c:'t2'}) + T(30,378,'script: só a saída entra no contexto',3,{c:'t2'});
    const kk = 150 / PRG;
    [[`n1 · metadados das ${NS} skills`,NS*META,.3],[`n2 · SKILL.md`,BODY,.55],[`n3 · ratios.md`,REFB,.75],[`n3 · saída do script`,SOUT,.95]].forEach(([lb,v,op],i)=>{ const y = 252 + i * 28;
      g += T(262,y+8,lb,3,{c:'t1'}) + rc(262,y+12,Math.max(3,v*kk),9,3,'var(--bc)',op) + T(262+Math.max(3,v*kk)+6,y+20,`${nf(v,0)} tok`,3,{c:'t1'}); });
    g += T(262,372,`total ${nf(PRG,0)} tok (tudo: ${nf(EAG,0)})`,3,{c:'tmb'});
    /* 5 · input schema */
    g += pl(486,226,456,168,'INPUT SCHEMA',4);
    g += T(498,252,'input_schema (memo_in_v1)',4,{c:'tmb'}) + dash(498,258,262,100,4);
    ['{ "type": "object",','"required": ["cliente_id","periodo"],','"properties": {','"cliente_id": {"pattern": "^C-[0-9]{3}$"},','"periodo": {"type": "string"},','"moeda": {"default": "BRL"} } }'].forEach((l,i)=>{ g += T(i&&i<3?516:(i?516:508),274+i*14.5,l,4,{c:'tm'}); });
    g += T(772,252,'payload do run',4,{c:'tmb'}) + T(772,268,'cliente_id  ok',4,{c:'t1'}) + T(772,282,'periodo  ok',4,{c:'t1'}) + T(772,296,'moeda → "BRL"',4,{c:'t1'});
    g += T(772,322,'valida antes de',4,{c:'t2'}) + T(772,336,'workflow, tools',4,{c:'t2'}) + T(772,350,'e scripts',4,{c:'t2'});
    g += D.edge([[474,310],[486,310]],{s:4,n:4,flow:false});
    /* 6 · workflow */
    g += pl(18,406,300,156,'WORKFLOW & BOUND TOOLS',5);
    [['1 · ler o contrato do cliente','raciocínio'],['2 · calcular os índices','script'],['3 · redigir o parecer','raciocínio'],['4 · validar o resultado','script']].forEach((r,i)=>{ const y = 436 + i * 18; g += T(30,y,r[0],5,{c:'t1'}) + T(214,y,r[1],5,{c:i%2?'tmb':'t2'}); });
    g += T(30,522,'tools ligadas: read:docs, python',5,{c:'tmb'}) + T(30,536,'só o que o contrato declara',5,{c:'t2'});
    g += D.edge([[318,484],[330,484]],{s:5,n:5,flow:false});
    /* 7 · validação */
    g += pl(330,406,300,156,'VALIDATE & FIX LOOP',6);
    g += T(342,436,'tentativa',6,{c:'tmb'}) + T(412,436,'erros',6,{c:'tmb'}) + T(540,436,'veredito',6,{c:'tmb'});
    ERRS.forEach((e,i)=>{ const y = 454 + i * 18, ok = e === 0;
      g += T(342,y+8,String(i+1),6,{c:'t1'}) + (e ? rc(412,y,e*40,9,6,'var(--bc)',.6) : '') + T(412+e*40+6,y+8,String(e),6,{c:'t1'}) + T(540,y+8,ok?'passa':'falha',6,{c:ok?'tmb':'t2'}); });
    g += T(342,522,'laço: executar → validar → corrigir',6,{c:'tmb'}) + T(342,536,`teto de ${MAXFIX} tentativas, depois escala`,6,{c:'t2'});
    g += D.edge([[630,484],[642,484]],{s:6,n:6,flow:false});
    /* 8 · resultado */
    g += pl(642,406,300,156,'STRUCTURED RESULT',7);
    g += T(654,436,'output_schema (memo_out_v1)',7,{c:'tmb'}) + dash(654,442,276,76,7);
    ['{"skill":"credit-memo","version":"1.2.0",','"status":"ok","memo_id":"m-118",','"evidence":["ratios.md#liquidez",','"validate.py:ok"],','"tokens_in": '+PRG+' }'].forEach((l,i)=>{ g += T(i===3?682:666,457+i*12.5,l,7,{c:'tm'}); });
    g += T(654,536,'o agente recebe sempre o mesmo formato',7,{c:'t1'}) + T(654,550,`${nf(PRG,0)} tokens contra ${nf(EAG,0)} (tudo carregado)`,7,{c:'t2'});
    return g;
  },
  steps:[
    {t:'Catálogo de skills', d:`$N\\cdot m\\ \\text{tokens sempre}$`, cap:`O <b>Skill Registry</b> guarda só o <b>frontmatter</b> de cada skill: <code>name</code>, <code>description</code> e versão, ≈ ${META} tokens por skill. É o que o agente enxerga o tempo todo: com N = ${NS} skills, ${nf(NS*META,0)} tokens. O corpo das instruções não está no contexto; o catálogo existe para o agente saber <i>que</i> a competência existe e <i>quando</i> usá-la.`,
      sym:[['N','skills instaladas'],['m','tokens de metadados por skill']], ex:`${NS}\\times${META}=${tt(NS*META)}\\ \\text{tokens}`},
    {t:'Relevância e política', d:'$\\text{abre}(k)\\iff \\mathrm{sim}(x,d_k)\\ge\\theta\\ \\land\\ \\mathrm{allow}(k)$', cap:`O <b>Relevance Matcher</b> compara a tarefa com a <code>description</code> de cada skill (o texto da descrição é o gatilho). No exemplo, <b>credit-memo</b> tem similaridade ${nf(SK[1][3],2)} e passa o limiar θ = ${nf(THETA,1)}; as demais ficam fechadas. A <b>Skill Policy</b> resolve escopo, prioridade e conflito quando mais de uma casa.`,
      sym:[['d_k','descrição da skill k'],['\\theta','limiar de abertura'],['\\mathrm{allow}(k)','política: escopo, prioridade, permissão']], ex:`${td(SK[1][3],2)}\\ \\ge\\ ${td(THETA,1)}\\ \\Rightarrow\\ \\text{abre credit-memo}`},
    {t:'Contrato e versão', d:'$\\mathrm{skill}=(k,\\,v,\\,h,\\,P,\\,S_{in},\\,S_{out})$', cap:`Antes de carregar, o runtime fixa o <b>contrato</b>: skill e <b>versão</b> exata, digest do conteúdo, permissões, e os schemas de entrada e saída. Com a versão presa, o mesmo run é reproduzível e a skill pode evoluir sem alterar o agente. Skills são artefatos versionados, como dependências de software.`,
      sym:[['v','versão fixada'],['h','digest do pacote'],['P','permissões declaradas'],['S_{in},S_{out}','contratos de entrada e saída']]},
    {t:'Progressive disclosure', d:'$c=N\\,m+B+R+o$', cap:`A carga é em <b>três níveis</b>. <b>Nível 1</b>: metadados, sempre. <b>Nível 2</b>: o corpo do <code>SKILL.md</code> (${nf(BODY,0)} tokens) entra quando a skill dispara. <b>Nível 3</b>: referências (${nf(REFB,0)} tokens) e scripts só se o passo pedir; um script <i>executa</i> e só a saída (${nf(SOUT,0)} tokens) entra no contexto, não o código. Total: <b>${nf(PRG,0)}</b> tokens, contra ${nf(EAG,0)} se as ${NS} skills fossem carregadas inteiras.`,
      sym:[['m','tokens de metadados por skill'],['B','corpo do SKILL.md'],['R','arquivo de referência lido'],['o','saída do script']], ex:`${tt(NS*META)}+${tt(BODY)}+${tt(REFB)}+${tt(SOUT)}=${tt(PRG)}`, ms:5600},
    {t:'Schema de entrada', d:'$x\\in L(S_{in})$', cap:`O payload da tarefa é validado contra o <b>input schema</b> da skill antes de rodar workflow, tools ou scripts: campos obrigatórios, tipos, padrões e valores padrão (<code>moeda</code> assume “BRL”). É o mesmo mecanismo das ferramentas: falha estrutural é barrada cedo, com erro claro, em vez de aparecer no meio do procedimento.`,
      sym:[['S_{in}','schema de entrada da skill'],['x','payload fornecido ao run']]},
    {t:'Workflow e tools', d:'$\\pi=(s_1,\\dots,s_n),\\ s_i\\in\\{\\text{raciocínio},\\text{script}\\}$', cap:`O <b>Workflow Planner</b> converte as instruções do SKILL.md em um checklist ordenado com critérios de conclusão. Cada passo é raciocínio do modelo ou execução de um script, e usa só as <b>tools ligadas</b> à skill (aqui <code>read:docs</code> e <code>python</code>). Passos determinísticos vão para script: são mais baratos, repetíveis e não gastam tokens de raciocínio.`,
      sym:[['s_i','passo i do procedimento'],['\\pi','plano do workflow']]},
    {t:'Validação e correção', d:'$\\mathrm{ok}\\iff e_k=0,\\ k\\le K_{max}$', cap:`O <b>Validator</b> confere schema, completude e regras da skill. Se há erros, o <b>feedback loop</b> volta ao workflow, corrige e valida de novo. No exemplo, a contagem cai ${ERRS.join(' → ')}: passa na tentativa ${ERRS.length}. Há um teto de K<sub>max</sub> = ${MAXFIX} tentativas; depois disso a skill escala em vez de insistir.`,
      sym:[['e_k','erros na tentativa k'],['K_{max}','teto de tentativas']], ex:`e=(${ERRS.join(',')})\\ \\Rightarrow\\ \\text{passa em }k=${ERRS.length}`},
    {t:'Resultado estruturado', d:'$y\\in L(S_{out})$', cap:`A skill entrega ao agente um resultado no <b>output schema</b> do contrato, com evidências (arquivo e verificação que sustentam cada afirmação) e o custo em tokens. Para o agente chamador a skill é uma capacidade previsível: mesma forma de saída, mesma versão, ${nf(PRG,0)} tokens de contexto em vez de ${nf(EAG,0)}.`,
      sym:[['S_{out}','schema de saída da skill'],['y','resultado da skill']], ms:5200}
  ],
  fm:[
    {n:0, tex:'c_1=N\\cdot m,\\qquad m\\approx 100\\ \\text{tokens (name + description)}', lbl:'nível 1: metadados sempre presentes'},
    {n:1, tex:'\\text{abre}(k)\\iff \\mathrm{sim}(x,d_k)\\ge\\theta\\ \\land\\ \\mathrm{allow}(k)', lbl:'relevância e política'},
    {n:2, tex:'\\mathrm{skill}=(k,\\,v,\\,h,\\,P,\\,S_{in},\\,S_{out})', lbl:'contrato com versão e digest fixados'},
    {n:3, tex:'c_{prog}=N\\,m+B+R+o,\\qquad c_{eager}=N\\,(m+B)', lbl:'contexto com e sem carga sob demanda', hot:[0]},
    {n:3, tex:'N^*=\\min\\{N:\\ N\\,m+B+R+o<N\\,(m+B)\\}', lbl:'a partir de quantas skills compensa', hot:[]},
    {n:4, tex:'x\\in L(S_{in})', lbl:'payload válido antes de executar'},
    {n:5, tex:'\\pi=(s_1,\\dots,s_n),\\quad s_i\\in\\{\\text{raciocínio},\\ \\text{script}\\}', lbl:'workflow com passos determinísticos em script'},
    {n:6, tex:'\\text{passa}\\iff e_k=0\\ \\text{para algum}\\ k\\le K_{max}', lbl:'laço de correção com teto'},
    {n:7, tex:'y\\in L(S_{out}),\\qquad y.\\text{evidence}\\neq\\emptyset', lbl:'saída conforme o contrato, com evidência'}
  ],
  charts:[
    {name:'Contexto × nº de skills', prov:'calc', note:`<b>Cálculo exato</b> com m = ${META}, B = ${nf(BODY,0)}, R = ${nf(REFB,0)} e saída de script ${nf(SOUT,0)} tokens, usando <b>uma</b> skill por tarefa. Carga total: N·(m + B), cresce ${nf(META+BODY,0)} tokens por skill instalada. Carga progressiva: N·m + B + R + o, cresce só ${META} por skill. Com N = ${NS}: ${nf(EAG/1000,1)} mil contra ${nf(PRG/1000,1)} mil; a carga progressiva já compensa a partir de N = ${NX}.`,
      fn: api => { const Ns = Array.from({length:50},(_,i)=>(i+1)*2);
        return DL.C.lines({series:[
          {name:'tudo carregado', pts:Ns.map(N=>[N, eagerN(N)/1000]), col:DL.SER[4], w:2.4},
          {name:'progressive disclosure', pts:Ns.map(N=>[N, progN(N)/1000]), col:DL.SER[0], w:2.4}],
          xmin:2, xmax:100, ymin:0, ymax:370, xt:[2,20,40,60,80,100], xl:'skills instaladas (N)', yl:'tokens no contexto (mil)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil', marks:[{x:NS, label:'N = '+NS}]})(api); }},
    {name:'Contexto ao longo da sessão', prov:'calc', note:`<b>Cálculo exato</b> do contexto ocupado pelas skills em uma sessão de 15 turnos, com N = ${NS}. A carga progressiva começa em ${nf(NS*META,0)} tokens (só metadados), sobe ${nf(BODY,0)} quando o SKILL.md é aberto no turno ${T2} e mais ${nf(REFB+SOUT,0)} quando a referência e o script são usados no turno ${T3}; fica em ${nf(sessProg(15),0)}. Carregar tudo custa ${nf(EAG,0)} desde o turno 1.`,
      fn: api => DL.C.lines({series:[
          {name:'tudo carregado', pts:SESS.map(t=>[t, EAG/1000]), col:DL.SER[4], w:2.4},
          {name:'progressive disclosure', pts:SESS.map(t=>[t, sessProg(t)/1000]), col:DL.SER[0], w:2.4}],
          xmin:1, xmax:15, ymin:0, ymax:80, xt:[1,3,5,7,9,11,13,15], xl:'turno', yl:'tokens de skills no contexto (mil)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil', marks:[{x:T2, label:'abre o SKILL.md'},{x:T3, label:'lê referência'}]})(api) },
    {name:'Limiar do matcher', prov:'sim', note:`<b>Simulação</b> com rng semeado: 4.000 tarefas, ${NS} skills por tarefa, uma relevante (similaridade ~ N(0,72; 0,15)) e ${NS-1} irrelevantes (~ N(0,35; 0,15)); a similaridade é um modelo didático, não uma medição. Com θ = ${nf(THETA,1)}: ${nf(SIM.miss[SIM.i5],1)} % das tarefas perdem a skill certa e ${nf(SIM.fl[SIM.i5],1)} % das irrelevantes abrem (cada abertura custa ${nf(BODY,0)} tokens). Subir o limiar troca carga inútil por skill perdida.`,
      fn: api => DL.C.lines({series:[
          {name:'skill certa não abre (%)', pts:SIM.ths.map((t,i)=>[t, SIM.miss[i]]), col:DL.SER[4], w:2.4},
          {name:'irrelevantes que abrem (%)', pts:SIM.ths.map((t,i)=>[t, SIM.fl[i]]), col:DL.SER[0], w:2.4}],
          xmin:.2, xmax:.9, ymin:0, ymax:100, xt:[.2,.3,.4,.5,.6,.7,.8,.9], xl:'limiar θ', yl:'%', xf:v=>nf(v,1), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', marks:[{x:THETA, label:'θ = '+nf(THETA,1)}]})(api) }
  ],
  cards:{
    oque:'Skills como capacidades procedurais versionadas: um pacote com metadados, instruções (SKILL.md), referências e scripts, carregado em camadas (progressive disclosure), com contrato de entrada e saída, workflow, validação e resultado estruturado.',
    intuicao:'Um índice de biblioteca: o agente guarda só a ficha de cada livro (nome e quando usar) e só abre o livro, e depois o capítulo, quando a tarefa pede. O conhecimento procedural cresce sem inflar o contexto de todo turno.',
    quando:'Quando o agente precisa de muitos procedimentos especializados e repetíveis (relatórios, formulários, auditorias) e a maioria não se aplica à tarefa atual. Para uma instrução curta e universal, basta colocá-la no prompt de sistema.',
    limite:'A descrição é o gatilho: descrição vaga faz a skill certa não abrir ou a errada abrir; skills são código e instrução de terceiros, com risco de injeção e de permissão; versões e conflitos entre skills exigem política.',
    custo:'Metadados sempre presentes (N·m), mais o corpo e as referências só das skills usadas. Scripts economizam tokens porque só a saída entra no contexto. O custo oculto é o de manter e testar as skills.'
  },
  refs:[
    {k:'soft', t:'Claude Docs — Agent Skills: visão geral e arquitetura (progressive disclosure).', u:'https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview'},
    {k:'soft', t:'Claude Docs — Agent Skills: best practices.', u:'https://docs.claude.com/en/docs/agents-and-tools/agent-skills/best-practices'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK — tools and agent primitives.', u:'https://openai.github.io/openai-agents-python/'}
  ],
  books:[['aieng','Prompt, contexto e engenharia de aplicações com foundation models'],['aiagents','Habilidades, ações e planejamento em agentes'],['agentsapps','Capacidades reutilizáveis em sistemas com agentes']],
  flow:'skill_arch'
});
})();
