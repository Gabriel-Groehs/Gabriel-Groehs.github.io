/* Multiagente: supervisor, handoffs e especialistas — Anthropic (2025, sistema de pesquisa multiagente), OpenAI Agents SDK (handoffs),
   Lei de Amdahl (1967). Conteúdo: architecture_ai.html, T('multiagent'). Exemplo ilustrativo (sim): trabalho total de 20 min, 3 min seriais
   (planejar 1 + sintetizar 2), 17 min paralelizáveis (p = 0,85) divididos em 6, 6 e 5 min; contextos de 14k (supervisor), 22k, 18k e 16k tokens
   contra 24k de um agente único. Tempos, speedup e tokens saem das constantes abaixo. */
(function(){
const PLAN = 1, SYN = 2, W = [6,6,5], WN = ['Researcher','Analyst','Coder'];
const SER = PLAN+SYN, PAR = W.reduce((a,b)=>a+b,0), TOT = SER+PAR, P = PAR/TOT;
const TMULTI = SER+Math.max(...W), SPEED = TOT/TMULTI;
const amd = (n,p) => 1/((1-p)+p/n);
const CAP = 1/(1-P);
const TK = [14,22,18,16], TKS = TK.reduce((a,b)=>a+b,0), TK1 = 24;
const f2 = v => v.toFixed(2).replace('.',','), f1 = v => v.toFixed(1).replace('.',',');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'multiagent', name:'Multiagente', full:'Supervisor, handoffs e especialistas', year:2025,
  authors:'Anthropic Engineering', venue:'Anthropic Engineering Blog, 2025',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Dividir a tarefa entre agentes especializados paraleliza e isola contextos, mas custa tokens e coordenação. A parte serial (planejar e sintetizar) limita o ganho, como na Lei de Amdahl.',
  diaTitle:'handoff, supervisor e trabalhadores, contrato de delegação, Lei de Amdahl e custo em tokens',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    const T = (x,y,t,n,o={}) => D.txt(x,y,t,Object.assign({s:n,n:n,hot:[n]},o));
    let s = '';
    /* ---------- A · handoff ---------- */
    s += D.plate({x:16,y:30,w:300,h:262,label:'HANDOFF · TRANSFERE O CONTROLE',s:0,n:0,hot:[0]});
    s += D.box({x:32,y:58,w:138,h:36,t:'Usuário',sub:'“cobrança duplicada”',fs:12.5,s:0,n:0,c:'ghost'});
    s += E([[101,94],[101,110]],{s:0,n:0});
    s += D.box({x:32,y:112,w:138,h:44,t:'Triagem',sub:'classifica o pedido',fs:13,s:0,n:0,badge:false});
    s += E([[101,156],[101,198]],{s:0,n:0,label:'handoff',lx:112,ly:182,la:'start'});
    s += D.box({x:32,y:200,w:138,h:44,t:'Billing',sub:'assume a conversa',fs:13,s:0,n:0,c:'dark',badge:false});
    s += D.box({x:188,y:112,w:112,h:132,t:'',s:0,n:0,c:'ghost',badge:false});
    s += T(244,132,'transfere:',0,{c:'tmb',size:11.5});
    ['• histórico','• resumo','• ferramentas','• instruções'].forEach((l,i)=>{ s += T(198,156+i*22,l,0,{c:'t2',a:'start'}); });
    s += T(166,272,'quem recebe responde ao usuário',0,{c:'t2'});
    /* ---------- B · supervisor + trabalhadores ---------- */
    s += D.plate({x:328,y:30,w:616,h:262,label:'ORQUESTRADOR-TRABALHADORES · AGENTS-AS-TOOLS',s:1,n:1,hot:[1]});
    s += T(404,118,'agents-as-tools',1,{c:'t2'});
    s += D.box({x:344,y:130,w:120,h:60,t:'Supervisor',sub:'planeja · '+PLAN+' min',fs:13.5,s:1,n:1,c:'dark'});
    const wy = [58,134,210], sk = ['22k','18k','16k'], rs = ['1,4k','1,1k','0,9k'];
    W.forEach((w,i)=>{
      const cy = wy[i]+26;
      s += E(i===1?[[464,160],[500,160]]:[[464,160],[482,160],[482,cy],[500,cy]],{s:1,n:1});
      s += D.box({x:500,y:wy[i],w:150,h:52,t:WN[i],sub:sk[i]+' tokens · '+w+' min',fs:13,s:1,n:1,badge:false,c:i===2?'soft':''});
      s += E([[650,cy],[676,cy]],{s:1,n:1});
      s += D.box({x:676,y:cy-15,w:104,h:30,t:'resumo '+rs[i],fs:12,s:1,n:1,badge:false,rx:5,c:'soft'});
      s += E(i===1?[[780,cy],[820,cy]]:[[780,cy],[800,cy],[800,160],[820,160]],{s:1,n:1,flow:false});
    });
    s += D.box({x:820,y:130,w:108,h:60,t:'Síntese',sub:'serial · '+SYN+' min',fs:13.5,s:1,n:1,c:'dark',badge:false});
    s += T(636,280,'contextos separados · resultados condensados',1,{c:'t2'});
    /* ---------- C · contrato + custo ---------- */
    s += D.plate({x:16,y:306,w:456,h:262,label:'CONTRATO DE DELEGAÇÃO · CUSTO EM TOKENS',s:2,n:2,hot:[2,4]});
    const CT = [['objetivo','comparar 3 fontes sobre inadimplência'],['contexto','só o necessário: 3 URLs, 2023–24'],['formato','{resumo ≤ 200 palavras, fontes[]}'],['limites','≤ 8 buscas · 25k tokens · 6 min'],['pronto','resumo cita ≥ 3 fontes primárias']];
    CT.forEach((c,i)=>{
      const y = 330+i*28;
      s += D.box({x:32,y:y,w:84,h:24,t:c[0],fs:12,s:2,n:2,badge:false,rx:5,c:i===0?'dark':'soft'});
      s += T(126,y+16,c[1],2,{c:'t2',a:'start'});
    });
    const U = 5.4; let bx = 32;
    s += T(32,490,'tokens por tarefa (k)',4,{c:'tm',a:'start',size:11});
    TK.forEach((k,i)=>{ s += D.box({x:bx,y:496,w:k*U-2,h:22,t:(i===0?'sup ':'')+k+'k',fs:11.5,s:4,n:4,badge:false,rx:3,c:i===0?'dark':'soft'}); bx += k*U; });
    s += T(32+TKS*U+8,512,'Σ '+TKS+'k',4,{c:'tmb',a:'start'});
    s += D.box({x:32,y:526,w:TK1*U-2,h:22,t:'único '+TK1+'k',fs:11.5,s:4,n:4,badge:false,rx:3});
    s += T(32+TK1*U+8,542,'razão '+TKS+'/'+TK1+' = '+f1(TKS/TK1)+'×',4,{c:'tmb',a:'start'});
    /* ---------- D · Amdahl ---------- */
    s += D.plate({x:484,y:306,w:460,h:262,label:'AMDAHL · PARTE SERIAL LIMITA',s:3,n:3,hot:[3]});
    const u = 12, gx = 600;
    s += T(590,354,'agente único',3,{c:'t2',a:'end'});
    const SEQ = [['',PLAN],['R',W[0]],['A',W[1]],['C',W[2]],['',SYN]];
    let sx = gx; SEQ.forEach((q,i)=>{ s += D.box({x:sx,y:342,w:q[1]*u-1,h:22,t:q[0],fs:11.5,s:3,n:3,badge:false,rx:3,c:(i===0||i===4)?'dark':'soft'}); sx += q[1]*u; });
    s += T(gx+TOT*u+8,358,TOT+' min',3,{c:'tmb',a:'start'});
    s += T(590,404,'multiagente',3,{c:'t2',a:'end'});
    s += D.box({x:gx,y:388,w:PLAN*u-1,h:34,t:'',s:3,n:3,badge:false,rx:3,c:'dark'});
    W.forEach((w,i)=>{ s += D.box({x:gx+PLAN*u,y:388+i*12,w:w*u-1,h:10,t:'',s:3,n:3,badge:false,rx:3,c:'soft'}); });
    s += D.box({x:gx+(PLAN+6)*u,y:388,w:SYN*u-1,h:34,t:'',s:3,n:3,badge:false,rx:3,c:'dark'});
    s += T(gx+TMULTI*u+8,410,TMULTI+' min',3,{c:'tmb',a:'start'});
    [0,5,10,15,20].forEach(v=>{ s += T(gx+v*u,440,String(v),3,{c:'tm',size:10.5}); });
    s += T(530,440,'min',3,{c:'tm',size:10.5});
    const SN = [1,2,3,4,5,6,7,8];
    s += D.bars({x:520,y:470,w:290,h:62,vals:SN.map(n=>amd(n,P)),max:4,gap:8,labels:SN.map(String),lsize:11,s:3,n:3});
    s += T(520,466,'S(n)',3,{c:'tm',a:'start',size:11});
    s += T(826,488,'p = '+f2(P),3,{c:'tmb',a:'start'});
    s += T(826,508,'S(3) = '+f2(amd(3,P)),3,{c:'t2',a:'start'});
    s += T(826,528,'teto '+f1(CAP)+'×',3,{c:'tmb',a:'start'});
    s += T(714,560,'speedup real '+TOT+'/'+TMULTI+' = '+f2(SPEED)+'× (6, 6, 5 desbalanceado)',3,{c:'t2'});
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c=>{ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); }); },
  steps:[
    {t:'Handoff', d:'transfere o controle', cap:'No <b>handoff</b>, a triagem classifica o pedido e passa o controle, com o histórico, a um agente especialista, que assume a conversa. Não há supervisor: quem recebe responde ao usuário.',
      ex:'A_{\\text{triagem}}\\xrightarrow{h}A_{\\text{billing}}'},
    {t:'Supervisor + trabalho', d:'agents-as-tools', cap:'No padrão orquestrador-trabalhadores, o supervisor delega subtarefas a sub-agentes com contextos próprios. Cada um devolve só um <b>resumo condensado</b>: 22 mil tokens de trabalho viram 1,4 mil na síntese.',
      ex:'22\\text{k}\\to1{,}4\\text{k tokens}'},
    {t:'Contrato', d:'5 campos de delegação', cap:'Sem <b>contrato de delegação</b>, os sub-agentes duplicam trabalho ou divergem. Ele fixa objetivo, contexto mínimo, formato de saída, limites e critério de pronto.',
      ex:'g_i=(o,\\,c,\\,f,\\,\\ell,\\,\\pi)'},
    {t:'Lei de Amdahl', d:'a parte serial limita', cap:'Planejar e sintetizar são seriais (3 de 20 min). Com 3 trabalhadores o total cai de 20 para <b>9 min</b> (2,22×); mesmo com infinitos agentes o teto é 6,7×.',
      ex:'S(3)=\\tfrac{1}{0{,}15+0{,}85/3}=2{,}31'},
    {t:'Custo em tokens', d:'soma dos contextos', cap:'Cada contexto custa: supervisor e sub-agentes somam <b>70 mil tokens</b>, contra 24 mil de um agente só. O ganho de tempo e de qualidade precisa pagar esses 2,9×.',
      ex:'14+22+18+16=70\\text{k}\\ \\text{vs}\\ 24\\text{k}'}
  ],
  fm:[
    {n:0, tex:'A_{\\text{triagem}}\\xrightarrow{\\text{handoff}(h)}A_{\\text{billing}}', lbl:'controle e histórico h passam ao especialista'},
    {n:1, tex:'y=\\mathrm{Sint}\\big(\\{\\mathrm{sub}_i(g_i)\\}_{i=1}^{n}\\big)', lbl:'supervisor delega g_i e sintetiza os resumos'},
    {n:2, tex:'g_i=(o,\\ c,\\ f,\\ \\ell,\\ \\pi)', lbl:'contrato: objetivo, contexto, formato, limites, pronto'},
    {n:3, tex:'S(n)=\\frac{1}{(1-p)+p/n}\\ \\to\\ \\frac{1}{1-p}', lbl:'Amdahl com p = 0,85: S(3) = 2,31 e teto de 6,7×'},
    {n:4, tex:'T_{\\text{total}}\\approx T_{\\text{sup}}+\\sum_{i=1}^{n}T_{\\text{sub}_i}', lbl:'14k + 22k + 18k + 16k = 70k, contra 24k de um agente'}
  ],
  charts:[
    {name:'Speedup × sub-agentes', prov:'calc', note:'Lei de Amdahl: S(n) = 1/((1−p) + p/n) para p = 0,85 e p = 0,95. Com p = 0,85 o teto é 6,7× (depois de uns 8 agentes quase nada muda); o ideal linear é inalcançável.',
      fn: api => {
        const ns = []; for (let n=1;n<=32;n++) ns.push(n);
        return DL.C.lines({xmin:1, xmax:32, ymin:0, ymax:20, xl:'agentes em paralelo n', yl:'speedup', l:44,
          xt:[1,8,16,24,32], yt:[0,5,10,15,20], yf:v=>String(v), tf:v=>api.nf(v,0), endLabels:false,
          series:[{name:'ideal linear', pts:[[1,1],[20,20]], col:'#8a96a3', w:1.5, dash:[5,4]},{name:'p = 0,95', pts:ns.map(n=>[n,amd(n,.95)]), col:DL.SER[1]},{name:'p = 0,85', pts:ns.map(n=>[n,amd(n,P)]), col:DL.SER[0]}],
          points:[{x:3, y:amd(3,P), col:DL.SER[0], label:'2,31', dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Padrões de coordenação entre agentes: handoff (o controle passa a um especialista) e orquestrador-trabalhadores (o supervisor delega, sub-agentes trabalham em contextos próprios e devolvem resumos).',
    intuicao:'Como uma obra: vários especialistas em paralelo só ajudam se houver contrato claro e se a parte que depende de todos (planejar e fechar) não for o gargalo.',
    quando:'Tarefas amplas com partes independentes (buscas em muitas fontes) ou contextos conflitantes. Comece com um agente e só divida quando houver paralelismo real.',
    limite:'A parte serial limita o ganho; sem contrato os agentes duplicam ou divergem; escrita paralela no mesmo recurso gera conflitos; coordenação é um novo modo de falha.',
    custo:'Tokens somam o supervisor e todos os sub-agentes (aqui 2,9× um agente único) e o tempo de parede melhora só até o teto de Amdahl.'
  },
  refs:[
    {k:'paper', t:'Anthropic (2025). How we built our multi-agent research system.', u:'https://www.anthropic.com/engineering/multi-agent-research-system'},
    {k:'soft', t:'OpenAI. Agents SDK: Handoffs.', u:'https://openai.github.io/openai-agents-python/handoffs/'},
    {k:'paper', t:'Wu, Q. et al. (2023). AutoGen: enabling next-gen LLM applications via multi-agent conversation. arXiv:2308.08155.', u:'https://arxiv.org/abs/2308.08155'},
    {k:'paper', t:'Hong, S. et al. (2023). MetaGPT: meta programming for a multi-agent collaborative framework. arXiv:2308.00352.', u:'https://arxiv.org/abs/2308.00352'}
  ],
  books:[]
});
})();
