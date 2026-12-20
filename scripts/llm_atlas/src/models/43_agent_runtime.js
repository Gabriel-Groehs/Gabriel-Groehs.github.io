/* Single Agent Runtime — o núcleo de um agente individual: estado de sessão, memória recuperada, skills, montagem de contexto
   sob orçamento, hooks, integração de observações, guardrail de saída. Síntese arquitetural apoiada no OpenAI Agents SDK
   (agentes, runner, handoffs, guardrails), em MemGPT (Packer et al., 2023, arXiv:2310.08560), Generative Agents (Park et al., 2023,
   arXiv:2304.03442: pontuação de memória por relevância, recência e importância) e Lost in the Middle (Liu et al., 2023,
   arXiv:2307.03172: a ordem do contexto importa). A alocação de orçamento por segmento é uma política ILUSTRATIVA de
   max-min ponderado (water-filling): b_i = min(d_i, λ·w_i) com Σ b_i = orçamento disponível. Todos os números do exemplo
   (tokens, scores, pesos) são ILUSTRATIVOS e saem das constantes abaixo; o cálculo dos gráficos é exato. */
(function(){
const U = DL.util, nf = U.nf;
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}').replace('−', '-');
/* ---------- janela e segmentos ---------- */
const W = 32000, ROUT = 4000, SYS = 1200, TOOLS = 1800, OBSN = 3000, FIX = SYS + TOOLS;
const NSK = 20, TSK = 50, SKBODY = 3200, KMEM = 4, TMEM = 250, RAGD = 9000, TURN = 8, DELTA = 2000, HIST = DELTA * (TURN - 1);
const VAR = [['skills', NSK * TSK + SKBODY, 2], ['memória', KMEM * TMEM, 2], ['RAG', RAGD, 3], ['histórico', HIST, 3]];
function alloc(Wd, vars = VAR){
  const A = Wd - ROUT - FIX - OBSN; if (A <= 0) return {b: vars.map(() => 0), lam: 0};
  if (vars.reduce((a, v) => a + v[1], 0) <= A) return {b: vars.map(v => v[1]), lam: Infinity};
  let lo = 0, hi = 1e6; for (let i = 0; i < 80; i++){ const m = (lo + hi) / 2; (vars.reduce((a, v) => a + Math.min(v[1], m * v[2]), 0) > A) ? hi = m : lo = m; }
  return {b: vars.map(v => Math.min(v[1], lo * v[2])), lam: lo};
}
const AL = alloc(W), BH = AL.b[3];
const DEM = [SYS, TOOLS, ...VAR.map(v => v[1]), OBSN, ROUT], BUD = [SYS, TOOLS, ...AL.b, OBSN, ROUT];
const NAMES = ['sistema', 'tools', 'skills', 'memória', 'RAG', 'histórico', 'obs. atual', 'saída'];
const WFULL = ROUT + FIX + OBSN + VAR.reduce((a, v) => a + v[1], 0);
const DTOT = DEM.reduce((a, v) => a + v, 0), BTOT = BUD.reduce((a, v) => a + v, 0);
/* ---------- compactação ---------- */
const KEEP = 5000, RHO = .2;
const compact = h => KEEP + RHO * (h - KEEP);
/* ---------- memória ---------- */
const AMEM = .5, BMEM = .2, GMEM = .3, RH = .99;
const MEM = [['limite do C-118', .86, 6, .8], ['prefere PT-BR', .35, 400, .6], ['disputa de 2024', .72, 2200, .7], ['política de crédito', .64, 90, .9], ['café favorito', .08, 30, .1], ['ticket antigo', .41, 5000, .3]]
  .map(([n, s, h, im]) => ({n, s, h, im, rec: Math.pow(RH, h), sc: AMEM * s + BMEM * Math.pow(RH, h) + GMEM * im})).sort((a, b) => b.sc - a.sc);
/* ---------- skills ---------- */
const SKM = [['análise de crédito', .81], ['conciliação', .34], ['relatório em PDF', .12]], THETA = .5;
/* ---------- observação ---------- */
const RAWO = 6000, LOBS = 1500;
/* ---------- histórico por turno ---------- */
const HT = 16;
function histSim(T = HT, bh = BH){
  const none = [], fifo = [], cmp = []; let hn = 0, hf = 0, hc = 0, drop = 0, ncomp = 0;
  for (let t = 1; t <= T; t++){ hn += DELTA; hf += DELTA; hc += DELTA;
    if (hf > bh){ drop += hf - bh; hf = bh; } if (hc > bh){ hc = compact(hc); ncomp++; }
    none.push([t, hn]); fifo.push([t, hf]); cmp.push([t, hc]); }
  return {none, fifo, cmp, drop, ncomp};
}
const HS = histSim();
const tw = s => Math.round(7.1 * s.length + 22);

DL.model({
  id:'agent_runtime', name:'Single Agent Runtime Architecture', full:'O núcleo de um agente: estado, memória, skills, montagem de contexto sob orçamento, hooks, integração de observações e guardrails',
  year:2024, authors:'Síntese sobre OpenAI Agents SDK, MemGPT e Generative Agents', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`O runtime decide o que o modelo enxerga a cada turno. Numa janela de ${nf(W,0)} tokens, a demanda dos segmentos (${nf(DTOT,0)}) excede a capacidade, então o Context Builder aloca um orçamento por segmento (λ = ${nf(AL.lam,0)} tokens por peso) e o histórico de ${nf(HIST,0)} tokens é compactado para caber em ${nf(BH,0)}: sistema e tools ficam intactos, o resto é truncado ou resumido por política.`,
  diaTitle:'entrada + estado → memória e skills → Context Builder (orçamento por segmento) → truncar ou compactar → turno com hooks → integrar observação → guardrail → saída',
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
    /* 1 · entrada e estado */
    g += pl(0,18,22,296,168,'ENTRADA E ESTADO');
    g += D.tokens({x:32,y:42,words:['Qual','o','limite','do','C-118?'],w:50,h:22,gap:4,s:0,n:0});
    g += T(32,86,'run state (persistido a cada turno)',0,{c:'tmb',size:10});
    g += T(32,103,'run_id: r-7f3a · agente: atendimento',0,{size:9.5}) + T(32,118,`turno: ${nf(TURN,0)} · cliente: C-118`,0,{size:9.5}) + T(32,133,`histórico: ${nf(HIST,0)} tok · resumo: s2`,0,{size:9.5}) + T(32,148,'evidências: [src, hash]',0,{size:9.5});
    g += T(32,170,'sessão = identidade + variáveis + histórico',0,{c:'t2',size:10});
    /* 2 · memória */
    g += pl(1,332,22,296,168,'MEMÓRIA RECUPERADA');
    MEM.forEach((m,i)=>{ const y = 42 + i*16, top = i < KMEM;
      g += T(346,y+10,m.n,1,{size:9.5,c:top?'t1':'t2'}) + rc(462,y+1,m.sc*110,10,1,top?'var(--bc)':'#c7ced6',top?.85:.8) + T(462+m.sc*110+5,y+10,nf(m.sc,2),1,{size:9.5,c:top?'tmb':'t2'}) + (top?T(618,y+10,'✓',1,{a:'end',size:10,c:'tmb'}):''); });
    g += ln(344,42+KMEM*16-2,620,42+KMEM*16-2,1,{dash:'3 3'});
    g += T(346,152,'score = α·sim + β·ρ^Δh + γ·imp',1,{c:'tmb',size:10}) + T(346,168,`α, β, γ = ${nf(AMEM,1)}; ${nf(BMEM,1)}; ${nf(GMEM,1)} · top-k = ${nf(KMEM,0)} → ${nf(KMEM*TMEM,0)} tok`,1,{c:'t2',size:9.5});
    /* 3 · skills */
    g += pl(2,646,22,296,168,'SKILLS');
    const ks = 250 / (NSK*TSK + SKBODY);
    g += T(660,44,`índice: ${nf(NSK,0)} skills × ${nf(TSK,0)} tok, sempre no contexto`,2,{size:9.5,c:'t1'}) + rc(660,50,NSK*TSK*ks,9,2,'var(--bc)',.4);
    g += T(660,76,`corpo da skill ativada: ${nf(SKBODY,0)} tok`,2,{size:9.5,c:'t1'}) + rc(660,82,(NSK*TSK+SKBODY)*ks,9,2,'var(--bc)',.4) + rc(660+NSK*TSK*ks,82,SKBODY*ks,9,2,'var(--bc)',.9);
    g += T(660,112,'casamento com a tarefa (cos ≥ '+nf(THETA,1)+' carrega)',2,{c:'tmb',size:9.5});
    SKM.forEach(([n,s],i)=>{ const y = 118 + i*14, on = s >= THETA;
      g += T(660,y+9,n,2,{size:9.5,c:on?'t1':'t2'}) + rc(782,y,s*100,9,2,on?'var(--bc)':'#c7ced6',on?.85:.8) + T(782+s*100+5,y+9,nf(s,2)+(on?'  carrega':''),2,{size:9.5,c:on?'tmb':'t2'}); });
    g += T(660,172,'metadados → corpo → anexos, só quando preciso',2,{c:'t2',size:9.5});
    g += D.edge([[314,106],[332,106]],{s:1,n:1,flow:false}) + D.edge([[628,106],[646,106]],{s:2,n:2,flow:false});
    /* 4 · context builder */
    g += pl(3,18,210,610,168,'CONTEXT BUILDER: JANELA DE CONTEXTO');
    const k = 560 / 40000, x0 = 32, hu = i => D.hue(i + 1);
    const seg = (y, arr, n) => { let x = x0; arr.forEach((v,i)=>{ g += rc(x,y,v*k,16,n,hu(i),i===7?.35:.82,'#fff'); x += v*k; }); return x; };
    g += T(32,232,`demanda  ${nf(DTOT,0)} tok`,3,{size:10,c:'tmb'});
    seg(237,DEM,3);
    g += T(32,268,`alocado  ${nf(BTOT,0)} tok  (janela W = ${nf(W,0)})`,3,{size:10,c:'tmb'});
    seg(273,BUD,3);
    g += ln(x0+W*k,230,x0+W*k,296,3,{dash:'4 3',col:'#5f6b78',w:1.4});
    NAMES.forEach((nm,i)=>{ const cx = 32 + (i%4)*146, cy = 312 + Math.floor(i/4)*16, ch = DEM[i] !== BUD[i];
      g += rc(cx,cy-9,10,10,3,hu(i),i===7?.35:.82) + T(cx+15,cy,`${nm} ${nf(DEM[i],0)}${ch?'→'+nf(BUD[i],0):''}`,3,{size:9.5,c:ch?'tmb':'t1'}); });
    g += T(32,350,`b_i = min(d_i, λ·w_i),  Σ b_i = W − saída − fixos − obs. = ${nf(W-ROUT-FIX-OBSN,0)}`,3,{size:9.5,c:'t1'});
    g += T(32,366,`pesos w = (${VAR.map(v=>v[2]).join(', ')}) para skills, memória, RAG, histórico · λ = ${nf(AL.lam,0)}`,3,{size:9.5,c:'t2'});
    g += D.edge([[628,294],[646,294]],{s:4,n:4,flow:false});
    /* 5 · truncar ou compactar */
    g += pl(4,646,210,296,168,'TRUNCAR OU COMPACTAR');
    const k4 = 250 / HIST, cm = compact(HIST);
    g += T(660,236,`histórico: ${nf(HIST,0)} tok (orçamento ${nf(BH,0)})`,4,{size:9.5,c:'t1'}) + rc(660,240,(HIST-KEEP)*k4,11,4,'#8a96a3',.8) + rc(660+(HIST-KEEP)*k4,240,KEEP*k4,11,4,'var(--bc)',.85);
    g += T(660,266,`truncar (FIFO): perde ${nf(HIST-BH,0)} tok antigos`,4,{size:9.5,c:'t1'}) + rc(660+(HIST-BH)*k4,270,BH*k4,11,4,'var(--bc)',.85) + `<rect x="660" y="270" width="${(HIST-BH)*k4}" height="11" rx="2" fill="none" stroke="#c2416b" stroke-dasharray="3 2" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += T(660,296,`compactar: resumo ${nf(RHO*(HIST-KEEP),0)} + cauda ${nf(KEEP,0)} = ${nf(cm,0)}`,4,{size:9.5,c:'t1'}) + rc(660,300,RHO*(HIST-KEEP)*k4,11,4,'#8a96a3',.8) + rc(660+RHO*(HIST-KEEP)*k4,300,KEEP*k4,11,4,'var(--bc)',.85);
    [240,270,300].forEach(y=>{ g += ln(660+BH*k4,y-2,660+BH*k4,y+13,4,{dash:'3 3',col:'#5f6b78'}); });
    g += T(660+BH*k4,326,'b_h',4,{a:'middle',size:9.5,c:'t2'});
    g += T(660,346,'compacta se h &gt; b_h:  h′ = K + ρ·(h − K)',4,{size:9.5,c:'tmb'}) + T(660,360,`K = ${nf(KEEP,0)} · ρ = ${nf(RHO,1)} · b_h = ${nf(BH,0)}`,4,{size:9.5,c:'t1'}) + T(660,374,'o resumo guarda fatos; o FIFO os descarta',4,{size:9.5,c:'t2'});
    /* 6 · turno e hooks */
    g += pl(5,18,398,400,168,'TURNO DO MODELO E HOOKS');
    ['prompt','modelo','tool','obs'].forEach((nm,i)=>{ const x = 34 + i*96; g += D.box({x,y:410,w:80,h:24,t:nm,s:5,n:5,badge:false,fs:10,rx:6,c:i===1?'dark':'ghost'}); if (i) g += D.edge([[x-16,422],[x,422]],{s:5,n:5,flow:false,r:0}); });
    g += T(34,458,'evento',5,{size:9.5,c:'tmb'}) + T(144,458,'hook (código determinístico)',5,{size:9.5,c:'tmb'}) + T(402,458,'efeito',5,{a:'end',size:9.5,c:'tmb'});
    g += ln(32,463,404,463,5);
    [['UserPromptSubmit','injeta data e cliente','modifica'],['PreToolUse','nega SQL com DELETE','nega'],['PostToolUse','oculta CPF na saída','modifica'],['Stop','exige testes verdes','bloqueia']].forEach(([a,b,c],i)=>{ const y = 479 + i*16;
      g += T(34,y,a,5,{size:9.5,c:'t1'}) + T(144,y,b,5,{size:9.5}) + T(402,y,c,5,{a:'end',size:9.5,c:c==='nega'||c==='bloqueia'?'tmb':'t2'}); });
    g += T(34,556,'hooks rodam em pontos fixos do ciclo, fora do modelo',5,{c:'t2',size:9.5});
    g += D.edge([[418,482],[434,482]],{s:6,n:6,flow:false});
    /* 7 · integração */
    g += pl(6,434,398,254,168,'ESTADO E INTEGRAÇÃO');
    g += T(448,424,`bruto ${nf(RAWO,0)} tok`,6,{size:9.5,c:'t2'}) + rc(540,415,RAWO*.024,10,6,'#c7ced6',.9);
    g += T(448,442,`o~ ${nf(LOBS,0)} tok`,6,{size:9.5,c:'tmb'}) + rc(540,433,LOBS*.024,10,6,'var(--bc)',.85);
    ['normaliza','reconcilia','evidência'].forEach((nm,i)=>{ const x = 448 + i*76; g += D.box({x,y:456,w:68,h:24,t:nm,s:6,n:6,badge:false,fs:9.5,rx:6,c:'ghost'}); if (i) g += D.edge([[x-8,468],[x,468]],{s:6,n:6,flow:false,r:0}); });
    g += T(448,500,'h'+sb('','t+1')+' = h'+sb('','t')+' ⊕ (a'+sb('','t')+', õ'+sb('','t')+')',6,{size:9.5,c:'tmb'});
    g += T(448,517,'checkpoint no estado do run',6,{size:9.5,c:'t1'}) + T(448,533,`injeção em obs. é removida (|õ| ≤ ${nf(LOBS,0)})`,6,{size:9.5,c:'t2'}) + T(448,549,'antes de alterar a sessão ou o contexto',6,{size:9.5,c:'t2'});
    g += D.edge([[688,482],[704,482]],{s:7,n:7,flow:false});
    /* 8 · guardrail */
    g += pl(7,704,398,238,168,'GUARDRAIL E SAÍDA');
    ['schema JSON válido','citações presentes','sem dados pessoais','regra de negócio'].forEach((t,i)=>{ g += T(720,432+i*17,'✓',7,{size:10,c:'tmb'}) + T(736,432+i*17,t,7,{size:9.5,c:'t1'}); });
    g += D.box({x:718,y:502,w:210,h:40,t:'Final Output',sub:'{ "limite": 45000, "fonte": "m1" }',s:7,n:7,badge:false,fs:11.5,fs2:9.5,c:'dark'});
    g += T(720,558,'falha: 1 reparo e nova validação',7,{size:9.5,c:'t2'});
    return g;
  },
  steps:[
    {t:'Entrada e estado', d:'$s_t=(\\text{id},v,h_t)$', cap:`Um agente começa com <b>estado</b>, não só com prompt: a entrada se junta à sessão (identidade do run, variáveis como o cliente C-118, histórico de ${nf(HIST,0)} tokens e ponteiros de resumo) e tudo é persistido a cada turno em <b>checkpoint</b>, o que permite retomar, auditar e reexecutar.`,
      sym:[['\\text{id}','identificador do run'],['v','variáveis do workflow'],['h_t','histórico até o turno t']]},
    {t:'Memória recuperada', d:'$\\alpha\\cos+\\beta\\rho^{\\Delta h}+\\gamma\\,\\mathrm{imp}$', cap:`A <b>memória</b> não entra inteira: cada item recebe um score que combina <b>relevância</b> (similaridade com a tarefa), <b>recência</b> (decaimento ρ<sup>Δh</sup>, com ρ = ${nf(RH,2)} por hora) e <b>importância</b>, como em Generative Agents. Com α, β, γ = ${nf(AMEM,1)}; ${nf(BMEM,1)}; ${nf(GMEM,1)}, entram os top-${nf(KMEM,0)} (${nf(KMEM*TMEM,0)} tokens): “${MEM[0].n}” vence com ${nf(MEM[0].sc,2)}.`,
      sym:[['\\rho','fator de decaimento por hora'],['\\Delta h','idade da memória em horas'],['\\mathrm{imp}','importância atribuída (0 a 1)']], ex:`${tx(AMEM,1)}\\cdot${tx(MEM[0].s,2)}+${tx(BMEM,1)}\\cdot${tx(MEM[0].rec,2)}+${tx(GMEM,1)}\\cdot${tx(MEM[0].im,1)}=${tx(MEM[0].sc,2)}`},
    {t:'Skills sob demanda', d:'$|\\text{meta}|\\ \\text{sempre};\\ |\\text{corpo}|\\ \\text{se ativa}$', cap:`Uma <b>skill</b> é um procedimento especializado empacotado. Só o índice (nome e descrição, ${nf(NSK*TSK,0)} tokens para ${nf(NSK,0)} skills) fica sempre no contexto; o <b>corpo</b> (${nf(SKBODY,0)} tokens) entra quando o casamento com a tarefa passa do limiar θ = ${nf(THETA,1)}. Aqui, “${SKM[0][0]}” (${nf(SKM[0][1],2)}) carrega; as outras duas, não: é a <b>divulgação progressiva</b>.`,
      sym:[['\\theta','limiar de ativação da skill'],['A','conjunto de skills ativadas']]},
    {t:'Context Builder', d:'$b_i=\\min(d_i,\\lambda w_i)$', cap:`A janela é um recurso escasso: de ${nf(W,0)} tokens, ${nf(ROUT,0)} ficam reservados para a saída e ${nf(FIX,0)} para sistema e tools, que nunca são cortados; a observação atual (${nf(OBSN,0)}) também é protegida. O restante (${nf(W-ROUT-FIX-OBSN,0)}) é dividido por <b>max-min ponderado</b>: a demanda total de ${nf(DTOT,0)} vira ${nf(BTOT,0)}, com RAG limitado a ${nf(AL.b[2],0)} e histórico a ${nf(AL.b[3],0)}. A ordem também importa: o modelo usa melhor o começo e o fim do contexto (Lost in the Middle).`,
      sym:[['d_i','demanda do segmento i'],['w_i','peso de prioridade'],['\\lambda','nível de água: solução de Σ b_i = disponível']], ex:`\\textstyle\\sum_i b_i=${tx(W-ROUT-FIX-OBSN,0)},\\ \\lambda=${tx(AL.lam,0)}`, ms:5600},
    {t:'Truncar ou compactar', d:'$h\'=K+\\rho\\,(h-K)$', cap:`O histórico de ${nf(HIST,0)} tokens não cabe em ${nf(BH,0)}. <b>Truncar</b> (FIFO) descarta os ${nf(HIST-BH,0)} mais antigos e perde fatos. <b>Compactar</b> mantém a cauda recente (K = ${nf(KEEP,0)}) literal e resume o resto com razão ρ = ${nf(RHO,1)}: resumo de ${nf(RHO*(HIST-KEEP),0)} + cauda = ${nf(compact(HIST),0)} tokens, dentro do orçamento. A compactação dispara quando h passa de b<sub>h</sub>.`,
      sym:[['K','cauda recente mantida literal'],['\\rho','razão de compressão do trecho antigo'],['b_h','orçamento do histórico']], ex:`${tx(KEEP,0)}+${tx(RHO,1)}\\,(${tx(HIST,0)}-${tx(KEEP,0)})=${tx(compact(HIST),0)}`},
    {t:'Turno do modelo e hooks', d:'$\\mathrm{exec}(a_t)\\ \\text{só se}\\ \\bigwedge_k h_k(a_t)\\ne\\text{deny}$', cap:`Com o contexto montado, o modelo emite a ação. <b>Hooks</b> são código determinístico em pontos fixos do ciclo: antes do prompt, antes e depois de cada ferramenta, ao parar. Podem <b>modificar</b> (injetar a data, ocultar um CPF), <b>negar</b> (bloquear um DELETE) ou <b>bloquear o fim</b> (exigir testes verdes). Protegem o sistema sem depender do julgamento do modelo.`,
      sym:[['h_k','hook k, que devolve allow, modify ou deny'],['a_t','ação proposta pelo modelo']]},
    {t:'Integração da observação', d:'$h_{t+1}=h_t\\oplus(a_t,\\tilde o_t)$', cap:`O resultado externo nunca entra bruto: o <b>Observation Integrator</b> normaliza (${nf(RAWO,0)} → ${nf(LOBS,0)} tokens), reconcilia com o estado, remove instruções injetadas e anexa a evidência (fonte e hash). Só depois a sessão é atualizada e o próximo turno começa. É a defesa contra <b>prompt injection</b> indireta vinda de ferramentas.`,
      sym:[['\\tilde o_t','observação normalizada'],['L_{obs}','teto de tokens por observação']], ex:`${tx(RAWO,0)}\\to${tx(LOBS,0)}\\ \\text{tokens}`},
    {t:'Guardrail e saída', d:'$\\mathrm{schema}\\land\\mathrm{pii}=0\\land\\mathrm{regra}$', cap:`A resposta só sai se passar nas verificações de saída: <b>schema</b> JSON válido, citações presentes, ausência de dados pessoais e regras de negócio. Se falhar, há um reparo e nova validação; persistindo a falha, o runtime escala. O resultado final fecha o contrato do run, com estado e trace para o caller.`,
      sym:[['y','saída candidata'],['\\mathrm{pii}(y)','quantidade de dados pessoais detectados']], ms:5200}
  ],
  fm:[
    {n:0, tex:'s_t=(\\text{id},\\ v,\\ h_t),\\qquad c_t=\\text{build}(s_t,\\ m_t,\\ \\text{skills}_t,\\ \\text{rag}_t)', lbl:'estado e contexto montado'},
    {n:1, tex:'\\mathrm{score}(m_j)=\\alpha\\cos(q,m_j)+\\beta\\,\\rho^{\\Delta h_j}+\\gamma\\,\\mathrm{imp}_j,\\quad \\alpha+\\beta+\\gamma=1', lbl:'ranking de memória (top-k entra no contexto)'},
    {n:2, tex:'c_{skills}=\\sum_{i=1}^{N}|\\text{meta}_i|+\\sum_{j\\in A}|\\text{corpo}_j|,\\qquad A=\\{j:\\cos(q,\\text{meta}_j)\\ge\\theta\\}', lbl:'divulgação progressiva de skills'},
    {n:3, tex:'b_i=\\min(d_i,\\ \\lambda\\,w_i),\\qquad \\sum_i b_i=W-R_{out}-c_{fixo}-o_{atual}', lbl:'orçamento por segmento (max-min ponderado)', hot:[3]},
    {n:4, tex:'h\'=\\begin{cases}h & h\\le b_h\\\\ K+\\rho\\,(h-K) & h>b_h\\end{cases}', lbl:'política de compactação do histórico'},
    {n:5, tex:'\\mathrm{exec}(a_t)\\ \\text{só se}\\ \\bigwedge_{k}\\ \\mathrm{hook}_k(a_t)\\neq\\text{deny}', lbl:'hooks como portões determinísticos'},
    {n:6, tex:'\\tilde o_t=\\mathrm{norm}(o_t),\\ |\\tilde o_t|\\le L_{obs};\\qquad h_{t+1}=h_t\\oplus(a_t,\\tilde o_t)', lbl:'integração da observação'},
    {n:7, tex:'y\\ \\text{liberado}\\iff \\mathrm{schema}(y)\\ \\land\\ \\mathrm{pii}(y)=0\\ \\land\\ \\mathrm{regra}(y)', lbl:'guardrail de saída'}
  ],
  charts:[
    {name:'Orçamento × janela W', prov:'calc', note:`<b>Cálculo exato</b> da alocação max-min ponderada (λ por bisseção) para janelas de 12 a 64 mil tokens, com saída (${nf(ROUT,0)}), sistema e tools (${nf(FIX,0)}) e observação atual (${nf(OBSN,0)}) fixos e as demandas do diagrama. Com W = ${nf(W,0)}, RAG recebe ${nf(AL.b[2],0)} de ${nf(RAGD,0)} e o histórico, ${nf(AL.b[3],0)} de ${nf(HIST,0)}. A partir de cerca de ${nf(WFULL/1000,1)} mil tokens, tudo cabe e a política deixa de cortar.`,
      fn: api => { const Ws = Array.from({length:27},(_,i)=>12000+i*2000);
        const ser = (i,nm,col)=>({name:nm, pts:Ws.map(w=>[w/1000, alloc(w).b[i]/1000]), col, w:2.3});
        return DL.C.lines({series:[ser(2,'RAG',DL.SER[0]), ser(3,'histórico',DL.SER[1]), ser(0,'skills',DL.SER[2]), ser(1,'memória',DL.SER[3])],
          xmin:12, xmax:64, ymin:0, ymax:16, xt:[12,24,32,40,52,64], xl:'janela W (mil tokens)', yl:'orçamento do segmento (mil tokens)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2)+' mil', endLabels:true,
          marks:[{x:W/1000, label:'W = 32 mil'}]})(api); }},
    {name:'Histórico × turno', prov:'calc', note:`<b>Cálculo exato</b> do histórico em tokens quando cada turno acrescenta ${nf(DELTA,0)} e o orçamento é b<sub>h</sub> = ${nf(BH,0)}. Sem política o contexto cresce sem limite; o <b>FIFO</b> fica travado em b<sub>h</sub>, mas em ${nf(HT,0)} turnos descarta ${nf(HS.drop,0)} tokens de histórico; a <b>compactação</b> (K = ${nf(KEEP,0)}, ρ = ${nf(RHO,1)}) oscila em dente de serra, com ${nf(HS.ncomp,0)} compactações, e mantém a cauda literal mais um resumo.`,
      fn: api => DL.C.lines({series:[
          {name:'sem política', pts:HS.none, col:DL.SER[4], w:2},
          {name:'truncar (FIFO)', pts:HS.fifo, col:DL.SER[1], w:2.2},
          {name:'compactar', pts:HS.cmp, col:DL.SER[0], w:2.4},
          {name:'orçamento b_h', pts:[[1,BH],[HT,BH]], col:'#8a96a3', w:1.3, dash:[5,4]}],
          xmin:1, xmax:HT, ymin:0, ymax:Math.max(...HS.none.map(p=>p[1])), xt:[1,4,8,12,16], xl:'turno', yl:'histórico no contexto (tokens)', xf:v=>nf(v,0), yf:v=>nf(v/1000,0)+' mil', tf:v=>nf(v,0)+' tok'})(api)},
    {name:'Ranking de memória', prov:'calc', note:`<b>Cálculo exato</b> do score α·sim + β·ρ<sup>Δh</sup> + γ·imp para as ${nf(MEM.length,0)} memórias candidatas (α, β, γ = ${nf(AMEM,1)}; ${nf(BMEM,1)}; ${nf(GMEM,1)}; ρ = ${nf(RH,2)} por hora). A linha tracejada é o corte do top-${nf(KMEM,0)}. “${MEM[2].n}” (similaridade ${nf(MEM[2].s,2)}) entra, mas “${MEM[4].n}” e “${MEM[5].n}” ficam de fora: a recência de ${nf(MEM[5].h,0)} h vale só ${nf(MEM[5].rec,3)}.`,
      fn: api => DL.C.bars({cats:MEM.map(m=>m.n), series:[{name:'score', vals:MEM.map(m=>m.sc), col:DL.SER[0], colf:i=>i<KMEM?DL.SER[0]:'#c3ccd6'}], dec:3, max:1, hl:[0,1,2,3], ref:{v:MEM[KMEM-1].sc, label:'corte top-'+KMEM}, xl:'score de memória', catHead:'Memória',
        tipx:i=>`sim ${nf(MEM[i].s,2)} · recência ${nf(MEM[i].rec,3)} · importância ${nf(MEM[i].im,1)}`})(api)}
  ],
  cards:{
    oque:'O núcleo de um agente individual: estado de sessão, recuperação de memória e de skills, montagem do contexto sob orçamento, hooks de política, integração de observações e validação de saída. É o que decide o que o modelo vê e o que ele pode fazer em cada turno.',
    intuicao:'O contexto é um orçamento, não um arquivo: cada segmento disputa tokens limitados, e o runtime decide o que cabe, o que é resumido e o que fica de fora. Políticas e hooks ficam em código, não no prompt, para valerem mesmo quando o modelo erra.',
    quando:'Em qualquer agente com mais de um turno ou mais de uma fonte de contexto (memória, RAG, skills). Para uma chamada isolada, um prompt montado à mão basta; o runtime se paga quando o histórico e as ferramentas crescem.',
    limite:'A política de orçamento (pesos, K, ρ) é heurística e precisa de avaliação; resumos podem perder fatos, e o modelo pode ignorar o meio do contexto. Memória mal pontuada recupera o irrelevante, e hooks demais viram latência e conflito.',
    custo:'Tokens de entrada repetidos a cada turno (o contexto montado), mais chamadas de recuperação e de resumo. A compactação troca uma chamada extra ao modelo por menos tokens nos turnos seguintes; o checkpoint adiciona escrita em armazenamento a cada turno.'
  },
  refs:[
    {k:'paper', t:'Packer, C. et al. (2023). MemGPT: Towards LLMs as Operating Systems. arXiv:2310.08560.', u:'https://arxiv.org/abs/2310.08560'},
    {k:'paper', t:'Park, J. S. et al. (2023). Generative Agents: Interactive Simulacra of Human Behavior. UIST 2023. arXiv:2304.03442.', u:'https://arxiv.org/abs/2304.03442'},
    {k:'paper', t:'Liu, N. F. et al. (2023). Lost in the Middle: How Language Models Use Long Contexts. TACL 2024. arXiv:2307.03172.', u:'https://arxiv.org/abs/2307.03172'},
    {k:'paper', t:'Yao, S. et al. (2023). ReAct: Synergizing Reasoning and Acting in Language Models. ICLR 2023. arXiv:2210.03629.', u:'https://arxiv.org/abs/2210.03629'},
    {k:'soft', t:'OpenAI Agents SDK — Agents, Running agents e Handoffs.', u:'https://openai.github.io/openai-agents-python/agents/'}
  ],
  books:[['aiagents','Memória, ferramentas e planejamento de agentes'],['prompteng','Montagem de contexto sob orçamento de tokens'],['aieng','Contexto, memória e agentes em sistemas sobre foundation models'],['agentsapps','Projeto de agentes: memória, orquestração e segurança']],
  flow:'agent_runtime'
});
})();
