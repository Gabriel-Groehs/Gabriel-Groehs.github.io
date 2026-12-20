/* Sub-Agent Orchestration Architecture — padrão orquestrador-trabalhadores (supervisor + especialistas). Arquitetura-síntese (fora do livro)
   apoiada em: Anthropic (2024) "Building effective agents" (orchestrator-workers, parallelization, evaluator-optimizer), documentação de
   sub-agents do Claude Code e OpenAI Agents SDK (handoffs, agents as tools). Fórmulas: caminho crítico de um DAG, limite de Graham para
   escalonamento em lista (makespan ≤ Σt/c + (1−1/c)·t_max) e soma de tokens de entrada (contexto acumulado × contexto isolado).
   Números do exemplo (segundos, tokens, taxa de erro) são ILUSTRATIVOS; todo número do texto sai das constantes abaixo. */
(function(){
const U = DL.util, nf = U.nf;
const TK = {dec:6, t1:38, t2:30, t3:45, t4:22, t5:28, syn:8};
const SPEC = [['t1','pesquisa',TK.t1],['t2','análise',TK.t2],['t3','código',TK.t3],['t4','domínio',TK.t4]];
const SEQ = TK.dec + TK.t1 + TK.t2 + TK.t3 + TK.t4 + TK.t5 + TK.syn;
const PAR = TK.dec + Math.max(TK.t1,TK.t2,TK.t3,TK.t4) + TK.t5 + TK.syn;
const C0 = 4000, F = 6000, K = 1500, CS = 2000, R = 800, NSUB = 5, ERR = .10, TAU = .2;
const mono = N => N * C0 + F * N * (N - 1) / 2;                 // turno i lê c0 + i·F
const orch = N => N * (K + CS) + 2 * C0 + N * R;                  // N subagentes isolados + decompor + sintetizar
let NX = 1; while (orch(NX) >= mono(NX) && NX < 50) NX++;         // primeiro N em que orquestrar custa menos
function makespan(c){ const d = SPEC.map(s => s[2]).sort((a,b)=>b-a), m = Array(c).fill(0); d.forEach(x => { m[m.indexOf(Math.min(...m))] += x; }); return Math.max(...m); }
const graham = c => SPEC.reduce((a,s)=>a+s[2],0)/c + (1-1/c)*Math.max(...SPEC.map(s=>s[2]));
const pok = (N, d) => Math.pow(1 - ERR * (1 - d), N);
const CAND = [['code-py',.9,.8,.4],['generalista',.6,.7,.2],['domínio',.3,.9,.3]], W = [.5,.3,.2];
const score = c => W[0]*c[1] + W[1]*c[2] - W[2]*c[3];
const V2 = 3.1, V4 = 3.4;                                          // PD do setor C segundo t2 e t4 (%)
const td = (v,d) => nf(v,d).replace(',','{,}'), tt = v => nf(v,0).replace(/\./g,'\\,');
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'subagent_arch', name:'Sub-Agent Orchestration Architecture', full:'Supervisor, decomposição em DAG, contratos de delegação, especialistas em paralelo, crítica e síntese',
  year:2024, authors:'Síntese do autor sobre Anthropic, OpenAI Agents SDK e Claude Code', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes'],
  summary:`Um supervisor decompõe o objetivo num DAG de subtarefas, entrega a cada especialista um contrato e um contexto isolado, roda os independentes em paralelo, submete tudo a um crítico e sintetiza com proveniência. No exemplo, a latência cai de ${SEQ} s (sequencial) para ${PAR} s (caminho crítico) e, com ${NSUB} subtarefas, a entrada total cai de ${nf(mono(NSUB)/1000,1)} mil para ${nf(orch(NSUB)/1000,1)} mil tokens.`,
  diaTitle:'objetivo → decomposição → DAG → contrato por especialista → execução paralela com contexto isolado → verificação e conflito → síntese rastreável',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:9.5},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const pl = (x,y,w,h,label,n)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]}) + Bd(x,y,n);
    let g = '';
    /* 1 · supervisor */
    g += pl(18,18,300,172,'SUPERVISOR',0);
    g += D.box({x:30,y:42,w:128,h:34,t:'User Goal',sub:'carteira PJ, 3º tri',s:0,n:0,badge:false,fs:11.5,fs2:9.5});
    g += D.box({x:178,y:42,w:128,h:34,t:'Supervisor',sub:'dono do resultado',s:0,n:0,badge:false,fs:11.5,fs2:9.5,c:'dark'});
    g += D.edge([[158,59],[178,59]],{s:0,n:0,flow:false});
    g += T(30,98,'contexto do supervisor c'+D.sb('','0'),0,{c:'tmb',size:10.5});
    g += rc(30,106,260*C0/16000,14,0,'var(--bc)',.85) + T(30+260*C0/16000+6,117,`${nf(C0,0)} tok`,0,{size:9.5,c:'t1'});
    g += T(30,140,'delegar não é abdicar: o supervisor',0,{c:'t2'}) + T(30,153,'responde pelo resultado e pela auditoria',0,{c:'t2'}) + T(30,172,`regra: só delega se c₀ + trabalho > janela útil`,0,{c:'t2'});
    /* 2 · decomposição */
    g += pl(330,18,300,172,'TASK DECOMPOSITION',1);
    g += T(342,46,'id',1,{c:'tmb'}) + T(372,46,'agente',1,{c:'tmb'}) + T(446,46,'depende',1,{c:'tmb'}) + T(504,46,'critério de pronto',1,{c:'tmb'});
    [['t1','pesquisa','—','≥ 3 fontes citadas'],['t2','análise','—','PD por setor, IC 95%'],['t3','código','—','12 de 12 testes'],['t4','domínio','—','regra da política ok'],['t5','verificação','t1…t4','0 falhas críticas']].forEach((r,i)=>{ const y = 64 + i * 19;
      g += T(342,y,r[0],1,{c:'tmb'}) + T(372,y,r[1],1,{c:'t1'}) + T(446,y,r[2],1,{c:'t1'}) + T(504,y,r[3],1,{c:'t1'}); });
    g += T(342,172,'cada subtarefa é testável e declara dependências',1,{c:'t2'});
    /* 3 · DAG */
    g += pl(642,18,300,172,'TASK DAG',2);
    SPEC.forEach(([id,nm,t],i)=>{ g += D.box({x:654,y:40 + i*27,w:96,h:22,t:`${id} · ${t} s`,s:2,n:2,badge:false,fs:10.5}); });
    g += D.box({x:790,y:80,w:70,h:22,t:`t5 · ${TK.t5} s`,s:2,n:2,badge:false,fs:10.5,c:'ghost'});
    g += D.box({x:884,y:80,w:48,h:22,t:`${TK.syn} s`,s:2,n:2,badge:false,fs:10.5,c:'dark'});
    SPEC.forEach((s,i)=>{ g += D.edge([[750,51 + i*27],[770,51 + i*27],[770,91],[790,91]],{s:2,n:2,flow:false,noarrow:i>0}); });
    g += D.edge([[860,91],[884,91]],{s:2,n:2,flow:false});
    g += T(654,152,`caminho crítico: t3 → t5 → síntese`,2,{c:'tmb'}) + T(654,166,`${TK.dec} + ${TK.t3} + ${TK.t5} + ${TK.syn} = ${PAR} s  (soma de tudo: ${SEQ} s)`,2,{c:'t2'});
    g += D.edge([[318,104],[330,104]],{s:1,n:1,flow:false}) + D.edge([[630,104],[642,104]],{s:2,n:2,flow:false});
    /* 4 · contrato + seletor */
    g += pl(18,202,300,172,'DELEGATION CONTRACT',3);
    g += `<g ${D.dat({s:3,n:3,hot:[3]})}><rect x="30" y="228" width="168" height="134" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    ['{ "task": "t3",','"goal": "validar PD",','"inputs": ["art://t2"],','"output": "pd_v1",','"forbid": ["rede"],','"budget_tok": 8000 }'].forEach((l,i)=>{ g += T(i&&i<6?38:36,246+i*18,l,3,{c:'tm'}); });
    g += T(36,356,'contexto só do contrato',3,{c:'t2',size:9.5});
    g += T(210,242,'seletor (t3)',3,{c:'tmb'});
    CAND.forEach((c,i)=>{ const y = 262 + i * 30, sc = score(c);
      g += T(210,y,c[0],3,{c:i===0?'tmb':'t1'}) + rc(210,y+5,sc*70,8,3,'var(--bc)',i===0?.9:.35) + T(210+sc*70+4,y+13,nf(sc,2),3,{size:9.5,c:'t1'}); });
    g += T(210,356,'0,5·cap+0,3·conf−0,2·custo',3,{c:'t2',size:9});
        /* 5 · execução paralela (Gantt) */
    g += pl(330,202,612,172,'PARALLEL EXECUTION',4);
    const x0 = 424, sc = 2.6;
    const ROWS = [['decompor',0,TK.dec],['t1 pesquisa',TK.dec,TK.dec+TK.t1],['t2 análise',TK.dec,TK.dec+TK.t2],['t3 código',TK.dec,TK.dec+TK.t3],['t4 domínio',TK.dec,TK.dec+TK.t4],['t5 verificar',TK.dec+TK.t3,TK.dec+TK.t3+TK.t5],['síntese',PAR-TK.syn,PAR]];
    ROWS.forEach(([nm,a,b],i)=>{ const y = 232 + i * 15;
      g += T(342,y+9,nm,4,{c:'t1'}) + rc(x0+a*sc,y,(b-a)*sc,10,4,'var(--bc)',.35 + (i%3)*.18) + T(x0+b*sc+(i===6?12:5),y+9,`${b-a} s`,4,{c:'t2',size:9}); });
    g += T(342,350,'sequencial',4,{c:'t1'}) + rc(x0,341,SEQ*sc,10,4,'#b9c3ce',.85) + T(x0+SEQ*sc+5,350,`${SEQ} s`,4,{c:'t2',size:9});
    g += `<line x1="${x0+PAR*sc}" y1="228" x2="${x0+PAR*sc}" y2="340" stroke="var(--bc)" stroke-dasharray="3 3" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += T(x0+PAR*sc+8,250,`paralelo ${PAR} s`,4,{c:'tmb'}) + T(x0+PAR*sc+8,264,`ganho ${nf(SEQ/PAR,2)}×`,4,{c:'t2'});
    g += T(x0,367,'0',4,{c:'t2',size:9}) + T(x0+90*sc,367,'90 s',4,{c:'t2',size:9,a:'middle'}) + T(x0+180*sc,367,'180 s',4,{c:'t2',size:9,a:'end'});
    g += D.edge([[318,288],[330,288]],{s:4,n:4,flow:false});
    /* 6 · contextos isolados */
    g += pl(18,386,300,176,'ISOLATED CONTEXTS',5);
    const kk = 150 / mono(NSUB);
    g += T(30,412,'turno',5,{c:'tmb'}) + T(120,412,'monólito (acumula)',5,{c:'tmb'});
    for (let i = 0; i < NSUB; i++){ const y = 420 + i * 21, m = C0 + i * F;
      g += T(30,y+9,'t'+(i+1),5,{c:'t1'}) + rc(66,y,m*kk,8,5,'#b9c3ce',.9) + T(66+m*kk+5,y+8,`${nf(m/1000,0)} k`,5,{size:9,c:'t1'});
      g += rc(66,y+10,(K+CS)*kk,6,5,'var(--bc)',.9) + T(66+(K+CS)*kk+5,y+16,`${nf((K+CS)/1000,1)} k`,5,{size:9,c:'t1'}); }
    g += T(30,528,`Σ monólito ${nf(mono(NSUB)/1000,1)} mil · orquestrado ${nf(orch(NSUB)/1000,1)} mil`,5,{c:'tmb'});
    g += T(30,542,`(azul: subagente, contexto isolado de ${nf(K+CS,0)})`,5,{c:'t2',size:9});
    g += D.edge([[318,474],[330,474]],{s:5,n:5,flow:false});
    /* 7 · verificação e conflito */
    g += pl(330,386,300,176,'VERIFY & CONFLICT',6);
    g += T(342,412,'artefato',6,{c:'tmb'}) + T(446,412,'valor',6,{c:'tmb'}) + T(560,412,'crítico',6,{c:'tmb'});
    [['t1 fontes','5','ok'],['t3 testes','12 / 12','ok'],['t2 PD(C)',`${nf(V2,1)} %`,'diverge'],['t4 PD(C)',`${nf(V4,1)} %`,'diverge']].forEach((r,i)=>{ const y = 430 + i * 17, bad = i > 1;
      g += T(342,y,r[0],6,{c:'t1'}) + T(446,y,r[1],6,{c:'t1'}) + T(560,y,r[2],6,{c:bad?'tmb':'t2'}); });
    g += `<g ${D.dat({s:6,n:6,hot:[6]})}><rect x="342" y="504" width="276" height="46" rx="4" fill="#fbfaf7" stroke="var(--bc)" stroke-dasharray="3 3"/></g>`;
    g += T(350,520,`|${nf(V2,1)} − ${nf(V4,1)}| = ${nf(Math.abs(V4-V2),1)} pp  &gt;  τ = ${nf(TAU,1)} pp`,6,{c:'tmb'}) + T(350,536,`re-executa só t2 (${TK.t2} s), não o plano todo`,6,{c:'t1'});
    g += D.edge([[630,474],[642,474]],{s:6,n:6,flow:false});
    /* 8 · síntese */
    g += pl(642,386,300,176,'SYNTHESIS',7);
    g += T(654,412,'seção do resultado',7,{c:'tmb'}) + T(800,412,'← origem',7,{c:'tmb'});
    [['§1 resumo','t1, t2′'],['§2 PD por setor','t2′, t4'],['§3 testes','t3'],['§4 ressalvas','t5']].forEach((r,i)=>{ const y = 432 + i * 18;
      g += T(654,y,r[0],7,{c:'t1'}) + T(800,y,r[1],7,{c:'t1'}); });
    g += D.box({x:654,y:512,w:276,h:38,t:'Final Result',sub:`${PAR + TK.t2} s com 1 re-run · cada trecho rastreável`,s:7,n:7,badge:false,c:'dark',fs:12,fs2:9.5});
    return g;
  },
  steps:[
    {t:'Supervisor e objetivo', d:'$s_0=(g,\\,c_0)$', cap:`Um objetivo grande demais para um único turno chega ao <b>supervisor</b> (<b>orchestrator</b>). Ele mantém o contexto de ${nf(C0,0)} tokens e a <b>responsabilidade</b> pelo resultado: delegar trabalho não delega a prestação de contas. O padrão é o <b>orchestrator-workers</b> da Anthropic, em que as subtarefas não são conhecidas de antemão.`,
      sym:[['g','objetivo do run'],['c_0','contexto do supervisor (sistema, políticas, objetivo)']], ex:`c_0=${tt(C0)}\\ \\text{tokens}`},
    {t:'Decomposição', d:'$g\\to\\{\\tau_i\\}$', cap:`O supervisor quebra g em <b>subtarefas</b> τ<sub>i</sub> = (agente, dependências, critério de pronto). Cada uma precisa ser <b>testável</b>: “≥ 3 fontes”, “12 de 12 testes”. Sem critério de pronto, não há como o crítico dizer que falhou. Aqui t1…t4 são independentes e t5 (verificação) depende de todas.`,
      sym:[['\\tau_i','subtarefa i'],['D_i','dependências de τ_i'],['\\kappa_i','critério de conclusão']]},
    {t:'DAG e caminho crítico', d:'$T_\\parallel=\\max_{\\text{caminho}}\\sum t_i$', cap:`As dependências formam um <b>DAG</b> (grafo acíclico dirigido). Subtarefas sem aresta entre si rodam em paralelo; a latência é o <b>caminho crítico</b>, não a soma. No exemplo, o caminho t3 → t5 → síntese dá ${TK.dec} + ${TK.t3} + ${TK.t5} + ${TK.syn} = <b>${PAR} s</b>, contra ${SEQ} s em sequência.`,
      sym:[['t_i','duração da subtarefa i'],['T_\\parallel','latência com paralelismo ilimitado'],['T_{seq}','soma de todas as durações']], ex:`T_\\parallel=${PAR}\\ \\text{s}\\ \\ll\\ T_{seq}=${SEQ}\\ \\text{s}`},
    {t:'Contrato e seleção', d:'$a^*=\\arg\\max_a\\,[w_c\\,\\mathrm{cap}+w_t\\,\\mathrm{conf}-w_k\\,\\mathrm{custo}]$', cap:`Para cada subtarefa o <b>selector</b> pontua os especialistas por capacidade, confiança e custo (pesos ${nf(W[0],1)}; ${nf(W[1],1)}; ${nf(W[2],1)}) e o supervisor emite um <b>contrato de delegação</b>: objetivo, entradas por referência (<code>art://</code>), esquema de saída, o que é proibido e orçamento. É a única coisa que o subagente vê do mundo. Para t3, <b>code-py</b> vence com ${nf(score(CAND[0]),2)}.`,
      sym:[['\\mathrm{cap}','aderência da capacidade à subtarefa'],['\\mathrm{conf}','confiança no agente'],['w_\\cdot','pesos da política de seleção']], ex:`\\text{score}(\\text{code-py})=${td(score(CAND[0]),2)}`},
    {t:'Execução paralela', d:'$T_c\\le\\sum t_i/c+(1-\\tfrac1c)\\,t_{max}$', cap:`Os especialistas rodam em paralelo (<b>fan-out</b>) e o supervisor espera o último (<b>join</b>). O ganho do exemplo é ${nf(SEQ,0)}/${nf(PAR,0)} = <b>${nf(SEQ/PAR,2)}×</b>. Com apenas c execuções simultâneas (limite de taxa, custo), o <i>makespan</i> segue o limite de <b>Graham</b> para escalonamento em lista, visto no gráfico.`,
      sym:[['c','execuções simultâneas permitidas'],['T_c','makespan com c workers'],['t_{max}','a maior subtarefa']], ex:`T_{c=2}=${makespan(2)}\\ \\text{s}\\ \\le\\ ${td(graham(2),1)}\\ \\text{s}`, ms:5600},
    {t:'Contextos isolados', d:'$\\sum_i\\!\\left(c_0+iF\\right)\\ \\text{vs}\\ \\sum_i\\!\\left(\\kappa+c_s\\right)$', cap:`Cada subagente roda com <b>contexto isolado</b>: lê só o contrato (${nf(K,0)} tokens) e o próprio prompt de especialista (${nf(CS,0)}) e devolve um resumo de ${nf(R,0)}. Um monólito acumularia o rastro F = ${nf(F,0)} de cada subtarefa. Com ${NSUB} subtarefas: <b>${nf(mono(NSUB)/1000,1)} mil</b> contra <b>${nf(orch(NSUB)/1000,1)} mil</b> tokens de entrada. Para N pequeno (N &lt; ${NX}) o overhead de orquestrar não compensa.`,
      sym:[['F','tokens do rastro de uma subtarefa'],['\\kappa,\\,c_s','contrato e prompt do especialista'],['r','resumo devolvido ao supervisor']], ex:`\\textstyle\\sum_{i=0}^{${NSUB-1}}(c_0+iF)=${tt(mono(NSUB))}`, ms:5200},
    {t:'Verificação e conflito', d:'$|v_i-v_j|>\\tau\\Rightarrow\\text{re-run}(i)$', cap:`O <b>Verification Agent</b> tenta falsificar os artefatos antes da síntese. Quando dois especialistas divergem (PD do setor C: ${nf(V2,1)} % contra ${nf(V4,1)} %), o <b>Conflict Resolver</b> compara com a tolerância τ = ${nf(TAU,1)} pp e <b>re-executa só o ramo afetado</b> (t2, ${TK.t2} s) em vez do plano inteiro. Um crítico com detecção d reduz a taxa de erro efetiva de e para e(1−d).`,
      sym:[['d','probabilidade de o crítico detectar um erro'],['e','taxa de erro por subtarefa'],['\\tau','tolerância de divergência']], ex:`|${td(V2,1)}-${td(V4,1)}|=${td(Math.abs(V4-V2),1)}\\ \\text{pp}>${td(TAU,1)}\\ \\text{pp}`},
    {t:'Síntese rastreável', d:'$y=\\mathrm{compose}(\\{\\text{art}_i\\})$', cap:`O supervisor integra os artefatos numa resposta única e mantém a <b>proveniência</b>: cada seção aponta os subagentes e os artefatos de origem (t2′ é o re-run). O custo de tempo do conflito é visível: ${PAR} + ${TK.t2} = <b>${PAR + TK.t2} s</b>. Multi-agente só vale se a saída continuar auditável.`,
      sym:[['\\text{art}_i','artefato produzido pela subtarefa i'],['y','resposta final com proveniência']], ex:`T=${PAR}+${TK.t2}=${PAR+TK.t2}\\ \\text{s}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'s_0=(g,\\,c_0),\\qquad \\text{responsável}(y)=\\text{supervisor}', lbl:'o supervisor mantém o objetivo'},
    {n:1, tex:'g\\ \\to\\ \\{\\tau_i=(a_i,\\,D_i,\\,\\kappa_i)\\}_{i=1}^{N}', lbl:'decomposição em subtarefas testáveis'},
    {n:2, tex:'T_\\parallel=\\max_{\\pi\\in\\text{caminhos}(G)}\\ \\sum_{i\\in\\pi}t_i,\\qquad T_{seq}=\\sum_i t_i', lbl:'latência = caminho crítico do DAG', hot:[4]},
    {n:3, tex:'a_i^*=\\arg\\max_a\\ \\big[\\,w_c\\,\\mathrm{cap}(a,\\tau_i)+w_t\\,\\mathrm{conf}(a)-w_k\\,\\mathrm{custo}(a)\\,\\big]', lbl:'seleção do especialista'},
    {n:4, tex:'T_c\\ \\le\\ \\frac{\\sum_i t_i}{c}+\\Big(1-\\frac1c\\Big)\\,t_{max}', lbl:'limite de Graham com c workers'},
    {n:5, tex:'\\underbrace{\\textstyle\\sum_{i=0}^{N-1}(c_0+iF)}_{\\text{monólito}}\\quad\\text{vs}\\quad \\underbrace{N(\\kappa+c_s)+2c_0+Nr}_{\\text{orquestrado}}', lbl:'tokens de entrada: contexto acumulado × isolado', hot:[1]},
    {n:6, tex:'P(\\text{tudo correto})=\\big(1-e\\,(1-d)\\big)^{N}', lbl:'crítico com detecção d (re-run corrige)'},
    {n:6, tex:'|v_i-v_j|>\\tau\\ \\Rightarrow\\ \\text{re-run}(\\arg\\min_k\\,\\text{conf}_k)', lbl:'conflito e re-execução seletiva', hot:[7]}
  ],
  charts:[
    {name:'Tokens × nº de subtarefas', prov:'calc', note:`<b>Cálculo exato</b> com c₀ = ${nf(C0,0)}, F = ${nf(F,0)}, contrato ${nf(K,0)} + prompt ${nf(CS,0)}, resumo ${nf(R,0)}. Monólito: Σ(c₀ + iF), cresce com N². Orquestrado: N·(κ + c<sub>s</sub>) + 2c₀ + N·r, linear. O cruzamento está em <b>N = ${NX}</b>: abaixo disso orquestrar custa mais. Com N = 12: ${nf(mono(12)/1000,0)} mil contra ${nf(orch(12)/1000,0)} mil.`,
      fn: api => { const Ns = Array.from({length:12},(_,i)=>i+1);
        return DL.C.lines({series:[
          {name:'monólito (contexto acumulado)', pts:Ns.map(N=>[N, mono(N)/1000]), col:DL.SER[4], w:2.4},
          {name:'orquestrado (contextos isolados)', pts:Ns.map(N=>[N, orch(N)/1000]), col:DL.SER[0], w:2.4}],
          xmin:1, xmax:12, ymin:0, ymax:460, xt:[1,3,6,9,12], xl:'subtarefas (N)', yl:'tokens de entrada (mil)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' mil',
          marks:[{x:NX, label:'cruzamento N = '+NX}]})(api); }},
    {name:'Latência × paralelismo', prov:'calc', note:`<b>Cálculo exato</b> do escalonamento em lista (maior duração primeiro) das 4 subtarefas independentes (${SPEC.map(s=>s[2]).join(', ')} s) em c execuções simultâneas, mais o limite de Graham. Com c = 1 o makespan é ${makespan(1)} s; c = 2 dá ${makespan(2)} s; a partir de c = 4 ele para em ${makespan(4)} s, a maior subtarefa: mais paralelismo não ajuda além do caminho crítico.`,
      fn: api => { const Cs = [1,2,3,4,5,6];
        return DL.C.lines({series:[
          {name:'makespan (LPT)', pts:Cs.map(c=>[c, makespan(c)]), col:DL.SER[0], w:2.4},
          {name:'limite de Graham', pts:Cs.map(c=>[c, graham(c)]), col:DL.SER[1], w:1.8, dash:[5,4]},
          {name:'maior subtarefa (t_max)', pts:Cs.map(c=>[c, Math.max(...SPEC.map(s=>s[2]))]), col:'#8a96a3', w:1.4, dash:[2,3]}],
          xmin:1, xmax:6, ymin:0, ymax:150, xt:[1,2,3,4,5,6], xl:'execuções simultâneas (c)', yl:'makespan das 4 subtarefas (s)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)+' s'})(api); }},
    {name:'Crítico e erro', prov:'calc', note:`<b>Cálculo exato</b> de P(tudo correto) = (1 − e(1 − d))<sup>N</sup> com e = ${nf(ERR*100,0)} % de erro por subtarefa, independentes, e re-execução que corrige o que o crítico detecta (hipótese otimista). Com N = ${NSUB}: sem crítico ${nf(pok(NSUB,0)*100,0)} %; d = 0,5 dá ${nf(pok(NSUB,.5)*100,0)} %; d = 0,8 dá ${nf(pok(NSUB,.8)*100,0)} %. Erros se acumulam com N, e o crítico é o que segura a curva.`,
      fn: api => { const Ns = Array.from({length:12},(_,i)=>i+1);
        return DL.C.lines({series:[0,.5,.8].map((d,i)=>({name:'d = '+nf(d,1), pts:Ns.map(N=>[N, pok(N,d)*100]), col:DL.SER[[4,1,0][i]], w:2.2})),
          xmin:1, xmax:12, ymin:0, ymax:100, xt:[1,3,6,9,12], xl:'subtarefas (N)', yl:'P(resultado correto)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true})(api); }}
  ],
  cards:{
    oque:'O padrão supervisor + especialistas: um agente decompõe o objetivo num DAG de subtarefas, delega cada uma a um subagente com contrato e contexto isolados, executa os independentes em paralelo, verifica com um crítico e sintetiza com proveniência.',
    intuicao:'Dividir para não carregar tudo na mesma janela: cada especialista enxerga só o que precisa, o paralelismo troca soma por máximo, e o crítico separado evita que o autor corrija a si mesmo com o mesmo viés.',
    quando:'Subtarefas independentes e de contexto grande (pesquisa, análise, código, domínio), em que a latência importa. Para poucos passos curtos, um único agente com ferramentas é mais barato e mais simples.',
    limite:'O overhead fixo (decompor e sintetizar) só se paga para N acima do cruzamento; o subagente não vê o que os outros fizeram, então dependências ocultas quebram o plano; erros acumulam; depurar exige o trace de cada agente.',
    custo:'Tokens somam a entrada de cada subagente e as duas voltas do supervisor, mas evitam o crescimento quadrático do contexto único. A latência cai para o caminho crítico, limitada pela taxa de chamadas simultâneas.'
  },
  refs:[
    {k:'read', t:'Anthropic (2024). Building effective agents (orchestrator-workers, parallelization).', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK — Handoffs.', u:'https://openai.github.io/openai-agents-python/handoffs/'},
    {k:'soft', t:'OpenAI Agents SDK — Agents (agents as tools).', u:'https://openai.github.io/openai-agents-python/agents/'},
    {k:'soft', t:'Claude Code — Sub-agents.', u:'https://docs.claude.com/en/docs/claude-code/sub-agents'},
    {k:'paper', t:'Graham, R. L. (1969). Bounds on Multiprocessing Timing Anomalies. SIAM Journal on Applied Mathematics, 17(2), 416-429.', u:'https://doi.org/10.1137/0117039'}
  ],
  books:[['agentsapps','Sistemas multiagente: orquestração, delegação e avaliação'],['mas','Cooperação, coordenação e decomposição de tarefas entre agentes'],['aiagents','Construção prática de agentes e multiagentes'],['aieng','Avaliação e custo de sistemas agênticos']],
  flow:'subagent_arch'
});
})();
