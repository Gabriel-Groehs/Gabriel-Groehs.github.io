/* Estado da execução e da sessão — OpenAI Agents SDK (sessions), LangGraph (persistence e checkpoints), Anthropic (context engineering).
   Exemplo ilustrativo: contexto base de 3.000 tokens, +2.600 por turno (ação 400 + observação 2.200); compactação quando passa de 60.000
   (sobra 25% do histórico: c' = 3.000 + 0,25·(c − 3.000)); janela do modelo de 100.000. Turno 7: 21.200 tokens, 14 mensagens.
   Checkpoint a cada turno; falha no turno 8 retoma de ck7; time travel a partir de ck3. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fmtInt = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const BASE = 3000, TA = 400, TO = 2200, TURN = TA+TO, LIM = 60000, WIN = 100000, RHO = .25, NT = 40, T0 = 7;
const comp = c => BASE+RHO*(c-BASE);
const SIMF = lim => { let c = BASE; const pts = [[0,c]], cks = []; const rd = [c];
  for (let t=1; t<=NT; t++){ c += TURN; if (c>lim){ pts.push([t,c]); cks.push([t,c,comp(c)]); c = comp(c); } pts.push([t,c]); rd.push(c); }
  const cum = []; let s = 0; for (let t=1; t<=NT; t++){ s += rd[t-1]; cum.push([t,s]); }
  return {pts, cks, cum, tot:s}; };
const S60 = SIMF(LIM), S30 = SIMF(30000), SNC = SIMF(1e12);
const NOC = t => BASE+TURN*t, TWIN = Math.ceil((WIN-BASE)/TURN);          // 38
const CT = BASE+TURN*T0, C1 = CT+TURN;                                    // 21.200 e 23.800
const [CK1, CKPRE, CKPOS] = [S60.cks[0][0], S60.cks[0][1], S60.cks[0][2]];   // 22, 60.200, 17.300
const HIST = CKPRE-BASE, SUMM = CKPOS-BASE;                               // 57.200, 14.300

DL.model({
  id:'run_state', name:'Estado do run e sessão', full:'Estado persistente da sessão, estado efêmero do run, compactação e checkpoints', year:2024,
  authors:'Anthropic (context engineering); OpenAI Agents SDK; LangGraph (checkpoints)', venue:'Documentação técnica (2024-2025)',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'O estado do run é tudo o que falta para continuar ou reproduzir a execução. Cada turno o contexto cresce; compactar mantém o agente dentro da janela, e checkpoints permitem retomar.',
  diaTitle:'sessão × run, atualização do contexto, compactação em dente de serra e checkpoints',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · cartões de estado */
    const card = (x,w,title,sub,rows,c,s) => D.box({x,y:56,w,h:38,c,t:title,sub,fs:13.5,s:0,n:0,badge:s}) + rows.map((r,i)=>
      D.box({x,y:102+i*30,w,h:26,c:'ghost',t:'',s:0,n:0,badge:false,hot:[0]}) +
      D.txt(x+8,119+i*30,r[0],{c:'tm',a:'start',s:0,n:0,hot:[0],size:11}) + D.txt(x+w-8,119+i*30,r[1],{c:'tmb',a:'end',s:0,n:0,hot:[0],size:11.5})).join('');
    /* B · barras de contexto */
    const seg = (x0,y,parts,sc,s) => { let x = x0, r = ''; parts.forEach((p,i)=>{ const w = Math.max(2,p[0]*sc-(i?1:0)); r += `<rect class="grx" x="${(x+(i?1:0)).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="20" rx="2" fill="var(--bc)" fill-opacity="${p[1]}" ${D.dat({s,n:s,hot:[s]})}/>`; x += p[0]*sc; }); return r; };
    /* C · dente de serra */
    const X0 = 70, X1 = 556, Y0 = 326, Y1 = 490, YM = 110000, xt = t => X0+t/NT*(X1-X0), yv = v => Y1-v/YM*(Y1-Y0);
    const path = pts => pts.map((p,i)=>(i?'L':'M')+xt(p[0]).toFixed(1)+' '+yv(p[1]).toFixed(1)).join(' ');
    /* D · checkpoints */
    const CKS = [3,6];
    let ck = '';
    for (let i=1; i<=8; i++){
      const x = 606+(i-1)*42, se = CKS.includes(i);
      ck += D.box({x,y:332,w:34,h:34,c:se?'dark':'soft',t:String(i),fs:13,rx:6,s:4,n:4,badge:false});
    }
    return `
    <!-- A · cartões -->
    ${D.plate({x:16,y:30,w:440,h:250,label:'ESTADO DA SESSÃO × ESTADO DO RUN',s:0,n:0,hot:[0]})}
    ${card(28,194,'sessão','persiste entre runs',[['session_id','s-4f2a'],['histórico','resumo de 3 runs'],['preferências','pt-BR']],'soft',undefined)}
    ${card(238,206,'run','efêmero, deste pedido',[['run_id','r-91c0'],['current_agent','Analyst'],['messages','14 itens'],['turn / tokens',T0+' · '+fmtInt(CT)],['stop_reason','null']],'dark',false)}
    ${E([[222,113],[238,113]],{s:0,n:0,flow:false})}
    ${D.txt(236,262,'a sessão sobrevive ao run; o run guarda turno, orçamento e parada',{c:'t2',s:0,n:0,hot:[0],size:11})}

    <!-- B · atualização e compactação -->
    ${D.plate({x:470,y:30,w:474,h:250,label:'ATUALIZAÇÃO DO CONTEXTO',s:1,n:1,hot:[1,2]})}
    ${D.txt(522,78,'c_t',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:13})}${D.txt(522,108,'c_t+1',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:13})}
    ${seg(530,64,[[BASE,.3],[CT-BASE,.6]],.01,1)}${D.txt(530+CT*.01+8,79,fmtInt(CT),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${seg(530,94,[[BASE,.3],[CT-BASE,.6],[TA,.85],[TO,1]],.01,1)}${D.txt(530+C1*.01+8,109,fmtInt(C1),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(486,140,'+ ação '+TA+' tok + observação '+fmtInt(TO)+' tok por turno',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11.5})}
    ${D.txt(486,172,'turno '+CK1+': '+fmtInt(CKPRE)+' &gt; '+fmtInt(LIM)+', compacta',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${seg(486,182,[[BASE,.3],[HIST,.6]],.0065,2)}${D.txt(486+CKPRE*.0065+8,197,fmtInt(CKPRE),{c:'tm',a:'start',s:2,n:2,hot:[2],size:11})}
    ${seg(486,210,[[BASE,.3],[SUMM,1]],.0065,2)}${D.txt(486+CKPOS*.0065+8,225,fmtInt(CKPOS),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.tokens({x:486,y:244,words:['acrescentar','resumir','descartar'],w:104,h:22,gap:8,s:2,n:2})}
    ${D.txt(822,255,'ρ = '+nf(RHO,2)+' do histórico fica',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}

    <!-- C · dente de serra -->
    ${D.plate({x:16,y:300,w:560,h:244,label:'CONTEXTO × TURNOS · 40 TURNOS',s:3,n:3,hot:[3]})}
    ${[0,50000,100000].map(v=>D.txt(X0-8,yv(v)+4,v?(v/1000)+'k':'0',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${[0,10,20,30,40].map(t=>D.txt(xt(t),Y1+16,String(t),{c:'tm',s:3,n:3,hot:[3],size:10.5})).join('')}
    ${E([[X0,yv(WIN)],[X1,yv(WIN)]],{s:3,n:3,dash:true,flow:false,noarrow:true})}${D.txt(X0+6,yv(WIN)-5,'janela do modelo '+(WIN/1000)+'k',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    ${E([[X0,yv(LIM)],[X1,yv(LIM)]],{s:3,n:3,dash:true,flow:false,noarrow:true})}${D.txt(X0+6,yv(LIM)-5,'gatilho '+(LIM/1000)+'k',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    ${D.curve(path([[0,BASE],[NT,NOC(NT)]]),{c:'dash',s:3,n:3,op:.5})}
    ${D.curve(path(S60.pts),{s:3,n:3})}
    ${S60.cks.map(k=>D.txt(xt(k[0])-4,yv(k[1])-6,'compacta',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10})).join('')}
    ${D.txt(xt(NT)-6,yv(NOC(NT))-8,'sem compactar',{c:'tmb',a:'end',s:3,n:3,hot:[3],size:11})}
    ${D.txt(296,527,'sem compactar, a janela estoura no turno '+TWIN+'; com compactação, o pico fica em '+(Math.round(LIM/1000))+'k',{c:'tmb',s:3,n:3,hot:[3],size:11.5})}

    <!-- D · checkpoints -->
    ${D.plate({x:590,y:300,w:354,h:244,label:'CHECKPOINTS · UM POR TURNO',s:4,n:4,hot:[4,5]})}
    ${ck}
    ${D.txt(623,384,'turno',{c:'tm',s:4,n:4,hot:[4],size:10.5})}${D.txt(749,384,'e-mail',{c:'t2',s:4,n:4,hot:[4],size:10.5})}${D.txt(833,384,'grava BD',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.box({x:604,y:404,w:126,h:30,c:'ghost',t:'falha (turno 8)',fs:12,s:5,n:5})}${E([[730,419],[758,419]],{s:5,n:5})}${D.box({x:758,y:404,w:172,h:30,c:'dark',t:'carrega ck₇ e continua',fs:12,s:5,n:5,badge:false})}
    ${D.box({x:604,y:446,w:126,h:30,c:'ghost',t:'aprovação humana',fs:12,s:5,n:5,badge:false})}${E([[730,461],[758,461]],{s:5,n:5})}${D.box({x:758,y:446,w:172,h:30,c:'dark',t:'salva, pausa, retoma',fs:12,s:5,n:5,badge:false})}
    ${D.box({x:604,y:488,w:126,h:30,c:'ghost',t:'bug em produção',fs:12,s:5,n:5,badge:false})}${E([[730,503],[758,503]],{s:5,n:5})}${D.box({x:758,y:488,w:172,h:30,c:'dark',t:'time travel desde ck₃',fs:12,s:5,n:5,badge:false})}
    `;
  },
  steps:[
    {t:'Sessão e run', d:'persistente × efêmero', cap:'A sessão guarda o que sobrevive entre pedidos (histórico resumido, preferências); o run guarda o que é deste pedido: IDs, agente atual, mensagens, turno, tokens usados e motivo de parada.',
      sym:[['s_t','estado do run no turno t'],['\\text{stop}','motivo da parada (null = segue)']]},
    {t:'Atualização', d:'$s_{t+1}=f(s_t,a_t,o_t)$', cap:'A cada turno o estado soma a ação e a observação do modelo. No exemplo são 400 + 2.200 tokens: no turno 7 o contexto vai de 21.200 para 23.800 tokens.',
      ex:'21.200+400+2.200=23.800'},
    {t:'Compactação', d:'resumir e descartar', cap:'Passou de 60 mil tokens, o estado decide o que manter: o histórico antigo é resumido e o ruído, descartado. No turno 22, de 60.200 sobram 17.300, com 25% do histórico.',
      ex:`3.000+0{,}25\\times57.200=17.300`},
    {t:'Dente de serra', d:'cresce, compacta, repete', cap:'O uso do contexto vira um dente de serra: sobe 2.600 por turno e cai a cada compactação. Sem ela, o contexto passaria dos 100 mil tokens da janela no turno 38.',
      ex:'3.000+2.600\\times38=101.800'},
    {t:'Checkpoints', d:'salvar a cada turno', cap:'O estado é gravado num checkpoint a cada turno, e sempre depois de efeitos colaterais (e-mail enviado no turno 3, escrita no banco no turno 6). Nada que já aconteceu precisa ser refeito.',
      sym:[['ck_t','checkpoint salvo após o turno t'],['\\forall t','todos os turnos do run']]},
    {t:'Retomar e reproduzir', d:'falha, pausa, time travel', cap:'Com checkpoints, uma falha no turno 8 retoma do ck₇; uma aprovação humana pausa e retoma depois; um bug em produção é reproduzido a partir do ck₃ (time travel), sem repetir os efeitos.',
      ex:'s_8\\leftarrow\\text{load}(ck_7)', ms:5200}
  ],
  fm:[
    {n:0, tex:'s_t=(\\mathrm{ids},\\,c_t,\\,\\mathrm{agente},\\,t,\\,n_{\\mathrm{tok}},\\,\\mathrm{stop})', lbl:'estado do run: o que falta para continuar ou reproduzir'},
    {n:1, tex:'s_{t+1}=f(s_t,a_t,o_t)', lbl:'transição de estado a cada turno'},
    {n:1, tex:'|c_{t+1}|=|c_t|+|a_t|+|o_t|', lbl:'o contexto soma ação (400) e observação (2.200)'},
    {n:2, tex:'|c_{t+1}|=|c_t|+|a_t|+|o_t|-\\mathbf 1[\\text{compactar}]\\,\\Delta_t', lbl:'com compactação o contexto cai em Δ_t'},
    {n:2, tex:'c\'=c_0+\\rho\\,(c-c_0),\\quad\\rho=0{,}25', lbl:'compactação: sobra 25% do histórico (60.200 → 17.300)'},
    {n:3, tex:'|c_t|=3000+2600\\,t\\quad(\\text{sem compactar})', lbl:'cresce linear: passa de 100 mil no turno 38'},
    {n:4, tex:'\\mathrm{save}(s_t)\\quad\\forall\\,t\\in\\{1,\\dots,T\\}', lbl:'checkpoint depois de cada turno'},
    {n:5, tex:'s_t\\leftarrow\\mathrm{load}(ck_{t-1})', lbl:'retomada: restaura o último checkpoint válido'}
  ],
  charts:[
    {name:'Contexto × turnos', prov:'calc', note:'Contexto de um agente com +2.600 tokens por turno, base de 3.000 e compactação que mantém 25% do histórico. Sem compactar, passa dos 100 mil tokens da janela no turno 38; com gatilho de 60 mil, o pico fica em 60.200.',
      fn: api => DL.C.lines({xmin:0, xmax:NT, ymin:0, ymax:110000, xl:'turnos', yl:'tokens no contexto', l:56,
        xt:[0,10,20,30,40], yt:[0,25000,50000,75000,100000], yf:v=>(v/1000)+'k', endLabels:true, tf:v=>api.nf(v,0),
        series:[{name:'sem compactar', pts:SNC.pts, col:'#8a96a3', dash:[5,4], w:1.8, ldy:-4},{name:'gatilho 60k', pts:S60.pts, col:DL.SER[0], w:2.4, ldy:8},
                {name:'janela 100k', pts:[[0,WIN],[NT,WIN]], col:DL.SER[1], w:1.5, dash:[5,4], nolabel:true}],
        marks:S60.cks.map(k=>({x:k[0], label:'compacta'}))})(api)},
    {name:'Tokens lidos acumulados', prov:'calc', note:'Cada turno relê o contexto inteiro. Em 40 turnos, sem compactar são 2,15 milhões de tokens lidos; com gatilho de 60 mil, 1,33 milhão (−38%); com 30 mil, 0,71 milhão (−67%). O resumo em si também custa uma chamada, não contada aqui.',
      fn: api => DL.C.lines({xmin:1, xmax:NT, ymin:0, ymax:2.3e6, xl:'turnos', yl:'tokens lidos (milhões)', l:56,
        xt:[1,10,20,30,40], yt:[0,5e5,1e6,1.5e6,2e6], yf:v=>nf(v/1e6,1), endLabels:true, tf:v=>fmtInt(v),
        series:[{name:'sem compactar', pts:SNC.cum, col:DL.SER[1], w:2.4},{name:'gatilho 60k', pts:S60.cum, col:DL.SER[0], w:2.4},{name:'gatilho 30k', pts:S30.cum, col:DL.SER[2], w:2.4}]})(api)}
  ],
  cards:{
    oque:'O estado do run reúne IDs, mensagens, agente atual, contadores de orçamento e motivo de parada; a sessão guarda o que persiste entre pedidos. Checkpoints tornam o run retomável.',
    intuicao:'É o prontuário de um paciente: o histórico fica no arquivo (sessão), a consulta de hoje tem a ficha própria (run), e cada etapa é registrada para o médico retomar de onde parou.',
    quando:'Agentes longos, com ferramentas que têm efeito colateral, aprovação humana ou risco de falha no meio: nesses casos o estado precisa sobreviver ao processo.',
    limite:'Compactar perde detalhes antigos; estado mutável compartilhado entre agentes paralelos gera condições de corrida. Prompts logados no estado exigem tratar PII.',
    custo:'Um checkpoint por turno custa uma escrita (barata perto de uma chamada ao modelo). A compactação troca uma chamada de resumo por menos tokens lidos nos turnos seguintes.'
  },
  refs:[
    {k:'soft', t:'OpenAI Agents SDK, documentation (sessions).', u:'https://openai.github.io/openai-agents-python/'},
    {k:'soft', t:'LangGraph. Persistence and checkpoints.', u:'https://langchain-ai.github.io/langgraph/concepts/persistence/'},
    {k:'soft', t:'Anthropic (2025). Effective context engineering for AI agents.', u:'https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'}
  ],
  books:[]
});
})();
