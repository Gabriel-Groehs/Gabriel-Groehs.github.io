/* Tracing distribuído de agentes — architecture_ai.html, T('tracing'). Referências: OpenTelemetry, Semantic conventions for GenAI; OpenAI Agents SDK, Tracing;
   Sigelman et al. (2010), Dapper (Google, relatório técnico).
   Waterfall da página (support_run, 8,6 s): guardrail 0–0,4; agent Triage 0,1–2,2 (generation 0,15–1,6, handoff 1,6–1,8); agent Billing 2,2–8,5
   (generation 2,25–3,6, tool get_invoice 3,6–6,4, generation 6,45–8,4). Tokens, preços e tráfego diário são ilustrativos: preços US$ 2,00 (entrada) e 8,00 (saída) por milhão
   de tokens; gerações com (812; 64), (1.140; 96) e (1.420; 310) tokens de entrada e saída. Tráfego: 100.000 runs por dia, 4% com erro, 10% dos sucessos amostrados. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const kf = v => Math.round(v).toLocaleString('pt-BR');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números: id, pai, rótulo, nível, início, fim, tipo, tokens (entrada, saída) */
const SP = [
  ['s1',null,'task: support_run',0,0,8.6,'task'],
  ['s2','s1','guardrail: input',1,0,.4,'guard'],
  ['s3','s1','agent: Triage',1,.1,2.2,'agent'],
  ['s4','s3','generation',2,.15,1.6,'gen',812,64],
  ['s5','s3','handoff → Billing',2,1.6,1.8,'hand'],
  ['s6','s1','agent: Billing',1,2.2,8.5,'agent'],
  ['s7','s6','generation',2,2.25,3.6,'gen',1140,96],
  ['s8','s6','tool: get_invoice',2,3.6,6.4,'tool'],
  ['s9','s6','generation',2,6.45,8.4,'gen',1420,310]];
const PIN = 2, POUT = 8;                                         /* US$ por milhão de tokens */
const GEN = SP.filter(s=>s[6]==='gen');
const CST = GEN.map(s => (PIN*s[7]+POUT*s[8])/1e6);              /* US$ por geração */
const CTOT = CST.reduce((a,b)=>a+b,0), TIN = GEN.reduce((a,s)=>a+s[7],0), TOUT = GEN.reduce((a,s)=>a+s[8],0);
const DUR = Math.max(...SP.map(s=>s[5]))-Math.min(...SP.map(s=>s[4]));          /* 8,6 */
const unionLen = iv => { const a = iv.slice().sort((x,y)=>x[0]-y[0]); let tot = 0, cur = null;
  a.forEach(v => { if (!cur) cur = v.slice(); else if (v[0] <= cur[1]) cur[1] = Math.max(cur[1], v[1]); else { tot += cur[1]-cur[0]; cur = v.slice(); } });
  return tot + (cur ? cur[1]-cur[0] : 0); };
const SELF = SP.map(s => { const ch = SP.filter(c=>c[1]===s[0]).map(c=>[c[4],c[5]]); return (s[5]-s[4]) - unionLen(ch); });
const UNI = SP.map(s => unionLen(SP.filter(c=>c[1]===s[0]).map(c=>[c[4],c[5]])));
const RUNS = 100000, ERR = .04, FS = .1, KEEP = RUNS*ERR + FS*RUNS*(1-ERR);          /* 13.600 */
const RANK = SP.map((s,i)=>[s[2]+(s[6]==='gen'?' '+s[0]:''), SELF[i]]).sort((a,b)=>b[1]-a[1]);
const TOOL = SP.findIndex(s=>s[6]==='tool');

DL.model({
  id:'tracing', name:'Tracing de agentes', full:'Spans, atributos GenAI, custo, tempo próprio e armazenamento de traces', year:2010,
  authors:'Benjamin Sigelman et al. (Dapper); OpenTelemetry (convenções GenAI); OpenAI (Agents SDK, Tracing)', venue:'Google 2010; OpenTelemetry; OpenAI Agents SDK',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'Um trace registra o run inteiro como árvore de spans. Neste exemplo, 9 spans em 8,6 s: a ferramenta get_invoice tem 2,8 s próprios (33%) e o custo do trace é US$ 0,0105.',
  diaTitle:'waterfall de spans, parent_id, atributos GenAI, custo, tempo próprio e amostragem',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · waterfall */
    const RY = i => 58+i*19, X = t => 270+t*72, NX = s => 30+s[3]*14;
    const ROW = {}; SP.forEach((s,i)=>ROW[s[0]] = i);
    let wf = '';
    for (let t=0; t<=9; t++){ wf += E([[X(t),54],[X(t),228]],{s:0,n:0,noarrow:true,flow:false,dash:true}) + D.txt(X(t),244,String(t),{c:'tm',s:0,n:0,hot:[],size:10.5}); }
    wf += D.txt(262,244,'segundos',{c:'tm',a:'end',s:0,n:0,hot:[],size:10.5});
    SP.forEach((s,i)=>{
      const y = RY(i), x0 = X(s[4]), w = (s[5]-s[4])*72, tool = s[6]==='tool', gen = s[6]==='gen';
      const op = {task:.25,guard:.5,agent:.35,gen:.9,hand:.6,tool:.9}[s[6]];
      wf += D.txt(NX(s),y+10,s[2],{c:i===0||tool?'tmb':'t2',a:'start',s:0,n:0,hot:[0],size:11});
      wf += D.txt(176,y+10,s[0]+' ← '+(s[1]||'—'),{c:'tm',a:'start',s:1,n:1,hot:[1],size:10.5});
      wf += `<rect class="grx" x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="13" rx="3" fill="var(--bc)" fill-opacity="${op}" ${D.dat({s:0,n:0,hot:tool?[0,4]:(gen?[0,2,3]:[0])})}/>`;
      wf += D.txt(x0+w+6,y+10,tool?nf(s[5]-s[4],1)+' s ← gargalo':nf(s[5]-s[4],2)+' s',{c:tool?'tmb':'tm',a:'start',s:0,n:0,hot:tool?[0,4]:[],size:10.5});
      if (s[1]){ const p = SP[ROW[s[1]]], rx = NX(p)+4;
        wf += E([[rx,RY(ROW[s[1]])+14],[rx,y+6],[NX(s)-3,y+6]],{s:1,n:1,noarrow:true,flow:false,r:4}); } });
    /* B · atributos do span s9 */
    const AT = [['gen_ai.operation.name','chat'],['gen_ai.request.model','gpt-4.1'],['gen_ai.usage.input_tokens',kf(GEN[2][7])],['gen_ai.usage.output_tokens',kf(GEN[2][8])],
                ['trace_id','7f3a…'],['span_id · parent_id','s9 · s6'],['duração',nf(SP[8][5]-SP[8][4],2)+' s']];
    const ab = AT.map((a,i)=>D.txt(30,316+i*18,a[0],{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})+D.txt(296,316+i*18,a[1],{c:i===2||i===3?'tmb':'t2',a:'end',s:2,n:2,hot:[2],size:11})).join('');
    /* C · custo */
    const cb = [['s4',0],['s7',1],['s9',2]].map(([id,k],i)=>{ const y = 336+i*18;
      return D.txt(346,y,id,{c:'t2',a:'start',s:3,n:3,hot:[3],size:11})+D.txt(458,y,kf(GEN[k][7]),{c:'t2',a:'end',s:3,n:3,hot:[3],size:11})+D.txt(518,y,kf(GEN[k][8]),{c:'t2',a:'end',s:3,n:3,hot:[3],size:11})+D.txt(618,y,nf(CST[k]*1000,3),{c:'t2',a:'end',s:3,n:3,hot:[3],size:11}); }).join('');
    /* D · tempo próprio */
    const db = RANK.slice(0,5).map((r,i)=>{ const y = 316+i*20, w = r[1]*28, top = i===0;
      return D.txt(660,y+10,r[0],{c:top?'tmb':'t2',a:'start',s:4,n:4,hot:[4],size:11})
        + `<rect class="grx" x="778" y="${y}" width="${w.toFixed(1)}" height="13" rx="3" fill="var(--bc)" fill-opacity="${top?.9:.38}" ${D.dat({s:4,n:4,hot:[4]})}/>`
        + D.txt(778+w+6,y+10,nf(r[1],2)+' s · '+Math.round(r[1]/DUR*100)+'%',{c:top?'tmb':'t2',a:'start',s:4,n:4,hot:[4],size:10.5}); }).join('');
    const iB = SP.findIndex(s=>s[0]==='s6'), iR = 0;
    return `
    <!-- A · waterfall -->
    ${D.plate({x:16,y:30,w:928,h:236,label:'TRACE 7f3a… · WATERFALL DE SPANS (support_run)',s:0,n:0,hot:[0,1]})}
    ${wf}

    <!-- B · atributos -->
    ${D.plate({x:16,y:280,w:310,h:190,label:'SPAN s9 · ATRIBUTOS OPENTELEMETRY',s:2,n:2,hot:[2]})}
    ${ab}

    <!-- C · custo e duração -->
    ${D.plate({x:336,y:280,w:300,h:190,label:'DURAÇÃO E CUSTO DO TRACE',s:3,n:3,hot:[3]})}
    ${D.txt(346,314,'geração',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}${D.txt(458,314,'entrada',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(518,314,'saída',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(618,314,'custo (m US$)',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${E([[342,320],[622,320]],{s:3,n:3,noarrow:true,flow:false})}
    ${cb}
    ${E([[342,386],[622,386]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.txt(346,402,'total',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}${D.txt(458,402,kf(TIN),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}${D.txt(518,402,kf(TOUT),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}${D.txt(618,402,nf(CTOT*1000,3),{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(346,426,'preços: US$ '+PIN+' / '+POUT+' por milhão (entrada / saída)',{c:'t2',a:'start',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(346,446,'D = 8,6 − 0 = '+nf(DUR,1)+' s   ·   C = US$ '+nf(CTOT,4),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}

    <!-- D · tempo próprio -->
    ${D.plate({x:646,y:280,w:298,h:190,label:'TEMPO PRÓPRIO (SELF TIME)',s:4,n:4,hot:[4]})}
    ${db}
    ${D.txt(660,424,'self(s) = d(s) − |∪ intervalos dos filhos|',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(660,442,'Billing: '+nf(SP[iB][5]-SP[iB][4],1)+' − '+nf(UNI[iB],1)+' = '+nf(SELF[iB],1)+' s',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(660,458,'task: '+nf(SP[iR][5]-SP[iR][4],1)+' − '+nf(UNI[iR],1)+' = '+nf(SELF[iR],1)+' s',{c:'t2',a:'start',s:4,n:4,hot:[4],size:11})}

    <!-- E · armazenar -->
    ${D.plate({x:16,y:482,w:928,h:92,label:'COLETAR, AMOSTRAR E ARMAZENAR',s:5,n:5,hot:[5]})}
    ${D.box({x:30,y:516,w:100,h:44,t:'spans',sub:'9 por run',fs:13,s:5,n:5,badge:false})}
    ${E([[130,538],[160,538]],{s:5,n:5})}
    ${D.box({x:160,y:516,w:150,h:44,t:'amostragem',sub:'100% erros · 10% ok',c:'soft',fs:13,s:5,n:5,badge:false})}
    ${E([[310,538],[340,538]],{s:5,n:5})}
    ${D.box({x:340,y:516,w:120,h:44,t:'mascarar',sub:'PII e segredos',c:'soft',fs:13,s:5,n:5,badge:false})}
    ${E([[460,538],[490,538]],{s:5,n:5})}
    ${D.box({x:490,y:516,w:110,h:44,t:'store',sub:'trace_id',c:'dark',fs:13,s:5,n:5})}
    ${D.txt(620,526,'por dia: '+kf(RUNS)+' runs, '+Math.round(ERR*100)+'% com erro',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.txt(620,543,kf(RUNS*ERR)+' + 10% × '+kf(RUNS*(1-ERR))+' = '+kf(KEEP)+' traces ('+nf(KEEP/RUNS*100,1)+'%)',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(620,560,'usos: replay, causa raiz, evals offline, auditoria',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Árvore de spans', d:'um trace, 9 spans', cap:'Um trace registra o run inteiro como <b>árvore de spans</b>: task, agentes, gerações, handoff e ferramenta. Todos levam o mesmo trace_id; o waterfall mostra 9 spans em 8,6 s.',
      ex:'9\\;\\text{spans},\\ 1\\;\\text{trace\\_id}'},
    {t:'Pai e filho', d:'span_id e parent_id', cap:'Cada span tem <b>span_id</b> e <b>parent_id</b>, e é o parent_id que monta a árvore. As gerações s7 e s9 e a ferramenta s8 são filhas do agente Billing (s6), que é filho da task (s1).',
      sym:[['\\text{span\\_id}','identifica o span'],['\\text{parent\\_id}','aponta para o span pai']]},
    {t:'Atributos GenAI', d:'modelo e tokens', cap:'As convenções GenAI do OpenTelemetry padronizam os atributos: operação, modelo e tokens de entrada e saída. A geração final (s9) usou 1.420 tokens de entrada e 310 de saída.',
      ex:'t^{\\text{in}}=1{.}420,\\ t^{\\text{out}}=310'},
    {t:'Duração e custo', d:'$D$ e $C$ a partir dos spans', cap:'A duração vai do início do primeiro span ao fim do último: <b>8,6 s</b>. O custo soma só as gerações: 3.372 tokens de entrada e 470 de saída, a US$ 2 e US$ 8 por milhão, dão <b>US$ 0,0105</b>.',
      ex:'(3372\\cdot2+470\\cdot8)/10^{6}=0{,}0105'},
    {t:'Tempo próprio', d:'self time', cap:'O tempo próprio é a duração menos a união dos intervalos dos filhos. O agente Billing leva 6,3 s mas só 0,2 s é dele; a ferramenta get_invoice tem <b>2,8 s próprios, 33%</b> do trace: o gargalo.',
      ex:'\\mathrm{self}(\\text{Billing})=6{,}3-6{,}1=0{,}2'},
    {t:'Armazenar', d:'amostrar, mascarar, guardar', cap:'Traces guardados permitem replay, causa raiz e evals offline. Guarda-se 100% dos erros e 10% dos sucessos: de 100.000 runs por dia ficam 13.600. Máscara e retenção protegem os dados.',
      ex:'4000+0{,}1\\times96000=13600'}
  ],
  fm:[
    {n:0, tex:'\\mathcal T=\\{s_1,\\dots,s_9\\}', lbl:'um trace: spans que compartilham o mesmo trace_id'},
    {n:1, tex:'\\mathrm{filhos}(s)=\\{c:\\ \\mathrm{pai}(c)=s\\}', lbl:'o parent_id monta a árvore'},
    {n:2, tex:'\\mathrm{attrs}(s)=\\{\\text{modelo},\\,t^{\\text{in}}_s,\\,t^{\\text{out}}_s\\}', lbl:'atributos GenAI do span de geração'},
    {n:3, tex:'D=\\max_s t^{f}_s-\\min_s t^{i}_s=8{,}6', lbl:'duração do trace: do primeiro início ao último fim (s)'},
    {n:3, tex:'c_s=p_{\\text{in}}\\,t^{\\text{in}}_s+p_{\\text{out}}\\,t^{\\text{out}}_s', lbl:'custo de uma geração (preços por token)'},
    {n:3, tex:'C=\\sum_{s\\in\\text{gen}}c_s=0{,}0105', lbl:'custo do trace: soma das gerações (US$)'},
    {n:4, tex:'\\mathrm{self}(s)=d(s)-\\Big|\\bigcup_{c\\in\\mathrm{filhos}(s)}[t^{i}_c,t^{f}_c]\\Big|', lbl:'tempo próprio: duração menos a união dos filhos'},
    {n:5, tex:'P(\\text{guardar})=1\\ (\\text{erro});\\ \\ 0{,}1\\ (\\text{sucesso})', lbl:'amostragem: todos os erros, uma fração dos sucessos'}
  ],
  charts:[
    {name:'Tempo próprio por span', prov:'calc', note:'Tempo próprio de cada span do trace de exemplo, calculado dos intervalos. A ferramenta get_invoice tem 2,80 s, 33% dos 8,6 s; as três gerações somam 4,75 s. Só o waterfall mostra isso de relance.',
      fn: api => DL.C.bars({cats:RANK.map(r=>r[0]), series:[{name:'tempo próprio', vals:RANK.map(r=>r[1])}], fmt:v=>nf(v,2)+' s', axf:v=>nf(v,1), xl:'tempo próprio (s)', catHead:'Span', hl:[0], max:3.3})(api)},
    {name:'Traces guardados × amostragem', prov:'calc', note:'Traces guardados por dia = 4.000 erros + f × 96.000 sucessos, com 100.000 runs e 4% de erros. Com f = 10% ficam 13.600; com f = 100%, os 100.000. A amostragem corta o armazenamento em 86%.',
      fn: api => { const fs = []; for (let i=0; i<=20; i++) fs.push(i/20);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:100, xl:'fração dos sucessos guardada (f)', yl:'mil traces por dia', l:46, xt:[0,.1,.25,.5,.75,1], xf:v=>Math.round(v*100)+'%', yt:[0,25,50,75,100], yf:v=>String(v), endLabels:true, tf:v=>nf(v,1),
          series:[{name:'guardados', pts:fs.map(f=>[f,(RUNS*ERR+f*RUNS*(1-ERR))/1000]), col:DL.SER[0], w:2.6},{name:'só erros', pts:[[0,RUNS*ERR/1000],[1,RUNS*ERR/1000]], col:DL.SER[1], w:1.8, dash:[5,4]}],
          points:[{x:FS, y:KEEP/1000, col:DL.SER[0], label:'10%: 13,6 mil', dx:10, dy:-12}]})(api); }}
  ],
  cards:{
    oque:'Um trace registra um run como árvore de spans (geração, ferramenta, handoff, guardrail), com duração, entradas, saídas, tokens e custo. Responde "por que o agente fez isso?".',
    intuicao:'É a caixa-preta de um avião, com mapa: cada trecho do voo tem início, fim e responsável, e dá para reconstruir o percurso inteiro depois, passo a passo.',
    quando:'Em qualquer agente em produção: depurar latência e erros, estimar custo por run, montar evals offline com tráfego real e comparar versões.',
    limite:'Traces contêm prompts e dados pessoais: exigem máscara, retenção e controle de acesso. Amostrar só uma fração dos sucessos pode esconder falhas raras.',
    custo:'Instrumentação e armazenamento proporcionais ao tráfego guardado; a amostragem (100% dos erros, fração dos sucessos) mantém o custo sob controle.'
  },
  refs:[
    {k:'soft', t:'OpenTelemetry. Semantic conventions for GenAI.', u:'https://opentelemetry.io/docs/specs/semconv/gen-ai/'},
    {k:'soft', t:'OpenAI Agents SDK. Tracing.', u:'https://openai.github.io/openai-agents-python/tracing/'},
    {k:'paper', t:'Sigelman, B. H. et al. (2010). Dapper, a Large-Scale Distributed Systems Tracing Infrastructure. Google Technical Report.', u:'https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/'}
  ],
  books:[]
});
})();
