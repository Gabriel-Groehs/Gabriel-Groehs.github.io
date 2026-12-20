/* Tracing & Observability Architecture — traces e spans para agentes. Modelo de dados: OpenTelemetry (trace_id de 128 bits,
   span_id de 64 bits, parent, atributos, propagação W3C Trace Context) e as semantic conventions para GenAI
   (gen_ai.operation.name, gen_ai.request.model, gen_ai.usage.input_tokens / output_tokens), que ainda são marcadas como
   experimentais na especificação. Amostragem head × tail e eval store: formalização didática do autor.
   Todos os números são ILUSTRATIVOS e saem das constantes abaixo: uma execução de 3.000 ms com 11 spans, três chamadas ao
   modelo (preços em US$ por milhão de tokens), taxa de erro e = 4 % e 200 casos de avaliação com 172 aprovados. As
   amostragens e a distribuição de durações vêm de SIMULAÇÃO com rng semeado. */
(function(){
const U = DL.util, nf = U.nf;
const tw = s => Math.round(7.1 * s.length + 22);
const tx = (v, d = 2) => nf(v, d).replace(/\./g, '\\,').replace(',', '{,}');
const KC = {task:'#5f6b78', turn:'#2f6db5', gen:'#d9822b', tool:'#13917f', hand:'#8a5cc7', agent:'#c2416b', guard:'#9a7420', custom:'#4b55b8'};
const KN = {task:'task', turn:'turn', gen:'generation', tool:'tool', hand:'handoff', agent:'agent', guard:'guardrail', custom:'custom'};
const PR = {A:[3, 15], B:[0.8, 4]};                       // US$ por milhão de tokens (entrada, saída)
/* nome, tipo, profundidade, início (ms), duração (ms), id, pai, {modelo, entrada, saída} */
const SP = [
  ['task runner.run','task',0,0,3000,'a1f0','—'],
  ['turn 1','turn',1,40,1260,'b2c4','a1f0'],
  ['chat modelo-A','gen',2,50,850,'c3d1','b2c4',{m:'A',i:6200,o:300}],
  ['tool buscar_contratos','tool',2,900,350,'d4e7','b2c4'],
  ['turn 2','turn',1,1300,1400,'e5b2','a1f0'],
  ['chat modelo-A','gen',2,1310,740,'f6a9','e5b2',{m:'A',i:8000,o:420}],
  ['handoff → analista','hand',2,2050,50,'07c3','e5b2'],
  ['agent analista','agent',2,2100,550,'18d8','e5b2'],
  ['chat modelo-B','gen',3,2110,490,'29e5','18d8',{m:'B',i:3000,o:500}],
  ['guardrail saída','guard',1,2700,200,'3af1','a1f0'],
  ['custom: contrato_validado','custom',1,2900,60,'4b06','a1f0']
].map(a => ({nm:a[0], k:a[1], d:a[2], t0:a[3], dur:a[4], id:a[5], par:a[6], g:a[7]}));
const TOT = SP[0].dur;
const own = s => s.g ? (s.g.i * PR[s.g.m][0] + s.g.o * PR[s.g.m][1]) / 1e6 : 0;
SP.forEach(s => { s.c = own(s); });
SP.forEach(s => { s.cum = s.c + SP.filter(c => c.par === s.id).reduce((a, c) => a + c.cum, 0); });          // filhos vêm depois do pai: refaz de trás para frente
for (let i = SP.length - 1; i >= 0; i--) SP[i].cum = SP[i].c + SP.filter(c => c.par === SP[i].id).reduce((a, c) => a + c.cum, 0);
const GEN = SP.filter(s => s.g), COST = SP[0].cum, TOKI = GEN.reduce((a, s) => a + s.g.i, 0), TOKO = GEN.reduce((a, s) => a + s.g.o, 0);
const ATTR = SP[5];
const usd = (v, d = 4) => 'US$ ' + nf(v, d);
/* custo por run × número de turnos (contexto crescente, como no laço agêntico) */
const C0 = 6000, DLT = 1800, OUTT = 400;
const costRun = (T, m) => { let s = 0; for (let t = 0; t < T; t++) s += ((C0 + t * DLT) * PR[m][0] + OUTT * PR[m][1]) / 1e6; return s; };
/* amostragem head × tail */
const E = 0.04, QH = 0.10;
const R0 = U.rng(56);
const GR = Array.from({length:100}, () => { const err = R0() < E, u = R0(); return {err, head:u < QH, tail:err || u < QH}; });
const NERR = GR.filter(x => x.err).length, HK = GR.filter(x => x.head).length, TK = GR.filter(x => x.tail).length;
const HKE = GR.filter(x => x.err && x.head).length, TKE = GR.filter(x => x.err && x.tail).length;
const NS = 20000;
function samp(q){ const r = U.rng(900 + Math.round(q * 1000)); let eh = 0, et = 0, ne = 0, sh = 0, st = 0;
  for (let i = 0; i < NS; i++){ const err = r() < E, u = r(); if (err) ne++; if (u < q){ sh++; if (err) eh++; } if (err || u < q){ st++; if (err) et++; } }
  return {h:[sh / NS * 100, eh / ne * 100], t:[st / NS * 100, et / ne * 100]}; }
const QS = [0.01, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1], SAMP = QS.map(samp);
/* eval store */
const NEV = 200, NOK = 172, PH = NOK / NEV, CI = 1.96 * Math.sqrt(PH * (1 - PH) / NEV);
/* distribuição de duração (lognormal) */
const R2 = U.rng(5656), NR = 5000, DUR = Array.from({length:NR}, () => Math.exp(Math.log(3000) + 0.45 * U.gauss(R2))).sort((a, b) => a - b);
const PCT = p => DUR[Math.min(NR - 1, Math.floor(p * NR))];
const BIN = 500, NB = 16, HIST = new Array(NB).fill(0); DUR.forEach(v => { HIST[Math.min(NB - 1, Math.floor(v / BIN))]++; });

DL.model({
  id:'trace_arch', name:'Tracing & Observability Architecture', full:'Traces e spans (OpenTelemetry), atributos GenAI, custo por span, amostragem head × tail e eval store',
  year:2024, authors:'Síntese do autor sobre OpenTelemetry (GenAI semantic conventions) e práticas de observabilidade', venue:'Expansão moderna (fora do livro)',
  tipo:'exp', apps:['agentes','gov'],
  summary:`Cada execução do agente vira um trace com um trace_id e uma árvore de spans (turno, geração, ferramenta, handoff, guardrail), cada um com span_id, pai, tempos e atributos GenAI (modelo, tokens). No exemplo, ${SP.length} spans cobrem ${nf(TOT,0)} ms e custam ${usd(COST)}; amostragem tail guarda ${TKE} dos ${NERR} traces com erro contra ${HKE} da amostragem head, e o eval store transforma falhas em casos de regressão.`,
  diaTitle:'traceparent → árvore de spans (Gantt) → atributos gen_ai.* → custo somado na árvore → amostragem head × tail → eval store e alertas',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'start',s:n,n,hot:[n],size:11},o||{}));
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity="${op||.85}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,col,dash)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#8a96a3'}" stroke-width="1.2"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[n]})}/>`;
    const sb = D.sb;
    let g = '';
    /* 1 · trace context */
    g += D.plate({x:18,y:18,w:300,h:150,label:'TRACE CONTEXT',tw:tw('TRACE CONTEXT'),s:0,n:0,hot:[0]});
    g += T(30,44,'cabeçalho traceparent (W3C), propagado entre serviços',0,{size:9.5,c:'t2'});
    [['00',26],['4bf92f35…4736',124],['00f067aa…02b7',92],['01',26]].forEach(([t,w],i,A)=>{ const x = 30 + A.slice(0,i).reduce((a,b)=>a+b[1],0);
      g += rc(x,54,w-2,22,0,'var(--bc)',[.12,.3,.2,.12][i]) + T(x+(w-2)/2,69,t,0,{a:'middle',size:9.5,c:'t1'}); });
    [['ver.',26],['trace_id · 128 bit',124],['span_id · 64 bit',92],['flags',26]].forEach(([t,w],i,A)=>{ const x = 30 + A.slice(0,i).reduce((a,b)=>a+b[1],0); g += T(x+(w-2)/2,92,t,0,{a:'middle',size:9,c:'t2'}); });
    g += T(30,116,'trace_id: o mesmo em todos os spans do run',0,{size:10});
    g += T(30,132,'span_id: único; parent_id forma a árvore',0,{size:10});
    g += T(30,152,`neste run: ${SP.length} spans, 1 trace_id`,0,{size:10.5,c:'tmb'});
    g += Bd(18,18,0);
    /* 2 · gantt */
    g += D.plate({x:336,y:18,w:606,h:336,label:'SPANS · GANTT DO RUN',tw:tw('SPANS · GANTT DO RUN'),s:1,n:1,hot:[1]});
    const gx = 618, gw = 310, ks = gw / TOT;
    g += T(350,46,'span',1,{size:9.5,c:'tmb'}) + T(500,46,'id',1,{size:9.5,c:'tmb'}) + T(534,46,'pai',1,{size:9.5,c:'tmb'}) + T(606,46,'dur (ms)',1,{a:'end',size:9.5,c:'tmb'});
    SP.forEach((s,i)=>{ const y = 58 + i*21;
      g += (i%2?'':rc(346,y-3,590,19,1,'#8a96a3',.07)) + T(350+s.d*9,y+11,s.nm,1,{size:9.5,c:i?'t1':'tmb'}) + T(500,y+11,s.id,1,{size:9.5,c:'t2'}) + T(534,y+11,s.par,1,{size:9.5,c:'t2'}) + T(606,y+11,nf(s.dur,0),1,{a:'end',size:9.5})
         + rc(gx+s.t0*ks,y+1,Math.max(2.5,s.dur*ks),13,1,KC[s.k],.8); });
    const ay = 58 + SP.length*21 + 4;
    g += ln(gx,ay,gx+gw,ay,1);
    [0,1000,2000,3000].forEach(v=>{ g += ln(gx+v*ks,ay,gx+v*ks,ay+4,1) + T(gx+v*ks,ay+16,v?nf(v,0):'0',1,{a:'middle',size:9.5,c:'t2'}); });
    g += T(gx+gw,ay+30,'ms desde o início do trace',1,{a:'end',size:9.5,c:'t2'});
    Object.keys(KC).forEach((k,i)=>{ const x = 350 + i*72; g += rc(x,326,9,9,1,KC[k],.85) + T(x+13,335,KN[k],1,{size:9.5,c:'t2'}); });
    g += Bd(336,18,1);
    /* 3 · atributos */
    g += D.plate({x:18,y:184,w:300,h:170,label:'ATRIBUTOS GenAI',tw:tw('ATRIBUTOS GenAI'),s:2,n:2,hot:[2]});
    g += T(30,210,`span ${ATTR.id} · ${ATTR.nm}`,2,{size:9.5,c:'tmb'});
    [['gen_ai.operation.name','chat'],['gen_ai.request.model','modelo-A'],['gen_ai.usage.input_tokens',nf(ATTR.g.i,0)],['gen_ai.usage.output_tokens',nf(ATTR.g.o,0)],['gen_ai.response.finish_reasons','["tool_calls"]'],['parent_span_id',ATTR.par+' (turn 2)'],['duração',nf(ATTR.dur,0)+' ms']].forEach(([k,v],i)=>{ const y = 232 + i*16;
      g += T(30,y,k,2,{size:9.5,c:'t2'}) + T(300,y,v,2,{a:'end',size:9.5,c:'tmb'}); });
    g += Bd(18,184,2);
    /* 4 · custo */
    g += D.plate({x:18,y:370,w:300,h:196,label:'CUSTO POR SPAN',tw:tw('CUSTO POR SPAN'),s:3,n:3,hot:[3]});
    const mx = Math.max(...GEN.map(s=>s.c)), kc = 100 / mx;
    GEN.forEach((s,i)=>{ const y = 396 + i*30;
      g += T(30,y+10,`${s.id} · modelo-${s.g.m}`,3,{size:9.5,c:'t1'}) + rc(138,y,s.c*kc,12,3,'var(--bc)',.3+.2*i) + T(138+s.c*kc+5,y+10,usd(s.c),3,{size:9.5,c:'tmb'});
      g += T(30,y+23,`in ${nf(s.g.i,0)} · out ${nf(s.g.o,0)} tokens`,3,{size:9.5,c:'t2'}); });
    g += T(30,500,`raiz (soma dos filhos): ${usd(COST)}`,3,{size:10.5,c:'tmb'});
    g += T(30,518,`preços US$/Mtok  A: ${PR.A[0]} / ${PR.A[1]}  ·  B: ${nf(PR.B[0],1)} / ${PR.B[1]}`,3,{size:9.5,c:'t2'});
    g += T(30,534,`${nf(TOKI,0)} tokens de entrada e ${nf(TOKO,0)} de saída`,3,{size:9.5,c:'t2'});
    g += T(30,550,'o custo do pai é a soma dos filhos',3,{size:9.5,c:'t2'});
    g += Bd(18,370,3);
    /* 5 · amostragem */
    g += D.plate({x:336,y:370,w:300,h:196,label:'AMOSTRAGEM HEAD × TAIL',tw:tw('AMOSTRAGEM HEAD × TAIL'),s:4,n:4,hot:[4]});
    [['head: ' + nf(QH*100,0) + ' % ao acaso',350,'head'],['tail: erro ou ' + nf(QH*100,0) + ' %',484,'tail']].forEach(([t,x0,k])=>{ g += T(x0,396,t,4,{size:9.5,c:'tmb'});
      GR.forEach((s,i)=>{ const cx = x0 + (i%10)*11, cy = 406 + Math.floor(i/10)*11, kept = s[k];
        g += `<rect x="${cx}" y="${cy}" width="9" height="9" rx="2" fill="${s.err?'#c2416b':'#8a96a3'}" fill-opacity="${kept?.95:.16}" ${D.dat({s:4,n:4,hot:[4]})}/>`; }); });
    g += T(350,532,`guarda ${HKE} de ${NERR} erros`,4,{size:9.5,c:'t1'}) + T(484,532,`guarda ${TKE} de ${NERR} erros`,4,{size:9.5,c:'tmb'});
    g += T(350,547,`armazena ${HK} de 100`,4,{size:9.5,c:'t2'}) + T(484,547,`armazena ${TK} de 100`,4,{size:9.5,c:'t2'});
    g += T(350,560,'quadrado cheio = guardado; vermelho = erro',4,{size:9,c:'t2'});
    g += Bd(336,370,4);
    /* 6 · eval store */
    g += D.plate({x:654,y:370,w:288,h:196,label:'EVAL STORE E ALERTAS',tw:tw('EVAL STORE E ALERTAS'),s:5,n:5,hot:[5]});
    g += T(668,396,'caso',5,{size:9.5,c:'tmb'}) + T(738,396,'trace',5,{size:9.5,c:'tmb'}) + T(820,396,'sucesso',5,{size:9.5,c:'tmb'}) + T(920,396,'ground.',5,{a:'end',size:9.5,c:'tmb'});
    [['c-001','4bf9',1,.92],['c-002','7a31',0,.41],['c-003','9d02',1,.88],['c-004','e61c',1,.95]].forEach(([c,t,ok,gr],i)=>{ const y = 412 + i*15;
      g += T(668,y,c,5,{size:9.5,c:'t1'}) + T(738,y,t,5,{size:9.5,c:'t2'}) + T(838,y,ok?'✓':'✗',5,{a:'middle',size:10.5,c:ok?'t2':'tmb'}) + T(920,y,nf(gr,2),5,{a:'end',size:9.5,c:ok?'t2':'tmb'}); });
    g += T(668,490,`N = ${NEV}: p̂ = ${nf(PH,2)} ± ${nf(CI,2)} (IC 95 %)`,5,{size:10,c:'tmb'});
    g += T(668,508,'alerta: p95 &gt; 4 s, custo +30 % ou p̂ &lt; 0,80',5,{size:9.5,c:'t1'});
    g += T(668,524,'replay: reexecuta o trace com o prompt novo',5,{size:9.5,c:'t2'});
    g += T(668,540,'falha → caso de regressão → próximo deploy',5,{size:9.5,c:'t2'});
    g += Bd(654,370,5);
    return g;
  },
  steps:[
    {t:'Trace context', d:'$\\texttt{00-}\\,\\text{trace\\_id}\\,\\texttt{-}\\,\\text{span\\_id}\\,\\texttt{-}\\,\\text{flags}$', cap:`O run nasce com um <b>trace_id</b> de 128 bits que o identifica de ponta a ponta. Cada operação ganha um <b>span_id</b> de 64 bits e carrega o id do pai. O contexto viaja entre processos e serviços no cabeçalho <b>traceparent</b> do W3C Trace Context (versão, trace_id, span_id do chamador e flags, incluindo a de amostragem). Sem propagar o contexto, os spans de um agente distribuído viram eventos soltos.`,
      sym:[['\\text{trace\\_id}','identifica o run inteiro (128 bit)'],['\\text{span\\_id}','identifica uma operação (64 bit)'],['\\text{flags}','bit de amostragem']]},
    {t:'Árvore de spans', d:'$s=(\\text{trace},\\text{id},\\text{pai},t_0,t_1)$', cap:`O run vira uma <b>árvore de spans</b>: a raiz (task) contém turnos; cada turno contém uma <b>geração</b> (chamada ao modelo), <b>ferramentas</b>, <b>handoffs</b> e <b>agentes</b>; guardrails e eventos customizados ficam sob a raiz. O Gantt mostra a duração e o aninhamento: os ${nf(TOT,0)} ms se dividem em turno 1 (${nf(SP[1].dur,0)} ms), turno 2 (${nf(SP[4].dur,0)} ms), guardrail (${nf(SP[9].dur,0)} ms) e o restante; modelo-A no turno 2 leva ${nf(SP[5].dur,0)} ms.`,
      sym:[['t_0,t_1','início e fim do span'],['\\mathrm{pai}','span_id do span que o contém']], ex:`\\mathrm{dur}=${nf(SP[5].t0+SP[5].dur,0)}-${nf(SP[5].t0,0)}=${nf(SP[5].dur,0)}\\ \\text{ms}`},
    {t:'Atributos GenAI', d:'$\\text{attrs}\\ni\\texttt{gen\\_ai.usage.*}$', cap:`Cada span carrega <b>atributos</b> chave-valor. As <b>semantic conventions</b> de GenAI do OpenTelemetry padronizam os nomes: <code>gen_ai.operation.name</code> (chat, execute_tool...), <code>gen_ai.request.model</code>, <code>gen_ai.usage.input_tokens</code>, <code>gen_ai.usage.output_tokens</code> e <code>gen_ai.response.finish_reasons</code>. Com nomes padronizados, qualquer backend soma tokens e custo sem conhecer o framework do agente (as convenções ainda são experimentais).`,
      sym:[['\\text{attrs}','mapa de atributos do span'],['n_{in},n_{out}','tokens de entrada e saída']], ex:`n_{in}=${nf(ATTR.g.i,0).replace('.','\\,')},\\ n_{out}=${ATTR.g.o}`},
    {t:'Custo por span', d:'$C(s)=p_{in}n_{in}+p_{out}n_{out}+\\sum_{c}C(c)$', cap:`O custo é calculado nas folhas de geração (preço por token vezes tokens) e <b>somado na árvore</b> até a raiz: modelo-A custa ${usd(GEN[0].c)} no turno 1 e ${usd(GEN[1].c)} no turno 2 (o contexto cresceu de ${nf(GEN[0].g.i,0)} para ${nf(GEN[1].g.i,0)} tokens), e o modelo-B do agente analista ${usd(GEN[2].c)}. Total do run: ${usd(COST)}. Ferramentas custam tempo, não tokens.`,
      sym:[['p_{in},p_{out}','preços por token'],['C(s)','custo acumulado do span e dos filhos']], ex:`C=${tx(GEN[0].c,4)}+${tx(GEN[1].c,4)}+${tx(GEN[2].c,4)}=${tx(COST,4)}`},
    {t:'Amostragem head × tail', d:'$P_{head}(\\text{erro})=q,\\ P_{tail}(\\text{erro})=1$', cap:`Guardar todos os traces é caro. Na amostragem <b>head</b> a decisão é tomada na raiz, antes de saber o resultado: com q = ${nf(QH*100,0)} %, só uma fração dos erros é retida (${HKE} de ${NERR} na amostra de 100). Na <b>tail</b> a decisão é tomada ao fim do trace e mantém todos os erros e lentos mais ${nf(QH*100,0)} % do resto (${TKE} de ${NERR}), armazenando ${TK} em vez de ${HK}; o custo é bufferizar o trace inteiro até decidir.`,
      sym:[['q','taxa de amostragem'],['e','taxa de erro dos traces']], ex:`${TKE}\\ \\text{de}\\ ${NERR}\\ \\text{erros contra}\\ ${HKE}`},
    {t:'Eval store e alertas', d:'$\\hat p\\pm1{,}96\\sqrt{\\hat p(1-\\hat p)/N}$', cap:`Traces com falha viram casos no <b>eval store</b>, com o trace_id de origem e as métricas de qualidade (sucesso da tarefa, groundedness). A taxa de sucesso tem incerteza: com N = ${NEV} casos e ${NOK} aprovados, a taxa observada é ${nf(PH,2)} ± ${nf(CI,2)} (IC de 95 %). Alertas olham p95 de latência, custo por run e queda da taxa de sucesso; o <b>replay</b> reexecuta o trace para achar a causa e o caso entra na regressão do próximo deploy.`,
      sym:[['\\hat p','taxa de sucesso observada'],['N','número de casos avaliados']], ex:`\\hat p=\\tfrac{${NOK}}{${NEV}}=${tx(PH,2)}\\pm${tx(CI,2)}`}
  ],
  fm:[
    {n:0, tex:'\\texttt{traceparent}=\\texttt{00-}\\,\\text{trace\\_id}_{128}\\,\\texttt{-}\\,\\text{span\\_id}_{64}\\,\\texttt{-}\\,\\text{flags}', lbl:'propagação de contexto (W3C)'},
    {n:1, tex:'s=(\\text{trace\\_id},\\ \\text{span\\_id},\\ \\text{pai},\\ t_0,\\ t_1,\\ \\text{attrs}),\\qquad \\mathrm{dur}(s)=t_1-t_0', lbl:'span'},
    {n:2, tex:'\\text{attrs}\\supset\\{\\texttt{gen\\_ai.request.model},\\ \\texttt{gen\\_ai.usage.*}\\}', lbl:'convenções GenAI'},
    {n:3, tex:'C(s)=p_{in}\\,n_{in}+p_{out}\\,n_{out}+\\textstyle\\sum_{c\\in\\mathrm{filhos}(s)}C(c)', lbl:'custo somado na árvore', hot:[3]},
    {n:3, tex:'C_T=\\textstyle\\sum_{t=0}^{T-1}\\big[p_{in}(c_0+t\\Delta)+p_{out}\\,n_{out}\\big]', lbl:'custo do run com contexto crescente'},
    {n:4, tex:'P_{head}(\\text{retém erro})=q,\\qquad P_{tail}(\\text{retém erro})=1', lbl:'amostragem'},
    {n:4, tex:'\\text{armazenado}_{tail}=e+(1-e)\\,q', lbl:'preço da tail: erros mais fração q do resto'},
    {n:5, tex:'\\hat p\\pm1{,}96\\sqrt{\\hat p\\,(1-\\hat p)/N}', lbl:'intervalo de confiança da taxa de sucesso (aprox. normal)', hot:[5]}
  ],
  charts:[
    {name:'Head × tail', prov:'sim', note:`<b>Simulação</b> (rng semeado, ${nf(NS,0)} traces por ponto, taxa de erro e = ${nf(E*100,0)} %). Eixo x: fração de traces armazenada (custo); eixo y: fração dos erros retida. Head é a diagonal: com 10 % de custo guarda ${nf(SAMP[3].h[1],0)} % dos erros. Tail retém ${nf(SAMP[3].t[1],0)} % dos erros com ${nf(SAMP[3].t[0],1)} % de armazenamento (e + (1 − e)·q = ${nf((E+(1-E)*QH)*100,1)} %).`,
      fn: api => DL.C.lines({series:[{name:'head', pts:SAMP.map(s=>[s.h[0],s.h[1]]), col:DL.SER[4], w:2.4},{name:'tail', pts:SAMP.map(s=>[s.t[0],s.t[1]]), col:DL.SER[2], w:2.4}],
        xmin:0, xmax:100, ymin:0, ymax:105, xt:[0,20,40,60,80,100], xl:'traces armazenados (% do total)', yl:'erros retidos (%)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1)})(api)},
    {name:'Custo × turnos', prov:'calc', note:`<b>Cálculo exato</b> de C<sub>T</sub> = Σ [p<sub>in</sub>(c₀ + tΔ) + p<sub>out</sub>·n<sub>out</sub>] com c₀ = ${nf(C0,0)}, Δ = ${nf(DLT,0)} e n<sub>out</sub> = ${nf(OUTT,0)} tokens por turno. O custo cresce com o quadrado dos turnos porque o contexto é reenviado: com 12 turnos o modelo-A custa ${usd(costRun(12,'A'),2)} e o modelo-B ${usd(costRun(12,'B'),2)}; com 24 turnos, ${usd(costRun(24,'A'),2)} e ${usd(costRun(24,'B'),2)}.`,
      fn: api => { const Ts = Array.from({length:30},(_,i)=>i+1);
        return DL.C.lines({series:[{name:'modelo-A (3 / 15)', pts:Ts.map(t=>[t,costRun(t,'A')]), col:DL.SER[1], w:2.4},{name:'modelo-B (0,8 / 4)', pts:Ts.map(t=>[t,costRun(t,'B')]), col:DL.SER[2], w:2.4}],
          xmin:1, xmax:30, ymin:0, ymax:Math.ceil(costRun(30,'A')), xt:[1,5,10,15,20,25,30], xl:'turnos do laço (T)', yl:'custo do run (US$)', xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>'US$ '+nf(v,2)})(api); }},
    {name:'Duração dos runs', prov:'sim', note:`<b>Simulação</b> (rng semeado, ${nf(NR,0)} runs, duração lognormal com mediana 3.000 ms e σ = 0,45). Percentis: p50 = ${nf(PCT(.5)/1000,1)} s, p95 = ${nf(PCT(.95)/1000,1)} s, p99 = ${nf(PCT(.99)/1000,1)} s. A última barra acumula a cauda acima de 7,5 s. A cauda longa é o motivo de alertar em p95, não na média (${nf(DUR.reduce((a,b)=>a+b,0)/NR/1000,1)} s).`,
      fn: api => DL.C.bars({cats:HIST.map((_,i)=>nf(i*BIN/1000,1)), series:[{name:'% dos runs', vals:HIST.map(c=>c/NR*100), col:DL.SER[0]}], horiz:false, dec:0, unit:'%', max:25, catHead:'Duração a partir de (s)', yl:'% dos runs', thick:16, labelAll:false})(api)}
  ],
  cards:{
    oque:'A camada de observabilidade de um agente: um trace por execução, spans hierárquicos (task, turno, geração, ferramenta, handoff, guardrail) com atributos GenAI, métricas e logs derivados, store de traces, avaliações, dashboards, alertas e replay.',
    intuicao:'Um agente é um programa que decide o próprio caminho; o trace é o registro desse caminho. Quando algo dá errado, a árvore de spans mostra qual decisão, qual ferramenta e quanto custou, em vez de adivinhar pelo texto final.',
    quando:'Desde o primeiro protótipo com ferramentas: sem traces não há como depurar, medir custo por tarefa, comparar prompts nem montar um conjunto de avaliação com casos reais.',
    limite:'Traces contêm prompts e dados pessoais (mascarar e controlar acesso); amostragem head perde erros raros; as convenções GenAI ainda estão em evolução; métricas de qualidade (groundedness, sucesso) dependem de avaliadores que também erram.',
    custo:`Armazenamento e rede proporcionais aos spans e ao tamanho dos atributos; tail sampling exige bufferizar o trace. No exemplo, ${TK} de 100 traces guardados com tail contra ${HK} com head para reter ${TKE} em vez de ${HKE} erros.`
  },
  refs:[
    {k:'soft', t:'OpenTelemetry. Semantic conventions for generative AI systems (gen_ai.*).', u:'https://opentelemetry.io/docs/specs/semconv/gen-ai/'},
    {k:'soft', t:'W3C. Trace Context (cabeçalho traceparent).', u:'https://www.w3.org/TR/trace-context/'},
    {k:'soft', t:'OpenTelemetry. Documentação de amostragem (head e tail).', u:'https://opentelemetry.io/docs/concepts/sampling/'},
    {k:'paper', t:'Zheng, L. et al. (2023). Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena. arXiv:2306.05685.', u:'https://arxiv.org/abs/2306.05685'}
  ],
  books:[['obs','Eventos, traces e spans para depurar sistemas distribuídos'],['aieng','Avaliação e monitoramento de aplicações sobre foundation models'],['sre','SLOs, alertas e análise de causa raiz']],
  flow:'trace_arch'
});
})();
