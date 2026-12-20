/* Controle do loop — architecture_ai.html, T('loop_control'). Referências: Anthropic, Building effective agents (2024); OpenAI Agents SDK, Running agents; Reflexion (Shinn et al., 2023).
   Portão do código da página: contrato satisfeito → finish; turno ≥ max_turns → escalate; estagnação (k = 3) → replan; retentável e retries < 2 → retry; senão continue.
   Run ilustrativo de 8 turnos (max_turns = 10): o estado fica igual nos turnos 3 a 6 (timeout nos testes). A soma de estagnação usa a janela dos últimos k turnos:
   c_t = Σ_{i=t−k+1..t} 1[s_i = s_{i−1}] (a página escreve de t−k a t, que tem k+1 termos; aqui a janela tem k termos para que "≥ k" signifique k repetições seguidas).
   Sucesso por tentativa p = 0,3 (ilustrativo): P(≤T) = 1 − (1−p)^T; T95 = ⌈ln 0,05 / ln(1−p)⌉. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const pc = v => Math.round(v*100)+'%';
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const K = 3, TMAX = 10, RMAX = 2, P0 = .3;
const RUN = [  /* ação, estado (hash), observação, retentável, contrato ok */
  ['search_docs','a1f3','achou 3 docs',0,0], ['edit_file','7be0','diff aplicado',0,0],
  ['run_tests','c4d9','timeout',1,0], ['run_tests','c4d9','timeout',1,0], ['run_tests','c4d9','timeout',1,0], ['run_tests','c4d9','timeout',1,0],
  ['edit_file(60)','1e8b','diff aplicado',0,0], ['run_tests','f02a','12/12 testes',0,1]];
const EQ = RUN.map((r,i) => i && r[1]===RUN[i-1][1] ? 1 : 0);
const CC = RUN.map((r,i) => { let s = 0; for (let j=Math.max(0,i-K+1); j<=i; j++) s += EQ[j]; return s; });
let ret = 0; const GATE = RUN.map((r,i) => { const t = i+1;
  if (r[4]) return 'finish'; if (t >= TMAX) return 'escalate'; if (CC[i] >= K) return 'replan';
  if (r[3] && ret < RMAX){ ret++; return 'retry'; } return 'continue'; });          /* continue, continue, retry, retry, continue, replan, continue, finish */
const NRE = GATE.filter(g=>g==='retry').length, NRP = GATE.filter(g=>g==='replan').length;
const PS = (p,T) => 1-Math.pow(1-p,T);
const T95 = p => Math.ceil(Math.log(.05)/Math.log(1-p));
const RULES = [['contract_satisfied(obs)','finish',1],['turno ≥ max_turns ('+TMAX+')','escalate',1],['estagnado (c ≥ k = '+K+')','replan',2],['retentável ∧ retries < '+RMAX,'retry',3],['caso contrário','continue',4]];

DL.model({
  id:'loop_control', name:'Controle do loop', full:'Avaliar progresso e decidir: finish, escalate, replan, retry ou continue', year:2024,
  authors:'Anthropic (Building effective agents); OpenAI (Agents SDK, Running agents); Noah Shinn et al. (Reflexion)', venue:'Anthropic 2024; OpenAI Agents SDK; Reflexion 2023',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'Depois de cada observação, um portão com regras em ordem decide: finalizar, escalar, replanejar, repetir ou seguir. Neste run, estagnação no turno 6 vira replan e o turno 8 fecha com sucesso.',
  diaTitle:'run turno a turno, portão com regras em ordem, detector de estagnação e sucesso acumulado por tentativas',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · run */
    const CX = {t:34, a:48, s:160, o:202, c:318, g:352};
    let tb = ['t','ação','estado s_t','observação','c','portão'].map((h,i)=>D.txt([CX.t,CX.a,CX.s,CX.o,CX.c,CX.g][i],68,h,{c:'tm',a:i===0||i===4?'middle':'start',s:0,n:0,hot:[0],size:10.5})).join('');
    tb += E([[28,75],[476,75]],{s:0,n:0,noarrow:true,flow:false});
    RUN.forEach((r,i)=>{ const y = 93+i*22.5, last = i===7;
      tb += D.txt(CX.t,y,String(i+1),{c:'t2',s:0,n:0,hot:[0],size:11})+D.txt(CX.a,y,r[0],{c:'t2',a:'start',s:0,n:0,hot:[0],size:11})
         +  D.txt(CX.s,y,r[1],{c:EQ[i]?'tmb':'t2',a:'start',s:2,n:2,hot:[2],size:11})+D.txt(CX.o,y,r[2],{c:last?'tmb':'t2',a:'start',s:0,n:0,hot:last?[0,1]:[0],size:11})
         +  D.txt(CX.c,y,String(CC[i]),{c:CC[i]>=K?'tmb':'t2',s:2,n:2,hot:[2],size:11})+D.txt(CX.g,y,GATE[i],{c:GATE[i]==='continue'?'t2':'tmb',a:'start',s:4,n:4,hot:last?[4,5]:[4],size:11}); });
    /* C · estagnação */
    let cs = '';
    RUN.forEach((r,i)=>{ const x = 112+i*50, eq = EQ[i];
      cs += D.box({x,y:346,w:42,h:30,c:eq?'soft':'ghost',t:r[1],fs:11,s:2,n:2,badge:false});
      cs += D.txt(x+21,398,String(eq),{c:eq?'tmb':'t2',s:2,n:2,hot:[2],size:11.5});
      const h = CC[i]*18;
      if (h) cs += `<rect class="gr" x="${x+9}" y="${(512-h).toFixed(1)}" width="24" height="${h}" rx="3" fill="var(--bc)" fill-opacity="${CC[i]>=K?.9:.45}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      cs += D.txt(x+21,(h?507-h:508),String(CC[i]),{c:CC[i]>=K?'tmb':'t2',s:2,n:2,hot:[2],size:11}); });
    /* D · sucesso acumulado */
    let bs = '';
    for (let T=1; T<=10; T++){ const v = PS(P0,T), h = v*150, x = 596+(T-1)*32, hi = T===1+RMAX || T===T95(P0);
      bs += `<rect class="gr" x="${x}" y="${(500-h).toFixed(1)}" width="24" height="${h.toFixed(1)}" rx="3" fill="var(--bc)" fill-opacity="${hi?.9:.38}" ${D.dat({s:3,n:3,hot:[3]})}/>`;
      bs += D.txt(x+12,(494-h).toFixed(1),pc(v),{c:hi?'tmb':'t2',s:3,n:3,hot:[3],size:10.5});
      bs += D.txt(x+12,514,String(T),{c:'tm',s:3,n:3,hot:[3],size:10.5}); }
    return `
    <!-- A · run -->
    ${D.plate({x:16,y:30,w:470,h:262,label:'RUN DO AGENTE · TURNO A TURNO',s:0,n:0,hot:[0,4]})}
    ${tb}
    ${D.txt(32,281,'registro: motivo = finish · turnos 8/'+TMAX+' · retries '+NRE+' · replans '+NRP,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}

    <!-- B · portão -->
    ${D.plate({x:500,y:30,w:444,h:262,label:'PORTÃO · gate(state, obs)',s:1,n:1,hot:[1,2,3,4]})}
    ${RULES.map((r,i)=>{ const y = 58+i*44, s = r[2];
      return D.box({x:514,y,w:256,h:34,c:i===4?'ghost':'',t:r[0],fs:12.5,s,n:s,badge:false})
           + E([[770,y+17],[800,y+17]],{s,n:s})
           + D.box({x:800,y,w:130,h:34,c:r[1]==='finish'?'dark':'soft',t:r[1],fs:13,s,n:s,badge:false})
           + (i?E([[642,y-10],[642,y]],{s,n:s,label:'senão',lx:650,ly:y-2,la:'start'}):''); }).join('')}

    <!-- C · estagnação -->
    ${D.plate({x:16,y:306,w:520,h:240,label:'ESTAGNAÇÃO · k = '+K+' ESTADOS IGUAIS SEGUIDOS',s:2,n:2,hot:[2]})}
    ${D.txt(30,365,'estado s_t',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(30,398,'1[s_i=s_i−1]',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(30,476,'contador c_t',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${cs}
    ${E([[126,512-K*18],[522,512-K*18]],{s:2,n:2,dash:true,flow:false,noarrow:true})}
    ${D.txt(30,512-K*18+4,'limite k = '+K,{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(112,424,'turno 6: c = 3 ≥ k  →  replan',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(30,534,'c_t = Σ 1[s_i = s_i−1] nos últimos k turnos',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11})}

    <!-- D · retries -->
    ${D.plate({x:550,y:306,w:394,h:240,label:'SUCESSO ACUMULADO · p = '+nf(P0,1),s:3,n:3,hot:[3]})}
    ${E([[586,500-.95*150],[926,500-.95*150]],{s:3,n:3,dash:true,flow:false,noarrow:true})}
    ${D.txt(586,500-.95*150-5,'95%',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    ${bs}
    ${E([[590,500],[926,500]],{s:3,n:3,noarrow:true,flow:false})}
    ${D.txt(566,534,'P = 1 − 0,7^T · 3 tentativas: '+pc(PS(P0,1+RMAX))+' · 95% em T = '+T95(P0),{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11})}
    `;
  },
  steps:[
    {t:'Avaliar o turno', d:'o contrato foi atingido?', cap:'Depois de cada observação, o loop pergunta se o objetivo foi atingido. Um <b>avaliador explícito</b> (checagem programática ou LLM com rubrica) decide, em vez de o modelo "achar que acabou".',
      ex:'12/12\\;\\text{testes}\\Rightarrow\\text{contrato ok}'},
    {t:'Sucesso e orçamento', d:'finish ou escalate', cap:'Duas regras vêm primeiro: contrato satisfeito encerra com <b>finish</b>; turno acima do limite (10) escala para um humano. No run, o turno 8 passa nos testes e termina com 2 turnos de folga.',
      ex:'t=8<T_{\\max}=10'},
    {t:'Estagnação', d:'k estados iguais', cap:'Se o estado não muda por <b>k = 3</b> turnos seguidos, o agente gira em falso. Nos turnos 4 a 6 o estado c4d9 se repete: no 6 a soma chega a 3 e o portão manda replanejar.',
      ex:'\\textstyle\\sum_{i=4}^{6}\\mathbf 1[s_i=s_{i-1}]=3\\ge k'},
    {t:'Retry limitado', d:'$1-(1-p)^T$', cap:'Erro retentável (timeout) permite repetir, mas só 2 vezes. Com p = 0,3 por tentativa, 3 tentativas somam 66%; sem mudar o plano, o ganho marginal cai e 95% só vem em 9.',
      ex:'1-0{,}7^{3}=0{,}657'},
    {t:'Decisão por turno', d:'a 1ª regra que casa', cap:'O portão avalia as regras em ordem e a primeira que casa vence: continue, continue, retry, retry, continue, <b>replan</b>, continue, <b>finish</b>. A estagnação vem antes do retry.',
      sym:[['r_1\\ldots r_5','regras em ordem de prioridade'],['i^{*}','primeira regra verdadeira']]},
    {t:'Parada e registro', d:'motivo, turnos, retries', cap:'O run termina com um registro: <b>stop_reason = finish</b>, 8 de 10 turnos, 2 retries e 1 replan. A distribuição do motivo de parada entre runs mostra se o agente falha por orçamento ou por estagnação.',
      ex:'t=8\\;\\text{de}\\;10\\ \\text{turnos}'}
  ],
  fm:[
    {n:0, tex:'\\mathrm{ok}_t=\\mathbf 1\\big[\\text{contrato}(o_t)\\big]', lbl:'avaliador: o contrato de saída foi satisfeito?'},
    {n:1, tex:'\\mathrm{ok}_t\\ \\Rightarrow\\ \\text{finish}', lbl:'sucesso encerra o loop'},
    {n:1, tex:'t\\ge T_{\\max}\\ \\Rightarrow\\ \\text{escalate}', lbl:'orçamento de turnos (T_max = 10)'},
    {n:2, tex:'c_t=\\sum_{i=t-k+1}^{t}\\mathbf 1[s_i=s_{i-1}]', lbl:'repetições de estado nos últimos k turnos'},
    {n:2, tex:'\\mathrm{stall}_t=[\\,c_t\\ge k\\,]\\ \\Rightarrow\\ \\text{replan}', lbl:'estagnação (k = 3) manda replanejar'},
    {n:3, tex:'P(\\text{sucesso}\\le T)=1-(1-p)^{T}', lbl:'sucesso acumulado em até T tentativas independentes'},
    {n:3, tex:'T_{95}=\\Big\\lceil\\frac{\\ln0{,}05}{\\ln(1-p)}\\Big\\rceil', lbl:'tentativas para 95% (p = 0,3 dá 9)'},
    {n:4, tex:'a_t=r_{i^{*}},\\quad i^{*}=\\min\\{i:\\mathrm{cond}_i\\}', lbl:'a primeira regra verdadeira define a ação'},
    {n:5, tex:'\\text{run}=(\\text{motivo},\\,t,\\,n_{\\text{retry}},\\,n_{\\text{replan}})', lbl:'registro de parada do run'}
  ],
  charts:[
    {name:'Sucesso × tentativas', prov:'calc', note:'Sucesso acumulado P(≤T) = 1 − (1 − p)^T para chances por tentativa de 10% a 80%. Com p = 0,3, 3 tentativas dão 66% e 9 dão 96%. Com p baixo, insistir é desperdício: replaneje.',
      fn: api => { const ts = []; for (let t=0; t<=15; t++) ts.push(t);
        const cols = [DL.SER[3]||DL.SER[1], DL.SER[0], DL.SER[2], DL.SER[1]];
        return DL.C.lines({xmin:0, xmax:15, ymin:0, ymax:1, xl:'tentativas T', yl:'P(sucesso ≤ T)', l:46, xt:[0,3,5,9,12,15], xf:v=>String(v), yt:[0,.25,.5,.75,.95], yf:v=>pc(v), endLabels:true, tf:v=>pc(v),
          series:[.1,.3,.5,.8].map((p,i)=>({name:'p '+nf(p,1), pts:ts.map(t=>[t,PS(p,t)]), col:cols[i], w:p===P0?2.6:2})).concat([{name:'95%', pts:[[0,.95],[15,.95]], col:'#8a96a3', w:1.3, dash:[4,4], nolabel:true}]),
          points:[{x:9, y:PS(P0,9), col:DL.SER[0], label:'p = 0,3: 9 tentativas', dx:6, dy:22}]})(api); }},
    {name:'Tentativas para 95%', prov:'calc', note:'T95 = ⌈ln 0,05 ÷ ln(1 − p)⌉: o número de tentativas independentes para chegar a 95%. Com p = 0,05 são 59; com p = 0,8, só 2. Limite de retries deve acompanhar p.',
      fn: api => DL.C.bars({cats:['p = 0,05','p = 0,10','p = 0,20','p = 0,30','p = 0,50','p = 0,80'], series:[{name:'tentativas T95', vals:[.05,.1,.2,.3,.5,.8].map(T95)}], dec:0, unit:'', xl:'tentativas para 95% de sucesso', catHead:'Chance por tentativa', hl:[3]})(api)}
  ],
  cards:{
    oque:'O portão que roda após cada observação: confere se o objetivo foi atingido, se há progresso e se vale continuar, repetir, replanejar, escalar ou terminar.',
    intuicao:'É o árbitro de um jogo com relógio: encerra quando alguém vence, para no tempo regulamentar, avisa quando ninguém avança e só permite um número fixo de repetições.',
    quando:'Em qualquer agente com mais de um turno. Sem condição de parada verificável, o loop depende do modelo achar que terminou, ou gira até estourar o orçamento.',
    limite:'A janela de estagnação só vê repetição exata do estado; ciclos longos escapam. A chance p é suposição, e tentativas reais não são independentes.',
    custo:'Quase nulo para regras programáticas; um avaliador LLM com rubrica soma uma chamada por turno, mas evita turnos inúteis.'
  },
  refs:[
    {k:'soft', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'soft', t:'OpenAI Agents SDK. Running agents (agent loop).', u:'https://openai.github.io/openai-agents-python/running_agents/'},
    {k:'paper', t:'Shinn, N. et al. (2023). Reflexion: Language Agents with Verbal Reinforcement Learning. arXiv:2303.11366.', u:'https://arxiv.org/abs/2303.11366'}
  ],
  books:[]
});
})();
