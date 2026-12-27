/* Orçamentos de agentes: turnos, tokens, tempo e custo. Conteúdo: architecture_ai.html, T('budget').
   Exemplo (calc, fórmulas da página): contexto inicial c0 = 4.000 tokens, +t = 1.500 tokens por turno, saída de 400 tokens por turno,
   USD 3 / M tokens de entrada e USD 15 / M de saída (preços variam por modelo), cache de prefixo a 10% do preço de entrada
   (a premissa é nossa: o prefixo é o contexto do turno anterior; o custo de escrita no cache é ignorado). 6,2 s por turno.
   Limites do exemplo: max_turns = 12, 200 mil tokens de entrada, 120 s, USD 1,00. Tudo sai das constantes abaixo. */
(function(){
const C0 = 4000, TT = 1500, OUT = 400, PIN = 3e-6, POUT = 15e-6, PCACHE = .1*PIN, SEC = 6.2;
const MAXT = 12, MAXTOK = 200000, MAXSEC = 120, MAXUSD = 1;
const S = i => C0+(i-1)*TT;
const tin = n => n*C0+TT*n*(n-1)/2;
const cost = (n,cache) => { const T = tin(n); if (!cache) return PIN*T+POUT*OUT*n; const nw = S(n), cd = T-nw; return PIN*nw+PCACHE*cd+POUT*OUT*n; };
let NSTOP = 1; while (cost(NSTOP,false) <= MAXUSD) NSTOP++;                    // primeiro turno com custo > 1,00
const f2 = v => v.toFixed(2).replace('.',','), f1 = v => v.toFixed(1).replace('.',',');
const usd = v => 'US$ '+f2(v);
const ink = v => Math.round(v).toLocaleString('pt-BR');
const T12 = tin(MAXT), C12 = cost(MAXT,false), C12c = cost(MAXT,true), SAV = 1-C12c/C12;
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'budget', name:'Orçamentos', full:'Turnos, tokens, tempo e custo: o freio do runtime', year:2024,
  authors:'Anthropic · OpenAI (Agents SDK)', venue:'Documentação técnica',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Cada turno reenvia todo o contexto acumulado, então o custo de um agente cresce com o quadrado dos turnos. Orçamentos de turnos, tokens, tempo e custo são o freio de segurança do runtime.',
  diaTitle:'loop com 4 limites, contexto reenviado, custo quadrático, cache, parada graciosa e loop de ferramenta',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · medidores ---------- */
    const M = [['turnos',MAXT/MAXT,MAXT+' / '+MAXT],['tokens de entrada',T12/MAXTOK,ink(T12/1000)+' mil / '+(MAXTOK/1000)+' mil'],
               ['tempo de parede',MAXT*SEC/MAXSEC,Math.round(MAXT*SEC)+' s / '+MAXSEC+' s'],['custo',C12/MAXUSD,usd(C12)+' / '+usd(MAXUSD)]];
    let a = '';
    M.forEach(([l,v,t],i)=>{
      const y = 150+i*30;
      a += D.txt(170,y+15,l,{c:'t2',a:'end',s:0,n:0,hot:[0]});
      a += D.box({x:182,y,w:216,h:22,c:'ghost',rx:4,s:0,n:0,badge:false});
      a += D.box({x:182,y,w:Math.max(4,216*Math.min(1,v)),h:22,c:i===0?'dark':'soft',rx:4,s:0,n:0,badge:false});
      a += D.txt(408,y+15,t+'  ('+Math.round(v*100)+'%)',{c:i===0?'tmb':'t2',a:'start',s:0,n:0,hot:[0]});
    });
    /* ---------- B · contexto por turno ---------- */
    const vals = Array.from({length:MAXT},(_,i)=>S(i+1));
    let b = D.bars({x:632,y:80,w:290,h:138,vals,max:S(MAXT),gap:4,op:.42,s:1,n:1,labels:vals.map((_,i)=>i+1),lsize:10.5});
    b += D.bars({x:632,y:80,w:290,h:138,vals:vals.map(()=>C0),max:S(MAXT),gap:4,op:1,s:1,n:1});
    b += D.txt(622,90,ink(S(MAXT)/1000)+' mil',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5})+D.txt(622,218,'0',{c:'tm',a:'end',s:1,n:1,hot:[1],size:10.5});
    /* ---------- C · custo ---------- */
    const px = 66, py = 352, pw = 356, ph = 140, nmax = 20, ymax = 1.3;
    const X = n => px+(n-1)/(nmax-1)*pw, Y = v => py+ph-v/ymax*ph;
    const path = cache => { let d = ''; for (let n=1; n<=nmax; n++) d += `${n===1?'M':'L'}${X(n).toFixed(1)} ${Y(cost(n,cache)).toFixed(1)} `; return d; };
    let c = E([[px,py+ph],[px+pw,py+ph]],{s:2,n:2,noarrow:true,flow:false});
    c += D.curve(path(false),{s:2,n:2,w:2.8});
    c += D.curve(path(true),{s:3,n:3,w:2.8});
    c += D.curve(`M${px} ${Y(MAXUSD).toFixed(1)} L${px+pw} ${Y(MAXUSD).toFixed(1)}`,{s:2,n:2,c:'dash',w:1.6,hot:[2,3]});
    c += D.txt(px+6,Y(MAXUSD)-7,'orçamento '+usd(MAXUSD),{c:'t2',a:'start',s:2,n:2,hot:[2,3]});
    c += D.op({x:X(MAXT),y:Y(C12),r:5.5,t:'',s:2,n:2})+D.txt(X(MAXT)-8,Y(C12)-8,'n = '+MAXT+' · '+usd(C12),{c:'t2',a:'end',s:2,n:2,hot:[2]});
    c += D.op({x:X(NSTOP),y:Y(cost(NSTOP,false)),r:5.5,t:'',s:2,n:2})+D.txt(X(NSTOP)+9,Y(cost(NSTOP,false))+17,'n = '+NSTOP,{c:'t2',a:'start',s:2,n:2,hot:[2]});
    c += D.op({x:X(MAXT),y:Y(C12c),r:5.5,t:'',s:3,n:3})+D.txt(X(MAXT),Y(C12c)+20,usd(C12c),{c:'t2',a:'middle',s:3,n:3,hot:[3]});
    [1,5,10,15,20].forEach(n=>{ c += D.txt(X(n),py+ph+14,String(n),{c:'tm',s:2,n:2,hot:[2],size:10.5}); });
    [0,.5,1].forEach(v=>{ c += D.txt(px-8,Y(v)+4,f1(v),{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5}); });
    c += D.txt(px+pw+8,py+ph+30,'turnos n',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5});
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:560,h:262,label:'RUNTIME · LOOP COM 4 LIMITES POR TAREFA',s:0,n:0,hot:[0]})}
    ${D.box({x:32,y:56,w:84,h:44,t:'LLM',sub:'turno i',fs:13,c:'dark',s:0,n:0})}
    ${E([[116,78],[142,78]],{s:0,n:0})}
    ${D.box({x:144,y:56,w:112,h:44,t:'ferramenta',sub:'chamada + args',fs:13,s:0,n:0,badge:false})}
    ${E([[256,78],[282,78]],{s:0,n:0})}
    ${D.box({x:284,y:56,w:112,h:44,t:'observação',sub:'+1.500 tokens',fs:13,s:0,n:0,badge:false})}
    ${E([[396,78],[422,78]],{s:0,n:0})}
    ${D.box({x:424,y:56,w:136,h:44,t:'budget.check()',sub:'4 limites',fs:13,c:'gold',s:0,n:0,badge:false})}
    ${E([[492,100],[492,122],[74,122],[74,102]],{s:0,n:0,label:'dentro do orçamento: próximo turno',lx:283,ly:116})}
    ${a}
    ${D.txt(296,276,'o primeiro limite a estourar encerra o run: aqui, max_turns',{c:'t2',s:0,n:0,hot:[0]})}
    <!-- B -->
    ${D.plate({x:588,y:30,w:356,h:262,label:'CONTEXTO REENVIADO · TOKENS DE ENTRADA',s:1,n:1,hot:[1]})}
    ${b}
    ${D.txt(776,246,'escuro = c₀ = '+ink(C0)+' · claro = histórico (+'+ink(TT)+'/turno)',{c:'t2',s:1,n:1,hot:[1]})}
    ${D.txt(776,270,'Σ = '+MAXT+'·'+ink(C0)+' + '+ink(TT)+'·'+(MAXT*(MAXT-1)/2)+' = '+ink(T12)+' tokens',{c:'tmb',s:1,n:1,hot:[1]})}
    <!-- C -->
    ${D.plate({x:16,y:306,w:440,h:262,label:'CUSTO ACUMULADO × TURNOS',s:2,n:2,hot:[2,3]})}
    ${c}
    ${D.txt(236,522,'sem cache: '+usd(MAXUSD)+' estourado no turno '+NSTOP,{c:'t2',s:2,n:2,hot:[2]})}
    ${D.txt(236,546,'com cache (prefixo a 10%): '+usd(C12c)+' em '+MAXT+' turnos, −'+Math.round(SAV*100)+'%',{c:'t2',s:3,n:3,hot:[3]})}
    <!-- D -->
    ${D.plate({x:468,y:306,w:250,h:262,label:'PARADA GRACIOSA',s:4,n:4,hot:[4]})}
    ${D.box({x:482,y:340,w:222,h:42,t:'Runner.run(max_turns=12)',fs:12.5,s:4,n:4})}
    ${E([[593,382],[593,404]],{s:4,n:4})}
    ${D.box({x:482,y:406,w:222,h:42,t:'MaxTurnsExceeded',sub:'exceção específica',fs:13,c:'gold',s:4,n:4,badge:false})}
    ${E([[593,448],[593,470]],{s:4,n:4})}
    ${D.box({x:482,y:472,w:222,h:24,t:'resultado parcial',fs:12.5,c:'dark',rx:5,s:4,n:4,badge:false})}
    ${D.box({x:482,y:500,w:222,h:24,t:'motivo = max_turns',fs:12.5,c:'soft',rx:5,s:4,n:4,badge:false})}
    ${D.box({x:482,y:528,w:222,h:24,t:'escalate(state)',fs:12.5,c:'soft',rx:5,s:4,n:4,badge:false})}
    <!-- E -->
    ${D.plate({x:730,y:306,w:214,h:262,label:'LOOP DE FERRAMENTA',s:5,n:5,hot:[5]})}
    ${D.box({x:744,y:340,w:186,h:28,t:'t7 · buscar("preço")',fs:12.5,c:'ghost',rx:5,s:5,n:5})}
    ${D.box({x:744,y:374,w:186,h:28,t:'t8 · buscar("preço")',fs:12.5,c:'ghost',rx:5,s:5,n:5,badge:false})}
    ${D.box({x:744,y:408,w:186,h:28,t:'t9 · buscar("preço")',fs:12.5,c:'ghost',rx:5,s:5,n:5,badge:false})}
    ${E([[837,436],[837,458]],{s:5,n:5})}
    ${D.box({x:744,y:460,w:186,h:46,t:'hash(f, args)',sub:'contagem 3 → interrompe',fs:13,c:'gold',s:5,n:5,badge:false})}
    ${D.txt(837,530,'mesma chamada, mesmo resultado:',{c:'t2',s:5,n:5,hot:[5]})}
    ${D.txt(837,550,'o padrão de falha mais caro',{c:'t2',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Quatro limites', d:'turnos · tokens · tempo · $', cap:'A cada turno o runtime chama <b>budget.check()</b>. Quatro medidores correm juntos: turnos, tokens de entrada, tempo de parede e custo. No turno 12 o de turnos chega a 100% e para o run.',
      ex:'n\\le12,\\;T_{in}\\le200\\text{ mil},\\;t\\le120\\,\\text{s},\\;C\\le1{,}00'},
    {t:'Contexto reenviado', d:'$T_{in}(i)=c_0+(i-1)t$', cap:'Cada turno reenvia todo o contexto acumulado: o prompt inicial c₀ = 4.000 tokens mais 1.500 por turno. A entrada do turno 12 é 20.500 tokens, e a soma dos 12 turnos dá <b>147.000</b>.',
      ex:'T_{in}(12)=12\\cdot4000+1500\\cdot66=147000'},
    {t:'Custo quadrático', d:'$C(n)\\sim n^2$', cap:'Como a entrada cresce a cada turno, o custo acumulado é <b>quadrático</b>. Sem cache, o run custa US$ 0,51 em 12 turnos e estoura o orçamento de US$ 1,00 no turno 18.',
      ex:'C(12)=0{,}513,\\quad C(18)=1{,}012'},
    {t:'Prompt caching', d:'prefixo a 10% do preço', cap:'O prefixo repetido (o contexto do turno anterior) é relido do <b>cache</b> a 10% do preço de entrada. O mesmo run de 12 turnos cai de US$ 0,51 para US$ 0,17, 67% mais barato.',
      ex:'0{,}513\\to0{,}171\\;(-67\\%)'},
    {t:'Parada graciosa', d:'resultado parcial + motivo', cap:'Ao estourar o limite o runtime não deve falhar: o <b>MaxTurnsExceeded</b> é tratado, devolvendo o melhor resultado parcial, o motivo da parada e, se preciso, uma escalação a um humano.',
      ex:'n=n_{\\max}\\Rightarrow(\\text{parcial},\\ \\text{max\\_turns})'},
    {t:'Loop de ferramenta', d:'mesma chamada repetida', cap:'O padrão de falha mais caro é repetir a mesma chamada com os mesmos argumentos. Um hash de (ferramenta, args) conta as repetições e, na terceira, interrompe o run antes de gastar mais.',
      ex:'c(h)=3\\ge3\\Rightarrow\\text{interromper}'}
  ],
  fm:[
    {n:0, tex:'n\\le n_{\\max},\\;\\;C\\le1{,}00,\\;\\;t\\le120\\,\\text{s}', lbl:'o run continua enquanto todos os limites valem'},
    {n:1, tex:'T_{\\text{in}}(n)=n\\,c_0+\\frac{n(n-1)}{2}\\,t', lbl:'tokens de entrada acumulados (contexto reenviado)'},
    {n:2, tex:'C(n)=p_{\\text{in}}\\,T_{\\text{in}}(n)+p_{\\text{out}}\\,T_{\\text{out}}(n)', lbl:'custo do run: US$ 3/M de entrada, US$ 15/M de saída'},
    {n:3, tex:'C=p_{\\text{in}}T_{\\text{in}}+p_{\\text{out}}T_{\\text{out}}-\\Delta p\\,T_{\\text{cached}}', lbl:'cache: Δp = 90% do preço de entrada nos tokens relidos'},
    {n:4, tex:'n=n_{\\max}\\Rightarrow\\big(\\text{parcial},\\ \\text{motivo},\\ \\text{escalar}\\big)', lbl:'parar de forma graciosa, não com stack trace'},
    {n:5, tex:'h=\\mathrm{hash}(f,a),\\quad c(h)\\ge3\\Rightarrow\\text{interromper}', lbl:'detecção de repetição de chamada'}
  ],
  charts:[
    {name:'Custo acumulado por turno', prov:'calc', note:'Cálculo exato de C(n) com c₀ = 4.000, +1.500 tokens por turno e 400 de saída, a US$ 3/M (entrada) e US$ 15/M (saída). O cache lê o prefixo a 10% do preço; o custo de escrita no cache é ignorado.',
      fn: api => { const ns = []; for (let n=1; n<=30; n++) ns.push(n);
        return DL.C.lines({xmin:1, xmax:30, ymin:0, ymax:2.6, xl:'turnos n', yl:'custo acumulado (US$)', l:46,
          xt:[1,6,12,18,24,30], yt:[0,.5,1,1.5,2,2.5], yf:v=>String(v).replace('.',','), tf:v=>api.nf(v,2), endLabels:false,
          series:[{name:'sem cache', pts:ns.map(n=>[n,cost(n,false)]), col:DL.SER[1]},{name:'com cache', pts:ns.map(n=>[n,cost(n,true)]), col:DL.SER[0]},
                  {name:'orçamento US$ 1,00', pts:ns.map(n=>[n,MAXUSD]), col:'#8a96a3', w:1.5, dash:[5,4]}],
          points:[{x:MAXT, y:C12, col:DL.SER[1], label:'12: 0,51', dy:-10},{x:NSTOP, y:cost(NSTOP,false), col:DL.SER[1], label:'18: 1,01', dy:-10, dx:-14}]})(api); }},
    {name:'Tokens de entrada acumulados', prov:'calc', note:'T_in(n) = n·c₀ + t·n(n−1)/2 contra a parcela linear n·c₀. A diferença é o histórico reenviado: no turno 12 são 99.000 dos 147.000 tokens.',
      fn: api => { const ns = []; for (let n=1; n<=30; n++) ns.push(n);
        return DL.C.lines({xmin:1, xmax:30, ymin:0, ymax:800, xl:'turnos n', yl:'tokens de entrada (mil)', l:46,
          xt:[1,6,12,18,24,30], yt:[0,200,400,600,800], endLabels:true, tf:v=>api.nf(v,0),
          series:[{name:'T_in(n)', pts:ns.map(n=>[n,tin(n)/1000]), col:DL.SER[1]},{name:'só c₀·n', pts:ns.map(n=>[n,n*C0/1000]), col:DL.SER[0]}],
          points:[{x:MAXT, y:T12/1000, col:DL.SER[1], label:'147', dy:-9}]})(api); }}
  ],
  cards:{
    oque:'Limites explícitos de <b>turnos, tokens, tempo e custo</b> por tarefa. Ao estourar, o runtime encerra com resultado parcial, motivo e, se preciso, escalação, em vez de falhar.',
    intuicao:'É um taxímetro com bandeirada: cada turno reenvia o trajeto inteiro, então a corrida encarece em curva, e o motorista para antes do teto combinado.',
    quando:'Em todo agente com loop de ferramentas: por tarefa, por usuário e por tenant. O max_turns do Agents SDK lança uma exceção que o chamador pode tratar.',
    limite:'Limites muito baixos cortam tarefas legítimas. O custo quadrático vale com contexto crescente sem compactação; resumir o histórico muda a curva.',
    custo:'O medidor é barato (contadores e relógio). O que se paga é o contexto: n·c₀ + t·n(n−1)/2 tokens de entrada, aliviado por prompt caching.'
  },
  refs:[
    {k:'paper', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK: Running agents (max_turns).', u:'https://openai.github.io/openai-agents-python/running_agents/'},
    {k:'read', t:'Anthropic. Effective context engineering for AI agents.', u:'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'}
  ],
  books:[]
});
})();
