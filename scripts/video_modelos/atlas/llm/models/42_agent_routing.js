/* Roteamento — Anthropic, Building effective agents (2024; workflow "routing"); RouteLLM (Ong et al., 2024); FrugalGPT (Chen, Zaharia & Zou, 2023).
   Exemplo ilustrativo: "Qual o prazo de compensação de um Pix agendado?". Probabilidades das rotas (softmax do classificador): faq 0,22, knowledge 0,68,
   multi_step 0,06, action 0,04. Utilidade U = P̂·V − λ·custo − μ·latência com V = 10, λ = 0,5 (custo em US$ por mil requisições), μ = 0,1 por segundo.
   Portões: risco > 0,8 → revisão humana; confiança < 0,6 → pedir esclarecimento. Cascata: fraco 0,10, forte 1,00 (10x), ρ = 0,70 aceito pelo verificador. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const ROUTES = [  /* nome, destino, p(rota|x), P̂(sucesso), custo (US$/mil req), latência (s) */
  ['faq','fast_llm',.22,.55,.20,.6], ['knowledge','rag_workflow',.68,.90,1.00,2.1],
  ['multi_step','research_agent',.06,.93,6.00,14], ['action','tool_workflow',.04,.30,2.00,4]];
const V = 10, LAM = .5, MU = .1, THR = .6, RISK_LIM = .8, RISK = .12;
const U = ROUTES.map(r => r[3]*V - LAM*r[4] - MU*r[5]);
const IBEST = U.indexOf(Math.max(...U)), CONF = Math.max(...ROUTES.map(r=>r[2]));
const CW = .10, CS = 1.00, RHO = .70, EC = CW+(1-RHO)*CS;           // 0,40
const NTOK = 11;
const qual = f => .72+.2*(1-Math.exp(-4.5*f))/(1-Math.exp(-4.5)), cost = f => .1+.9*f;

DL.model({
  id:'routing', name:'Roteamento', full:'Router: normalizar, classificar, pesar utilidade, aplicar portões e cascatear modelos', year:2024,
  authors:'Anthropic (workflow de roteamento); Isaac Ong et al. (RouteLLM); Lingjiao Chen, Matei Zaharia & James Zou (FrugalGPT)', venue:'Anthropic 2024; RouteLLM 2024; FrugalGPT 2023',
  fam:'agent', tipo:'arq', apps:['nlp','gen'],
  summary:'Um router classifica a requisição e a envia ao caminho certo: modelo rápido, RAG, agente ou humano. Pesar sucesso, custo e latência corta o custo médio com pouca perda de qualidade.',
  diaTitle:'classificação por rota, utilidade esperada, portões de risco e confiança, cascata de modelos',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · classificador */
    let pb = '';
    ROUTES.forEach((r,i) => {
      const y = 172+i*20, top = i===IBEST;
      pb += D.txt(40,y+11,r[0],{c:top?'tmb':'t2',a:'start',s:1,n:1,hot:[1],size:11.5});
      pb += `<rect class="grx" x="130" y="${y}" width="${(r[2]*250).toFixed(1)}" height="14" rx="3" fill="var(--bc)" fill-opacity="${top?.88:.35}" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      pb += D.txt(130+r[2]*250+8,y+11,nf(r[2],2),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11.5});
    });
    /* B · utilidade */
    let ub = '';
    ROUTES.forEach((r,i) => {
      const y = 94+i*30, top = i===IBEST;
      ub += D.txt(486,y+14,r[0],{c:top?'tmb':'t2',a:'start',s:2,n:2,hot:[2],size:11.5});
      ub += D.txt(626,y+14,nf(r[3],2),{c:'t2',a:'end',s:2,n:2,hot:[2],size:11.5});
      ub += D.txt(684,y+14,nf(r[4],2),{c:'t2',a:'end',s:2,n:2,hot:[2],size:11.5});
      ub += D.txt(742,y+14,nf(r[5],1)+' s',{c:'t2',a:'end',s:2,n:2,hot:[2],size:11.5});
      ub += `<rect class="grx" x="756" y="${y+2}" width="${(U[i]*15).toFixed(1)}" height="16" rx="3" fill="var(--bc)" fill-opacity="${top?.88:.35}" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      ub += D.txt(756+U[i]*15+6,y+14,nf(U[i],2),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5});
    });
    /* C · portões */
    const RY = [344,378,412,446,480,514];
    const dest = (i,t,sub,c,taken,s) => D.box({x:330,y:RY[i]-15,w:230,h:30,c,t,fs:12.5,s:3,n:3,badge:s,hot:[3]});
    return `
    <!-- A · normalizar e classificar -->
    ${D.plate({x:16,y:30,w:440,h:250,label:'NORMALIZAR E CLASSIFICAR',s:0,n:0,hot:[0,1]})}
    ${D.box({x:30,y:54,w:412,h:32,t:'"Qual o prazo de compensação de um Pix agendado?"',fs:12,s:0,n:0})}
    ${E([[236,86],[236,100]],{s:0,n:0})}
    ${D.box({x:30,y:100,w:412,h:36,c:'soft',t:'normalize(x)',sub:'minúsculas, sem PII · '+NTOK+' tokens',fs:13,s:0,n:0,badge:false})}
    ${E([[236,136],[236,152]],{s:1,n:1})}
    ${D.txt(40,164,'classificador de intenção: P(rota | x)',{c:'tm',a:'start',s:1,n:1,hot:[1],size:11})}
    ${pb}
    ${E([[130+THR*250,166],[130+THR*250,254]],{s:1,n:1,dash:true,flow:false,noarrow:true})}
    ${D.txt(130+THR*250+6,264,'limiar '+nf(THR,2),{c:'tm',a:'start',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(40,264,'conf = '+nf(CONF,2)+' ≥ '+nf(THR,2),{c:'tmb',a:'start',s:1,n:1,hot:[1],size:12})}

    <!-- B · utilidade esperada -->
    ${D.plate({x:470,y:30,w:474,h:250,label:'UTILIDADE ESPERADA POR ROTA',s:2,n:2,hot:[2]})}
    ${D.txt(486,74,'rota',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}${D.txt(626,74,'P̂(suc.)',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5})}${D.txt(684,74,'custo',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5})}${D.txt(742,74,'latência',{c:'tm',a:'end',s:2,n:2,hot:[2],size:10.5})}${D.txt(756,74,'utilidade U',{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5})}
    ${E([[480,80],[934,80]],{s:2,n:2,noarrow:true,flow:false})}
    ${ub}
    ${D.txt(486,236,'U = P̂ · V − λ · custo − μ · latência',{c:'t2',a:'start',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(486,256,'V = '+V+' · λ = '+nf(LAM,1)+' · μ = '+nf(MU,1)+'   →   r* = '+ROUTES[IBEST][0]+' (U = '+nf(U[IBEST],2)+')',{c:'tmb',a:'start',s:2,n:2,hot:[2],size:11.5})}

    <!-- C · portões e rotas -->
    ${D.plate({x:16,y:300,w:560,h:244,label:'ROUTER · PORTÕES E CAMINHOS',s:3,n:3,hot:[3]})}
    ${D.box({x:30,y:328,w:124,h:204,c:'dark',t:'',s:3,n:3})}
    ${D.txt(92,356,'router',{c:'t1',s:3,n:3,hot:[3],size:14})}
    ${D.txt(92,388,'risco = '+nf(RISK,2),{c:'t2',s:3,n:3,hot:[3],size:11.5})}${D.txt(92,410,'conf = '+nf(CONF,2),{c:'t2',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(92,444,'rota r*',{c:'t2',s:3,n:3,hot:[3],size:11.5})}${D.txt(92,464,ROUTES[IBEST][0],{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${E([[154,RY[0]],[330,RY[0]]],{s:3,n:3,dash:true,flow:false,label:'risco &gt; 0,8',lx:242,ly:RY[0]-6})}
    ${E([[154,RY[1]],[330,RY[1]]],{s:3,n:3,dash:true,flow:false,label:'conf &lt; 0,6',lx:242,ly:RY[1]-6})}
    ${E([[154,RY[2]],[330,RY[2]]],{s:3,n:3,dash:true,flow:false,label:ROUTES[0][0],lx:242,ly:RY[2]-6})}
    ${E([[154,RY[3]],[330,RY[3]]],{s:3,n:3,thick:true,label:ROUTES[1][0],lx:242,ly:RY[3]-6})}
    ${E([[154,RY[4]],[330,RY[4]]],{s:3,n:3,dash:true,flow:false,label:ROUTES[2][0],lx:242,ly:RY[4]-6})}
    ${E([[154,RY[5]],[330,RY[5]]],{s:3,n:3,dash:true,flow:false,label:ROUTES[3][0],lx:242,ly:RY[5]-6})}
    ${dest(0,'human_review','','ghost',false,undefined)}
    ${dest(1,'clarify(x)','','ghost',false,false)}
    ${dest(2,ROUTES[0][1],'','soft',false,false)}
    ${dest(3,ROUTES[1][1],'','dark',false,false)}
    ${dest(4,ROUTES[2][1],'','soft',false,false)}
    ${dest(5,ROUTES[3][1],'','soft',false,false)}

    <!-- D · cascata e trace -->
    ${D.plate({x:590,y:300,w:354,h:244,label:'CASCATA DE MODELOS',s:4,n:4,hot:[4,5]})}
    ${D.box({x:604,y:330,w:94,h:42,t:'fraco',sub:'custo '+nf(CW,2),fs:13.5,s:4,n:4})}
    ${E([[698,351],[714,351]],{s:4,n:4})}
    ${D.box({x:714,y:330,w:98,h:42,t:'verificador',sub:'aceita?',c:'soft',fs:13,s:4,n:4,badge:false})}
    ${E([[812,351],[842,351]],{s:4,n:4,label:Math.round(RHO*100)+'%',lx:827,ly:344})}
    ${D.box({x:842,y:330,w:88,h:42,t:'resposta',c:'dark',fs:13.5,s:4,n:4,badge:false})}
    ${E([[763,372],[763,392]],{s:4,n:4,label:Math.round((1-RHO)*100)+'% rejeita',lx:770,ly:386,la:'start'})}
    ${D.box({x:714,y:392,w:98,h:42,t:'forte',sub:'custo '+nf(CS,2),fs:13.5,s:4,n:4,badge:false})}
    ${E([[812,413],[886,413],[886,372]],{s:4,n:4})}
    ${D.txt(767,458,'E[C] = '+nf(CW,2)+' + '+nf(1-RHO,2)+' · '+nf(CS,2)+' = '+nf(EC,2)+'  (contra '+nf(CS,2)+')',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.box({x:602,y:472,w:330,h:34,c:'ghost',t:'',s:5,n:5})}
    ${D.txt(767,486,'trace: rota = '+ROUTES[IBEST][0]+' · conf '+nf(CONF,2)+' · custo '+nf(ROUTES[IBEST][4],2),{c:'tmb',s:5,n:5,hot:[5],size:11})}
    ${D.txt(767,500,'latência '+nf(ROUTES[IBEST][5],1)+' s',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(767,522,'o router é avaliado à parte: acurácia',{c:'t2',s:5,n:5,hot:[5],size:11})}
    ${D.txt(767,537,'e % de tráfego por rota',{c:'t2',s:5,n:5,hot:[5],size:11})}
    `;
  },
  steps:[
    {t:'Requisição', d:'x → normalize(x)', cap:'Antes de rotear, a requisição é normalizada: espaços limpos, caixa baixa e dados pessoais mascarados. O router só vê o texto limpo, com 11 tokens, e decide para onde ele vai.',
      ex:'|x^{\\prime}|=11\\;\\text{tokens}'},
    {t:'Classificar', d:'$\\hat p(r\\mid x)$', cap:'Um classificador de intenção dá a probabilidade de cada rota. A maior é knowledge, com 0,68: essa é a confiança, e ela passa do limiar de 0,60, então o router segue sem perguntar.',
      ex:'\\mathrm{conf}=0{,}68\\ge0{,}60'},
    {t:'Utilidade esperada', d:'$U=\\hat P\\,V-\\lambda c-\\mu\\ell$', cap:'Para escolher entre rotas, pesa-se o valor de acertar contra custo e latência. Com V = 10, λ = 0,5 e μ = 0,1, o RAG vence com U = 8,29: o agente acerta um pouco mais, mas custa seis vezes mais.',
      ex:'U_{\\text{rag}}=9{,}0-0{,}5-0{,}21=8{,}29'},
    {t:'Portões e rotas', d:'risco, confiança, destino', cap:'Dois portões vêm antes da rota: risco acima de 0,8 vai para revisão humana e confiança abaixo de 0,6 pede esclarecimento. Nenhum dispara aqui, e a requisição segue para o RAG.',
      sym:[['s_{\\text{risco}}','0,12: abaixo do limite 0,8'],['\\mathrm{conf}','0,68: acima do mínimo 0,6']]},
    {t:'Cascata de modelos', d:'fraco, verificador, forte', cap:'No roteamento de modelos o fraco responde primeiro e um verificador aceita 70% das respostas. Só os 30% rejeitados sobem ao forte: o custo médio cai de 1,00 para 0,40.',
      ex:'0{,}10+0{,}30\\times1{,}00=0{,}40'},
    {t:'Trace e avaliação', d:'rota, confiança, custo', cap:'Toda decisão deixa um trace com rota, confiança, custo e latência. Como um router errado é ponto único de falha, ele é avaliado à parte: acurácia e percentual de tráfego por rota.',
      sym:[['\\mathrm{acc}','acertos do router ÷ requisições'],['\\%\\,r','fatia do tráfego em cada rota']], ms:5200}
  ],
  fm:[
    {n:0, tex:'x^{\\prime}=\\mathrm{normalize}(x)', lbl:'normalização: limpa o texto e mascara PII'},
    {n:1, tex:'\\hat p(r\\mid x)=\\mathrm{softmax}(z)_r', lbl:'probabilidade de cada rota dada a requisição'},
    {n:1, tex:'\\mathrm{conf}=\\max_r\\hat p(r\\mid x)=0{,}68', lbl:'confiança: a maior probabilidade'},
    {n:2, tex:'U_r=\\hat P_r\\,V-\\lambda\\,c_r-\\mu\\,\\ell_r', lbl:'utilidade: sucesso esperado menos custo e latência'},
    {n:2, tex:'r^{*}=\\arg\\max_{r\\in\\mathcal R}\\,U_r', lbl:'a rota escolhida maximiza a utilidade'},
    {n:3, tex:'s_{\\text{risco}}>0{,}8\\ \\Rightarrow\\ \\text{revisão humana}', lbl:'portão de risco'},
    {n:3, tex:'\\mathrm{conf}<0{,}6\\ \\Rightarrow\\ \\text{esclarecer}', lbl:'portão de confiança: ambíguo, pergunte'},
    {n:4, tex:'\\mathbb E[C]=c_{\\text{fraco}}+(1-\\rho)\\,c_{\\text{forte}}', lbl:'custo médio da cascata (ρ aceito pelo verificador)'},
    {n:5, tex:'\\mathrm{acc}=\\frac{\\#\\text{rota correta}}{\\#\\text{requisições}}', lbl:'acurácia do router, medida à parte'}
  ],
  charts:[
    {name:'Custo médio × ρ', prov:'calc', note:'Custo médio da cascata E[C] = c_fraco + (1 − ρ) · c_forte, com o forte a 1,00. Com o fraco a 0,10 e ρ = 0,70, E[C] = 0,40, 60% menos que sempre usar o forte. A cascata só compensa se ρ &gt; c_fraco.',
      fn: api => { const rs = []; for (let r=0; r<=20; r++) rs.push(r/20);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1.25, xl:'fração aceita pelo fraco (ρ)', yl:'custo médio relativo', l:46,
          xt:[0,.25,.5,.7,1], xf:v=>nf(v,2), yt:[0,.25,.5,.75,1,1.25], yf:v=>nf(v,2), endLabels:true, tf:v=>api.nf(v,2),
          series:[{name:'fraco 0,20', pts:rs.map(r=>[r,.2+(1-r)]), col:DL.SER[2], w:2, ldy:-7},{name:'fraco 0,10', pts:rs.map(r=>[r,CW+(1-r)]), col:DL.SER[0], w:2.4, ldy:3},{name:'fraco 0,05', pts:rs.map(r=>[r,.05+(1-r)]), col:DL.SER[3]||DL.SER[1], w:2, ldy:13},
                  {name:'sempre forte', pts:[[0,1],[1,1]], col:'#8a96a3', w:1.5, dash:[5,4], nolabel:true}],
          points:[{x:RHO, y:EC, col:DL.SER[0], label:'0,40', dx:8, dy:-8}]})(api); }},
    {name:'Fronteira custo × qualidade', prov:'sim', note:'Ilustração didática, não medida: a qualidade satura cedo (q = 0,72 + 0,20 · (1 − e^(−4,5f)) ÷ (1 − e^(−4,5))) e o custo cresce linear (0,10 + 0,90 f). Enviar 30% ao forte dá 95% da qualidade máxima a 37% do custo.',
      fn: api => { const fs = []; for (let i=0; i<=20; i++) fs.push(i/20);
        return DL.C.lines({xmin:0, xmax:1, ymin:0, ymax:1.05, xl:'fração enviada ao modelo forte', yl:'valor relativo', l:46,
          xt:[0,.25,.3,.5,.75,1], xf:v=>Math.round(v*100)+'%', yt:[0,.25,.5,.75,1], yf:v=>nf(v,2), endLabels:true, tf:v=>api.nf(v,2),
          series:[{name:'qualidade', pts:fs.map(f=>[f,qual(f)]), col:DL.SER[0], w:2.4},{name:'custo', pts:fs.map(f=>[f,cost(f)]), col:DL.SER[1], w:2.4}],
          points:[{x:.3, y:qual(.3), col:DL.SER[0], label:'95% da qualidade, 37% do custo', dx:8, dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Um router classifica a requisição e a envia ao caminho mais adequado: modelo rápido, RAG, agente, ação por ferramenta, pedido de esclarecimento ou revisão humana.',
    intuicao:'É a recepção de um hospital: a triagem decide se o caso vai ao clínico geral, ao especialista ou à emergência, e pergunta quando os sintomas são ambíguos.',
    quando:'Quando o tráfego mistura perguntas simples e difíceis: cada caminho pode ter prompt, modelo e ferramentas otimizados, e o custo médio cai.',
    limite:'Um router errado é ponto único de falha: avalie-o separadamente e mantenha uma rota de fallback explícita para baixa confiança.',
    custo:'O classificador é barato (regras, embeddings ou um modelo pequeno); o ganho vem de mandar só os casos difíceis ao modelo caro.'
  },
  refs:[
    {k:'soft', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'},
    {k:'paper', t:'Ong, I. et al. (2024). RouteLLM: Learning to Route LLMs with Preference Data. arXiv:2406.18665.', u:'https://arxiv.org/abs/2406.18665'},
    {k:'paper', t:'Chen, L.; Zaharia, M.; Zou, J. (2023). FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance. arXiv:2305.05176.', u:'https://arxiv.org/abs/2305.05176'}
  ],
  books:[]
});
})();
