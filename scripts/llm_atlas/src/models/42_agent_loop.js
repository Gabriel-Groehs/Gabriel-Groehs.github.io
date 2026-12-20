/* Agent Loop Architecture — o ciclo pensar–agir–observar de Yao et al. (2023), ReAct (ICLR 2023, arXiv:2210.03629), com a
   estrutura do Runner de SDKs de agentes (OpenAI Agents SDK: classificação do output em final, handoff ou tool calls; max turns;
   guardrail tripwire). Fórmulas: crescimento do contexto por turno, critérios de parada, retry com backoff exponencial e jitter
   (AWS Architecture Blog, "Exponential Backoff and Jitter") e acúmulo de erro P = Π s_i. Os números do exemplo (tokens, latências,
   taxas de falha) são ILUSTRATIVOS e todos saem das constantes abaixo; o gráfico de jitter é simulado com rng semeado. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
/* ---------- orçamento e run de exemplo ---------- */
const TMAX = 10, NTOK = 80000, TAU = 120, R = 4, B0 = .5, CAP = 8, F = .3, S1 = .95, NSTEP = 6, MAXREP = 3;
const KIND = ['tool', 'tool', 'tool', 'handoff', 'tool', 'final'];
const C0 = 4200, ACT = [240, 280, 220, 300, 260, 180], OBS = [1400, 1800, 900, 2100, 700, 0], LAT = [2.2, 6.1, 3.4, 4.0, 5.2, 2.9];
const CTX = []; { let c = C0; for (let t = 0; t < 6; t++){ CTX.push(c); c += ACT[t] + OBS[t]; } }
const CUM = CTX.reduce((a, v) => a + v, 0), TEL = LAT.reduce((a, v) => a + v, 0), OUT = ACT.reduce((a, v) => a + v, 0);
/* ---------- backoff ---------- */
const WIN = Array.from({length: R}, (_, k) => Math.min(CAP, B0 * Math.pow(2, k)));
const rr = U.rng(42), SAMP = WIN.map(w => rr() * w), EW = WIN.reduce((a, w) => a + w / 2, 0);
const pFail = (f, r) => Math.pow(f, r + 1), eAtt = (f, r) => (1 - Math.pow(f, r + 1)) / (1 - f);
const pRun = (s, n) => Math.pow(s, n);
/* ---------- jitter (pior caso: todos falham em todas as tentativas) ---------- */
const M = 40, BIN = .25, NB = 32;
const arr = jit => { const c = new Array(NB).fill(0), g = U.rng(7); for (let i = 0; i < M; i++){ let t = 0; for (let k = 0; k < R; k++){ t += jit ? g() * WIN[k] : WIN[k]; const b = Math.min(NB - 1, Math.floor(t / BIN)); c[b]++; } } return c; };
const NOJ = arr(false), JIT = arr(true), pkN = Math.max(...NOJ), pkJ = Math.max(...JIT);
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'agent_loop', name:'Agent Loop Architecture', full:'O ciclo de um agente: turno do modelo, classificação do output, execução, observação, estado, parada, retry e recuperação',
  year:2023, authors:'Yao et al. (ReAct) e Runner de SDKs de agentes', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`O laço é o motor iterativo do agente: o modelo emite um pensamento e uma ação, o runtime a classifica (final, handoff ou ferramentas), executa, anexa a observação ao estado e repete até uma condição formal de parada. No exemplo, ${nf(NSTEP,0)} turnos consomem ${nf(CUM,0)} tokens de entrada; e se cada passo acerta com ${nf(S1,2)}, a chance de acertar todos cai para ${nf(pRun(S1,NSTEP)*100,0)}%.`,
  diaTitle:'objetivo + estado + orçamento → turno do modelo → classificação → tools / handoff → observação → estado → parada | retry com backoff → recovery → resultado',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,st)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}"${st?` stroke="${st}"`:''} ${D.dat({s:n,n,hot:[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,o={})=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'#9aa7b5'}" stroke-width="${o.w||1}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s:n,n,hot:o.hot||[]})}/>`;
    const pl = (n,x,y,w,h,label)=>D.plate({x,y,w,h,label,tw:tw(label),s:n,n,hot:[n]})+Bd(x,y,n);
    const sb = D.sb;
    let g = '';
    /* 1 · objetivo, estado, orçamento */
    g += pl(0,18,22,296,168,'OBJETIVO, ESTADO, ORÇAMENTO');
    g += D.box({x:32,y:44,w:122,h:34,t:'objetivo g',sub:'conciliar a fatura F-2291',s:0,n:0,badge:false,fs:11,fs2:9.5});
    g += D.box({x:178,y:44,w:122,h:34,t:'estado '+'s'+sb('','t'),sub:'h · agente · n · tempo',s:0,n:0,badge:false,fs:11,fs2:9.5,c:'ghost'});
    g += D.edge([[154,61],[178,61]],{s:0,n:0,flow:false});
    g += T(32,100,'orçamento B (definido antes do 1º turno)',0,{c:'tmb',size:10});
    g += T(32,118,`T_max = ${nf(TMAX,0)} turnos`,0,{size:10.5}) + T(32,134,`N_tok = ${nf(NTOK,0)} tokens de entrada`,0,{size:10.5});
    g += T(32,150,`τ = ${nf(TAU,0)} s  ·  R = ${nf(R,0)} retries por ferramenta`,0,{size:10.5}) + T(32,166,`${nf(MAXREP,0)} ações idênticas = sem progresso`,0,{size:10.5});
    /* 2 · turno ReAct */
    g += pl(1,332,22,296,168,'TURNO: PENSAR → AGIR');
    g += T(346,46,'Thought: preciso do valor da fatura F-2291',1,{size:9.5});
    g += T(346,61,'Action:  buscar_fatura(id="F-2291")',1,{size:9.5});
    g += T(346,76,'Obs:     { "valor": 1280.50, "status": "aberta" }',1,{size:9.5});
    g += T(346,100,'o runtime classifica o output de cada turno',1,{c:'tmb',size:10});
    KIND.forEach((k,i)=>{ const x = 346 + i*46; g += D.box({x,y:110,w:42,h:22,t:k==='handoff'?'hand':k,s:1,n:1,badge:false,fs:9.5,rx:5,c:k==='final'?'dark':(k==='handoff'?'gold':'ghost')}) + T(x+21,148,'T'+(i+1),1,{a:'middle',size:9.5,c:'t2'}); });
    g += T(346,170,'tool · handoff · final: ramos do passo 3',1,{c:'t2',size:9.5});
    /* 3 · máquina de estados */
    g += pl(2,646,22,296,168,'MÁQUINA DE ESTADOS');
    ['INIT','MODEL','CLASSIFY','FINAL'].forEach((nm,i)=>{ const x = 660 + i*68, w = i===2?66:56; g += D.box({x,y:44,w,h:26,t:nm,s:2,n:2,badge:false,fs:9.5,rx:5,c:i===3?'dark':(i?'':'ghost')});
      if (i) g += D.edge([[x-12,57],[x,57]],{s:2,n:2,flow:false,r:0}); });
    [['CLASSIFY → TOOLS','tool_calls ≠ ∅'],['CLASSIFY → HANDOFF','handoff pedido'],['CLASSIFY → FINAL','output_type satisfeito'],['TOOLS|HANDOFF → APPEND','anexa obs., t ← t+1'],['APPEND → MODEL','novo turno'],['qualquer → STOP','tripwire ∨ orçamento']].forEach(([a,b],i)=>{ const y = 94 + i*15.5;
      g += T(660,y,a,2,{size:9.5,c:'t1'}) + T(930,y,b,2,{a:'end',size:9.5,c:'t2'}); });
    g += D.edge([[314,106],[332,106]],{s:1,n:1,flow:false}) + D.edge([[628,106],[646,106]],{s:2,n:2,flow:false});
    /* 4 · observação e contexto */
    g += pl(3,18,210,296,168,'OBSERVAÇÃO E CONTEXTO');
    g += T(34,238,'t',3,{size:9.5,c:'tmb'}) + T(110,238,'ctx_t',3,{a:'end',size:9.5,c:'tmb'}) + T(176,238,'ação',3,{a:'end',size:9.5,c:'tmb'}) + T(236,238,'obs',3,{a:'end',size:9.5,c:'tmb'}) + T(300,238,'Σ entrada',3,{a:'end',size:9.5,c:'tmb'});
    g += ln(32,244,302,244,3);
    let cum = 0;
    for (let t = 0; t < 6; t++){ cum += CTX[t]; const y = 258 + t*14.5;
      g += T(34,y,String(t+1),3,{size:9.5}) + T(110,y,nf(CTX[t],0),3,{a:'end',size:9.5}) + T(176,y,nf(ACT[t],0),3,{a:'end',size:9.5}) + T(236,y,t<5?nf(OBS[t],0):'—',3,{a:'end',size:9.5}) + T(300,y,nf(cum,0),3,{a:'end',size:9.5,c:'t1'}); }
    g += T(34,352,'ctx_t = c₀ + Σ (ação + obs), c₀ = '+nf(C0,0),3,{size:10,c:'tmb'});
    g += T(34,368,`Σ entrada = ${nf(CUM,0)} = ${nf(CUM/NTOK*100,0)}% de N_tok`,3,{size:10,c:'t2'});
    /* 5 · critérios de parada */
    g += pl(4,332,210,296,168,'CRITÉRIOS DE PARADA');
    [['turnos',NSTEP/TMAX,`${nf(NSTEP,0)} / ${nf(TMAX,0)}`],['tokens',CUM/NTOK,`${nf(CUM/1000,1)}k / ${nf(NTOK/1000,0)}k`],['tempo',TEL/TAU,`${nf(TEL,1)} s / ${nf(TAU,0)} s`],['retries',1/R,`1 / ${nf(R,0)}`],['sem progresso',1/MAXREP,`1 / ${nf(MAXREP,0)}`]].forEach(([nm,f,v],i)=>{ const y = 242 + i*20;
      g += T(346,y+9,nm,4,{size:10}) + `<rect x="436" y="${y}" width="100" height="11" rx="2" fill="none" stroke="#c3ccd6" ${D.dat({s:4,n:4,hot:[4]})}/>` + rc(436,y,100*Math.min(1,f),11,4,'var(--bc)',.8) + T(544,y+9,v,4,{size:9.5,c:'t1'}); });
    g += T(346,352,'stop = done ∨ t ≥ T_max ∨ Σn ≥ N_tok',4,{size:10,c:'tmb'});
    g += T(346,368,'∨ tempo ≥ τ ∨ tripwire ∨ sem progresso',4,{size:10,c:'tmb'});
    g += D.edge([[628,294],[646,294]],{s:5,n:5,flow:false}) + D.edge([[314,294],[332,294]],{s:4,n:4,flow:false});
    /* 6 · retry */
    g += pl(5,646,210,296,168,'RETRY COM BACKOFF');
    g += T(660,238,'espera antes de cada retry (janela e amostra)',5,{c:'t2',size:9.5});
    const kx = 36;
    WIN.forEach((w,k)=>{ const y = 246 + k*18;
      g += T(660,y+10,'retry '+(k+1),5,{size:9.5}) + `<rect x="722" y="${y}" width="${w*kx}" height="12" rx="2" fill="none" stroke="var(--bc)" stroke-dasharray="3 2" ${D.dat({s:5,n:5,hot:[5]})}/>` + rc(722,y,SAMP[k]*kx,12,5,'var(--bc)',.85) + T(930,y+10,nf(SAMP[k],2)+' s',5,{a:'end',size:9.5,c:'t1'}); });
    g += T(660,328,'espera ~ U(0; min(cap; b·2^k))',5,{size:9.5,c:'tmb'}) + T(660,342,`b = ${nf(B0,1)} s  ·  cap = ${nf(CAP,0)} s`,5,{size:9.5,c:'tmb'});
    g += T(660,358,`E[espera total] = ${nf(EW,2)} s  ·  tentativas: 1 + ${nf(R,0)}`,5,{size:9.5});
    g += T(660,372,`P(falha em todas) = ${nf(F,1)}^${R+1} = ${nf(pFail(F,R),4)}`,5,{size:9.5,c:'t2'});
    /* 7 · erro acumulado */
    g += pl(6,18,398,456,168,'ACÚMULO DE ERRO');
    const NS = [1,2,4,6,8,10,12], base = 528, hh = 84;
    g += rc(34,414,9,9,6,'var(--bc)',.85) + T(48,422,`s = ${nf(S1,2)} por passo`,6,{size:9.5,c:'t2'}) + rc(190,414,9,9,6,'#c7ced6',.95) + T(204,422,'s = 0,90 por passo',6,{size:9.5,c:'t2'});
    NS.forEach((n,i)=>{ const x = 40 + i*60, a = pRun(S1,n), b = pRun(.9,n);
      g += rc(x,base-a*hh,22,a*hh,6,'var(--bc)',.85) + rc(x+24,base-b*hh,22,b*hh,6,'#c7ced6',.95);
      g += T(x+11,base-a*hh-4,nf(a*100,0)+'%',6,{a:'middle',size:9,c:'t1'}) + T(x+35,base-b*hh-4,nf(b*100,0)+'%',6,{a:'middle',size:9,c:'t2'}) + T(x+23,base+13,'n = '+n,6,{a:'middle',size:9.5,c:'t2'}); });
    g += ln(34,base,462,base,6);
    g += T(34,556,'P(sucesso) = Π s_i = s^n: o erro composto cresce com o nº de passos',6,{size:9.5,c:'tmb'});
    g += D.edge([[474,482],[492,482]],{s:7,n:7,flow:false});
    /* 8 · recovery e resultado */
    g += pl(7,492,398,450,168,'RECOVERY E RESULTADO');
    [['retry','backoff, R = '+R],['fallback','outro modelo'],['clarificar','pede ao usuário'],['humano','aprova ou assume']].forEach(([a,b],i)=>{ const x = 508 + i*108; g += D.box({x,y:420,w:96,h:36,t:a,sub:b,s:7,n:7,badge:false,fs:10.5,fs2:9.5,c:i===3?'dark':'ghost'}); if (i) g += D.edge([[x-12,438],[x,438]],{s:7,n:7,flow:false,r:0}); });
    ['{ "final_output": "fatura conciliada: R$ 1.280,50",','  "last_agent": "conciliador",  "turns": '+NSTEP+',','  "stop_reason": "final_output",',`  "usage": { "input": ${nf(CUM,0)}, "output": ${nf(OUT,0)} },`,'  "trace_id": "run-7f3a" }'].forEach((t,i)=>{ g += T(508,482+i*15,t,7,{size:9.5,c:'t1'}); });
    g += T(508,558,'o caller recebe saída, último agente, estado e trace',7,{c:'t2',size:9.5});
    return g;
  },
  steps:[
    {t:'Objetivo, estado e orçamento', d:'$s_0=(g,h_0,B)$', cap:`Um run é um <b>estado executável</b>, não uma sequência de prompts. A entrada vira o objetivo g; o estado s<sub>t</sub> guarda histórico, agente atual, tokens e tempo; e o <b>orçamento</b> B (${nf(TMAX,0)} turnos, ${nf(NTOK,0)} tokens, ${nf(TAU,0)} s, ${nf(R,0)} retries) existe antes da primeira chamada ao modelo. Sem limite, a autonomia vira custo aberto.`,
      sym:[['g','objetivo do run'],['h_t','histórico: ações e observações até t'],['B','orçamento de turnos, tokens, tempo e retries']]},
    {t:'Turno: pensar e agir', d:'$(z_t,a_t)\\sim\\pi_\\theta(\\cdot\\mid c_t)$', cap:`No padrão <b>ReAct</b> o modelo intercala um <b>pensamento</b> z<sub>t</sub> (raciocínio em texto) e uma <b>ação</b> a<sub>t</sub> (chamada de ferramenta, handoff ou resposta final). O runtime executa a ação e devolve uma observação, que passa a fazer parte de c<sub>t+1</sub>. A decisão é probabilística; o que acontece com ela não é.`,
      sym:[['z_t','pensamento (texto de raciocínio)'],['a_t','ação estruturada'],['o_t','observação devolvida pelo ambiente']], ex:'c_{t+1}=c_t\\oplus(z_t,a_t,o_t)'},
    {t:'Máquina de estados', d:'$\\kappa(a_t)\\in\\{F,H,T\\}$', cap:`Quem classifica o output é o <b>runtime</b>, não o LLM: com <code>output_type</code> satisfeito o laço vai a FINAL; com handoff, troca o agente atual; com tool calls, despacha as ferramentas. Handoff e tools convergem em APPEND, que anexa o resultado ao estado e incrementa t. Qualquer estado pode ir a STOP por tripwire ou estouro de orçamento. No exemplo: ${KIND.map((k,i)=>'T'+(i+1)+' '+k).join(', ')}.`,
      sym:[['F,H,T','final, handoff, tool calls'],['\\kappa','função de classificação do output']]},
    {t:'Observação e contexto', d:'$c_t=c_0+\\sum_{i<t}(a_i+o_i)$', cap:`Cada turno acrescenta ação e observação ao contexto, e o <b>modelo relê tudo</b> na chamada seguinte, por isso a entrada acumulada é a soma dos contextos. Com c<sub>0</sub> = ${nf(C0,0)} e as observações da tabela, o contexto vai de ${nf(CTX[0],0)} a ${nf(CTX[5],0)} tokens no turno 6, e o total de entrada é ${nf(CUM,0)} (${nf(CUM/NTOK*100,0)}% do orçamento).`,
      sym:[['c_0','contexto fixo: sistema, tools, objetivo'],['\\textstyle\\sum_t c_t','tokens de entrada cobrados no run']], ex:`\\textstyle\\sum_{t=1}^{6}c_t=${tx(CUM,0)}`, ms:5200},
    {t:'Critérios de parada', d:'$\\text{stop}\\iff\\text{done}\\lor t\\ge T_{max}\\lor\\dots$', cap:`O laço termina por uma <b>condição formal</b>, não porque o modelo “pareceu acabar”: saída final válida, T<sub>max</sub>, tokens, tempo, tripwire de guardrail ou <b>detecção de laço</b> (a mesma ação repetida ${nf(MAXREP,0)} vezes). No instante do exemplo, nenhum limite foi atingido: ${nf(NSTEP,0)}/${nf(TMAX,0)} turnos, ${nf(CUM/NTOK*100,0)}% dos tokens e ${nf(TEL/TAU*100,0)}% do tempo.`,
      sym:[['T_{max}','máximo de turnos'],['N_{tok}','máximo de tokens de entrada acumulados'],['\\tau','limite de tempo de relógio']]},
    {t:'Retry com backoff', d:'$d_k\\sim U(0,\\min(c,b2^k))$', cap:`Falhas transitórias de ferramenta (timeout, 429, 503) pedem novo envio, mas com <b>backoff exponencial</b> e <b>jitter</b>: a janela de espera dobra (${WIN.map(w=>nf(w,1)).join('; ')} s) e o atraso é sorteado nela. Com probabilidade de falha f = ${nf(F,1)} por tentativa e R = ${nf(R,0)} retries, a chance de falhar em todas é f<sup>R+1</sup> = ${nf(pFail(F,R),4)}; a espera esperada é ${nf(EW,2)} s e o número esperado de tentativas, ${nf(eAtt(F,R),2)}.`,
      sym:[['b','atraso-base (s)'],['c','teto da janela (cap)'],['f','probabilidade de falha por tentativa']], ex:`f^{R+1}=${tx(F,1)}^{${R+1}}=${tx(pFail(F,R),4)}`},
    {t:'Acúmulo de erro', d:'$P=\\prod_i s_i=s^n$', cap:`Num laço sem verificação, a chance de acertar <b>todos</b> os passos é o produto das chances individuais. Com s = ${nf(S1,2)}, ${nf(NSTEP,0)} passos dão ${nf(pRun(S1,NSTEP)*100,0)}% e ${nf(20,0)} passos, ${nf(pRun(S1,20)*100,0)}%. Por isso o laço verifica, usa retry onde o erro é transitório e limita os turnos. É uma hipótese de independência: na prática erros se correlacionam.`,
      sym:[['s','probabilidade de acerto por passo'],['n','número de passos encadeados']], ex:`${tx(S1,2)}^{${NSTEP}}=${tx(pRun(S1,NSTEP),3)}`},
    {t:'Recovery e resultado', d:'$(y,\\,a_{last},\\,s_T,\\,\\text{trace})$', cap:`Quando o laço para por falha, o <b>recovery</b> escolhe a via mais barata que resolve: <b>retry</b> com backoff, <b>fallback</b> para outro modelo, <b>pedido de esclarecimento</b> ao usuário ou escalonamento para uma pessoa. Ao terminar, o caller recebe a saída, o último agente, o estado e o <b>trace</b> do run: ${nf(NSTEP,0)} turnos, ${nf(CUM,0)} tokens de entrada, ${nf(OUT,0)} de saída.`,
      sym:[['y','saída final do run'],['a_{last}','último agente ativo']], ms:5200}
  ],
  fm:[
    {n:1, tex:'(z_t,a_t)\\sim\\pi_\\theta(\\cdot\\mid c_t),\\quad o_t=\\mathrm{exec}(a_t),\\quad c_{t+1}=c_t\\oplus(z_t,a_t,o_t)', lbl:'ciclo ReAct'},
    {n:2, tex:'\\kappa(a_t)\\in\\{\\text{final},\\ \\text{handoff},\\ \\text{tool\\_calls}\\}\\ \\Rightarrow\\ s_{t+1}\\in\\{\\mathrm{FINAL},\\ \\mathrm{APPEND}\\}', lbl:'classificação feita pelo runtime'},
    {n:3, tex:'c_t=c_0+\\sum_{i<t}(a_i+o_i),\\qquad \\sum_{t=1}^{T}c_t=T\\,c_0+\\sum_{t=1}^{T}\\sum_{i<t}(a_i+o_i)', lbl:'contexto e entrada acumulada'},
    {n:4, tex:'\\mathrm{stop}_t\\iff \\mathrm{done}\\ \\lor\\ t\\ge T_{max}\\ \\lor\\ \\textstyle\\sum_{i\\le t}c_i\\ge N_{tok}\\ \\lor\\ \\hat\\tau_t\\ge\\tau\\ \\lor\\ \\mathrm{tripwire}', lbl:'critério de parada'},
    {n:5, tex:'d_k\\sim U\\big(0,\\ \\min(c,\\ b\\,2^{k})\\big),\\qquad \\mathbb{E}[W]=\\sum_{k=0}^{R-1}\\tfrac12\\min(c,\\ b\\,2^{k})', lbl:'backoff exponencial com jitter total', hot:[5]},
    {n:5, tex:'P(\\text{falhar em todas})=f^{R+1},\\qquad \\mathbb{E}[\\text{tentativas}]=\\dfrac{1-f^{R+1}}{1-f}', lbl:'quanto o retry compra'},
    {n:6, tex:'P(\\text{run correto})=\\prod_{i=1}^{n}s_i\\ \\overset{s_i=s}{=}\\ s^{n},\\qquad s=1-f^{R+1}', lbl:'acúmulo de erro, com retry por passo'},
    {n:7, tex:'\\text{resultado}=(y,\\ a_{last},\\ s_T,\\ \\text{trace}),\\quad \\text{recovery}:\\ \\text{retry}\\to\\text{fallback}\\to\\text{clarificar}\\to\\text{humano}', lbl:'contrato de saída e escada de recuperação'}
  ],
  charts:[
    {name:'P(sucesso) × passos', prov:'calc', note:`<b>Cálculo exato</b> de s<sup>n</sup>: chance de acertar todos os n passos se cada um acerta com probabilidade s, de forma independente. Para s = 0,95: ${nf(pRun(.95,NSTEP)*100,0)}% em ${nf(NSTEP,0)} passos, ${nf(pRun(.95,20)*100,0)}% em 20. Para s = 0,99 ainda são ${nf(pRun(.99,50)*100,0)}% em 50 passos. A hipótese de independência é otimista.`,
      fn: api => { const Ns = Array.from({length:50},(_,i)=>i+1);
        return DL.C.lines({series:[.99,.95,.9,.8].map((s,i)=>({name:'s = '+nf(s,2), pts:Ns.map(n=>[n,pRun(s,n)*100]), col:DL.SER[i], w:2.2})),
          xmin:1, xmax:50, ymin:0, ymax:100, xt:[1,10,20,30,40,50], xl:'passos encadeados n', yl:'P(todos corretos)', xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true,
          marks:[{x:NSTEP, label:'run do exemplo'}]})(api); }},
    {name:'Retry: P(run) × R', prov:'calc', note:`<b>Cálculo exato</b> da chance de completar ${nf(NSTEP,0)} passos quando cada passo falha de forma transitória com probabilidade f por tentativa e pode ser repetido até R vezes: (1 − f<sup>R+1</sup>)<sup>${NSTEP}</sup>. Com f = ${nf(F,1)}: sem retry ${nf(Math.pow(1-pFail(F,0),NSTEP)*100,0)}%; com R = ${nf(R,0)}, ${nf(Math.pow(1-pFail(F,R),NSTEP)*100,1)}%. Só vale para falhas transitórias; erro de raciocínio do modelo não se corrige repetindo a mesma chamada.`,
      fn: api => { const Rs = [0,1,2,3,4,5,6];
        return DL.C.lines({series:[.1,.3,.5].map((f,i)=>({name:'f = '+nf(f,1), pts:Rs.map(r=>[r,Math.pow(1-pFail(f,r),NSTEP)*100]), col:DL.SER[i], w:2.4})),
          xmin:0, xmax:6, ymin:0, ymax:100, xt:Rs, xl:'retries permitidos R', yl:`P(${NSTEP} passos ok)`, xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', endLabels:true})(api); }},
    {name:'Jitter: rajada de retries', prov:'sim', note:`<b>Simulação</b> com rng semeado (pior caso: ${nf(M,0)} clientes falham juntos e continuam falhando em todos os ${nf(R,0)} retries). Sem jitter, todos reenviam nos mesmos instantes (0,5; 1,5; 3,5 e 7,5 s) e o servidor recebe rajadas de até ${nf(pkN,0)} requisições por ${nf(BIN,2)} s. Com jitter total (atraso ~ U(0, janela)) o pico cai para ${nf(pkJ,0)}. É a razão de o jitter ser parte do padrão de backoff.`,
      fn: api => { const pts = c => c.map((v,i)=>[(i+.5)*BIN, v]);
        return DL.C.lines({series:[
          {name:'sem jitter', pts:pts(NOJ), col:DL.SER[4], w:2},
          {name:'com jitter total', pts:pts(JIT), col:DL.SER[0], w:2.2}],
          xmin:0, xmax:NB*BIN, ymin:0, ymax:Math.ceil(pkN*1.1/5)*5, xt:[0,2,4,6,8], xl:'tempo desde a falha (s)', yl:`reenvios por ${nf(BIN,2)} s`, xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,0)})(api); }}
  ],
  cards:{
    oque:'O motor iterativo de um agente: a cada turno o modelo pensa e age, o runtime classifica a saída, executa ferramentas ou delega, anexa a observação ao estado e decide se continua. Inclui orçamentos, tripwires, retry e a escada de recuperação.',
    intuicao:'O modelo propõe; o laço dispõe. Tudo que protege o sistema (limites, parada, retry, classificação) é código determinístico em volta de uma decisão probabilística, e cada volta paga de novo o contexto inteiro.',
    quando:'Tarefas de vários passos em que o próximo passo depende do resultado do anterior. Se a sequência é conhecida, um workflow fixo é mais barato e previsível; o laço de agente se justifica quando o caminho é incerto.',
    limite:'Erros compõem (s^n), o custo de entrada cresce com o quadrado dos turnos sem compactação, e o modelo pode repetir ações sem progresso. Retry só cura falhas transitórias, e jitter e backoff mal ajustados criam rajadas ou latência desnecessária.',
    custo:'Soma dos contextos de todos os turnos (entrada) mais as ações geradas (saída), mais a latência das ferramentas e das esperas de backoff. O orçamento de turnos, tokens e tempo é a principal alavanca de controle.'
  },
  refs:[
    {k:'paper', t:'Yao, S. et al. (2023). ReAct: Synergizing Reasoning and Acting in Language Models. ICLR 2023. arXiv:2210.03629.', u:'https://arxiv.org/abs/2210.03629'},
    {k:'paper', t:'Shinn, N. et al. (2023). Reflexion: Language Agents with Verbal Reinforcement Learning. NeurIPS 2023. arXiv:2303.11366.', u:'https://arxiv.org/abs/2303.11366'},
    {k:'paper', t:'Schick, T. et al. (2023). Toolformer: Language Models Can Teach Themselves to Use Tools. NeurIPS 2023. arXiv:2302.04761.', u:'https://arxiv.org/abs/2302.04761'},
    {k:'read', t:'Brooker, M. (2015). Exponential Backoff and Jitter. AWS Architecture Blog.', u:'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/'},
    {k:'soft', t:'OpenAI Agents SDK — Running agents (loop do Runner, max_turns, handoffs).', u:'https://openai.github.io/openai-agents-python/running_agents/'}
  ],
  books:[['aima','Agentes racionais: percepção, ação e ambiente'],['aiagents','Ações, memória e planejamento de agentes'],['releaseit','Timeouts, retries e circuit breakers'],['aieng','Agentes e avaliação de sistemas sobre foundation models']],
  flow:'agent_loop'
});
})();
