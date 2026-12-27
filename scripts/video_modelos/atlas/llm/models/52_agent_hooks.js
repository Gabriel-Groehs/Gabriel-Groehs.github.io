/* Hooks: interceptadores do ciclo de vida. Conteúdo: architecture_ai.html, T('hooks').
   Exemplo: sessão de agente de código com 12 chamadas de ferramenta. Eventos: UserPromptSubmit (1), PreToolUse (12), PostToolUse (12), Stop (1) = 26 execuções.
   Latência (calc, nossa premissa): cada hook leva 40 ms, L = (2n + 2)·t. Garantia (calc): se o modelo obedece a uma instrução do prompt com p = 0,99 por chamada,
   P(sem violação em N chamadas) = p^N; um hook PreToolUse bloqueia em 100% das chamadas. p é ilustrativo (sim). */
(function(){
const NT = 12, TH = 40, NEV = 2*NT+2, LAT = NEV*TH/1000;
const PP = .99, NS = [10,50,100,200];
const pn = (p,n) => Math.pow(p,n);
const f1 = v => v.toFixed(1).replace('.',','), f2 = v => v.toFixed(2).replace('.',',');
const pct1 = v => (v*100).toFixed(1).replace('.',',')+'%';
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);

DL.model({
  id:'hooks', name:'Hooks', full:'Interceptadores determinísticos do ciclo de vida do agente', year:2025,
  authors:'Anthropic (Claude Code)', venue:'Documentação técnica',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Hooks são código seu, em pontos fixos do ciclo de vida: antes do prompt, antes e depois de cada ferramenta, ao parar. Diferente de uma instrução no prompt, o hook bloqueia sempre.',
  diaTitle:'ciclo de vida com hooks, cadeia PreToolUse, garantia contra prompt, PostToolUse, gate no Stop e latência',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    const E = edgeOf(D);
    /* ---------- A · ciclo de vida ---------- */
    const CX = [74,178,282,386], AN = ['Usuário','Hooks','Agente','Ferramenta'];
    let a = '';
    AN.forEach((t,i)=>{
      a += D.box({x:CX[i]-44,y:48,w:88,h:28,t,fs:12.5,c:i===1?'gold':(i===2?'dark':'soft'),rx:6,s:0,n:0,badge:false});
      a += E([[CX[i],78],[CX[i],272]],{s:0,n:0,noarrow:true,flow:false,dash:true});
    });
    [[0,1,'UserPromptSubmit'],[1,2,'prompt + contexto'],[2,1,'PreToolUse(args)'],[1,3,'allow → executa'],[3,1,'PostToolUse'],[1,2,'resultado limpo'],[2,1,'Stop'],[1,0,'resposta final']].forEach(([f,t,l],i)=>{
      const y = 98+i*24, dir = t>f ? 1 : -1;
      a += E([[CX[f]+dir*4,y],[CX[t]-dir*4,y]],{s:0,n:0,flow:false});
      a += D.txt((CX[f]+CX[t])/2,y-5,l,{c:[0,2,4,6].includes(i)?'tmb':'t2',s:0,n:0,hot:[0],size:10.5});
    });
    /* ---------- B · cadeia PreToolUse ---------- */
    let b = D.box({x:484,y:58,w:200,h:66,c:'ghost',rx:6,s:1,n:1,badge:true});
    ['PreToolUse','tool: Bash','cmd: rm -rf ~/projeto'].forEach((l,i)=>{ b += D.txt(496,77+i*17,l,{c:i===0?'tmb':'t2',a:'start',s:1,n:1,hot:[1]}); });
    b += D.txt(706,74,'h : e ↦ {allow, deny, modify}',{c:'tmb',a:'start',s:1,n:1,hot:[1]});
    b += D.txt(706,96,'allow segue · deny bloqueia com motivo',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11});
    b += D.txt(706,114,'modify reescreve a entrada',{c:'t2',a:'start',s:1,n:1,hot:[1],size:11});
    [['h₁ · audit.py','registra e libera','soft',484],['h₂ · block_dangerous','rm -rf → deny','gold',632],['h₃ · rewrite','não é executado','ghost',780]].forEach(([t,s,c,x],i)=>{
      b += D.box({x,y:150,w:140,h:46,t,sub:s,fs:12,c,s:1,n:1,badge:false});
      if (i<2) b += E([[x+140,173],[x+148,173]],{s:1,n:1,flow:false});
    });
    b += E([[554,196],[554,222]],{s:1,n:1});
    b += D.box({x:484,y:224,w:140,h:44,t:'audit.log',sub:'1 linha por evento',fs:12.5,c:'dark',s:1,n:1,badge:false});
    b += E([[702,196],[702,222]],{s:1,n:1});
    b += D.box({x:632,y:224,w:296,h:44,t:'deny: “comando destrutivo”',sub:'o modelo recebe o motivo e tenta rm -r ./build',fs:12.5,c:'gold',s:1,n:1,badge:false});
    /* ---------- C · prompt × hook ---------- */
    let c = '';
    NS.forEach((n,i)=>{
      const y = 346+i*46, v = pn(PP,n);
      c += D.txt(80,y+22,'N = '+n,{c:'t2',a:'end',s:2,n:2,hot:[2]});
      c += D.box({x:88,y,w:Math.max(3,v*150),h:16,c:'soft',rx:3,s:2,n:2,badge:i===0});
      c += D.txt(88+v*150+6,y+13,pct1(v),{c:'t2',a:'start',s:2,n:2,hot:[2]});
      c += D.box({x:88,y:y+20,w:150,h:16,c:'gold',rx:3,s:2,n:2,badge:false});
      c += D.txt(88+150+6,y+33,'100%',{c:'tmb',a:'start',s:2,n:2,hot:[2]});
    });
    c += D.txt(172,538,'instrução no prompt: P = '+f2(PP)+'ᴺ (se p = '+f2(PP)+')',{c:'t2',s:2,n:2,hot:[2]});
    c += D.txt(172,556,'barra de cima: prompt · de baixo: hook',{c:'tm',s:2,n:2,hot:[2],size:10.5});
    /* ---------- D · PostToolUse ---------- */
    let d = D.box({x:356,y:334,w:264,h:36,t:'Edit src/pricing.py',sub:'ferramenta concluída',fs:12.5,c:'ghost',s:3,n:3,badge:true});
    d += E([[488,370],[488,394]],{s:3,n:3});
    d += D.box({x:356,y:396,w:264,h:44,t:'PostToolUse · format_edited.py',sub:'matcher Edit|Write: ruff format + lint',fs:12,c:'gold',s:3,n:3,badge:false});
    d += E([[488,440],[488,464]],{s:3,n:3});
    d += D.box({x:356,y:466,w:264,h:36,t:'resultado limpo ao modelo',sub:'2 avisos de lint, CPF mascarado',fs:12.5,c:'dark',s:3,n:3,badge:false});
    d += D.txt(488,528,'formata, audita e sanitiza',{c:'t2',s:3,n:3,hot:[3]});
    d += D.txt(488,547,'antes de o modelo ver a saída',{c:'t2',s:3,n:3,hot:[3]});
    /* ---------- E · Stop + latência ---------- */
    let e = D.box({x:664,y:328,w:112,h:40,t:'Stop',sub:'agente quer parar',fs:13,c:'ghost',s:4,n:4,badge:true});
    e += E([[776,348],[800,348]],{s:4,n:4});
    e += D.box({x:802,y:328,w:126,h:40,t:'testes ok?',sub:'gate final',fs:13,c:'gold',s:4,n:4,badge:false});
    e += E([[830,368],[830,380],[724,380],[724,390]],{s:4,n:4});
    e += E([[900,368],[900,390]],{s:4,n:4});
    e += D.box({x:664,y:392,w:120,h:36,t:'ok → encerra',fs:12.5,c:'dark',rx:6,s:4,n:4,badge:false});
    e += D.box({x:796,y:392,w:132,h:36,t:'block: 2 falham',fs:12.5,c:'gold',rx:6,s:4,n:4,badge:false});
    e += D.txt(796,454,'latência por sessão ('+NT+' ferramentas)',{c:'t2',s:5,n:5,hot:[5]});
    const segs = [['',1],['Pre '+NT,NT],['Post '+NT,NT],['',1]];
    let sx = 664; const tw = 264;
    segs.forEach(([t,k],i)=>{ const w = tw*k/NEV; e += D.box({x:sx,y:464,w:w-1,h:22,t,fs:11,c:i===0||i===3?'gold':(i===1?'soft':'dark'),rx:3,s:5,n:5,badge:false}); sx += w; });
    e += D.txt(796,504,'+ 1 UserPromptSubmit e 1 Stop nas pontas',{c:'tm',s:5,n:5,hot:[5],size:10.5});
    e += D.txt(796,526,'Σ = '+NEV+' × '+TH+' ms = '+f2(LAT)+' s',{c:'tmb',s:5,n:5,hot:[5]});
    e += D.txt(796,546,'hooks rápidos e idempotentes',{c:'t2',s:5,n:5,hot:[5]});
    return `
    <!-- A -->
    ${D.plate({x:16,y:30,w:440,h:262,label:'CICLO DE VIDA COM HOOKS',s:0,n:0,hot:[0]})}
    ${a}
    <!-- B -->
    ${D.plate({x:468,y:30,w:476,h:262,label:'PreToolUse · CADEIA DE HOOKS',s:1,n:1,hot:[1]})}
    ${b}
    <!-- C -->
    ${D.plate({x:16,y:306,w:312,h:262,label:'GARANTIA · PROMPT × HOOK',s:2,n:2,hot:[2]})}
    ${c}
    <!-- D -->
    ${D.plate({x:340,y:306,w:296,h:262,label:'PostToolUse',s:3,n:3,hot:[3]})}
    ${d}
    <!-- E -->
    ${D.plate({x:648,y:306,w:296,h:262,label:'Stop · GATE E LATÊNCIA',s:4,n:4,hot:[4,5]})}
    ${e}
    `;
  },
  steps:[
    {t:'Ciclo de vida', d:'eventos com hooks', cap:'Hooks são pontos de extensão em eventos: <b>UserPromptSubmit</b>, PreToolUse, PostToolUse, Stop e PreCompact. Eles rodam código seu, e não do modelo, antes que o agente prossiga.',
      ex:'e\'=h_3\\circ h_2\\circ h_1(e)'},
    {t:'PreToolUse', d:'allow, deny ou modify', cap:'Antes de cada ferramenta, a cadeia de hooks vê o evento. O <b>h₂</b> reconhece rm -rf e nega com um motivo; o modelo recebe a razão e tenta um comando seguro.',
      ex:'\\texttt{rm -rf}\\Rightarrow\\textsf{deny}'},
    {t:'Garantia', d:'hook × instrução', cap:'Uma instrução no prompt é seguida com probabilidade p, e falha em alguma de N chamadas. Com p = 0,99 e 100 chamadas, só <b>36,6%</b> das sessões não violam; o hook bloqueia em 100%.',
      ex:'0{,}99^{100}=0{,}366'},
    {t:'PostToolUse', d:'depois da ferramenta', cap:'Depois de editar um arquivo, o hook roda o formatador e o lint, grava a <b>auditoria</b> e sanitiza o resultado antes de o modelo vê-lo. Padronização sem gastar tokens do modelo.',
      ex:'2\\text{ avisos}\\to\\text{resultado limpo}'},
    {t:'Gate no Stop', d:'testes passaram?', cap:'Quando o agente tenta parar, o hook <b>Stop</b> roda os testes. Se 2 falham, ele devolve block com o motivo e o agente continua, em vez de declarar vitória.',
      ex:'\\text{testes ok}=0\\Rightarrow\\text{block}'},
    {t:'Custo de latência', d:'$L=(2n+2)\\,t_h$', cap:'Cada hook roda a cada evento: 12 ferramentas geram 26 execuções. A 40 ms cada, são <b>1,04 s</b> a mais na sessão, por isso hooks devem ser rápidos e idempotentes.',
      ex:'26\\cdot40\\,\\text{ms}=1{,}04\\,\\text{s}'}
  ],
  fm:[
    {n:0, tex:'e\'=h_n\\circ\\cdots\\circ h_2\\circ h_1(e)', lbl:'hooks compostos como funções sobre o evento'},
    {n:1, tex:'h_i:\\ e\\mapsto\\{\\textsf{allow},\\ \\textsf{deny},\\ \\textsf{modify}(e)\\}', lbl:'cada hook decide sobre o evento; deny interrompe a cadeia'},
    {n:2, tex:'P(\\text{sem violação})=p^{N}\\quad\\text{vs.}\\quad 1', lbl:'instrução no prompt (p por chamada) contra hook determinístico'},
    {n:3, tex:'r\'=h_{\\text{post}}(r)=\\mathrm{sanitize}(\\mathrm{format}(r))', lbl:'o resultado da ferramenta passa pelo hook antes do modelo'},
    {n:4, tex:'\\mathrm{stop}\\iff\\mathbf{1}[\\text{testes ok}]', lbl:'gate final: sem testes verdes, o agente não encerra'},
    {n:5, tex:'L=(2n+2)\\,t_h', lbl:'latência: Pre e Post por ferramenta, mais prompt e Stop'}
  ],
  charts:[
    {name:'Garantia: prompt × hook', prov:'calc', note:'P(sem violação) = p<sup>N</sup> para três taxas de obediência p por chamada; o hook PreToolUse mantém 100%. O valor de p é ilustrativo, não medido.',
      fn: api => { const ns = []; for (let n=0; n<=200; n+=10) ns.push(n);
        return DL.C.lines({xmin:0, xmax:200, ymin:0, ymax:1, xl:'chamadas de ferramenta N', yl:'P(sem violação)', xt:[0,50,100,150,200], yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%', endLabels:true,
          series:[{name:'hook', pts:ns.map(n=>[n,1]), ldy:-6},{name:'p = 0,999', pts:ns.map(n=>[n,pn(.999,n)]), ldy:-2},{name:'p = 0,99', pts:ns.map(n=>[n,pn(.99,n)]), ldy:4},{name:'p = 0,95', pts:ns.map(n=>[n,pn(.95,n)]), ldy:0}]})(api); }},
    {name:'Latência adicionada', prov:'calc', note:'L = (2n + 2)·t, com um hook de entrada, um de Pre e um de Post por ferramenta e um de Stop, para três tempos por hook. Os tempos são premissas do exemplo.',
      fn: api => { const ns = [0,5,10,15,20,25,30];
        return DL.C.lines({xmin:0, xmax:30, ymin:0, ymax:6.4, xl:'chamadas de ferramenta n', yl:'latência adicionada (s)', xt:ns, yt:[0,2,4,6], yf:v=>String(v), tf:v=>api.nf(v,2)+' s', endLabels:true,
          series:[{name:'t = 100 ms', pts:ns.map(n=>[n,(2*n+2)*.1])},{name:'t = 40 ms', pts:ns.map(n=>[n,(2*n+2)*.04])},{name:'t = 10 ms', pts:ns.map(n=>[n,(2*n+2)*.01])}]})(api); }}
  ],
  cards:{
    oque:'Pontos de extensão <b>determinísticos</b> em eventos do ciclo de vida do agente. Podem permitir, negar, pedir confirmação, modificar a entrada ou injetar contexto.',
    intuicao:'É a catraca do prédio: o funcionário pode ter boa intenção, mas a catraca não depende dela. Bloqueia sempre, registra quem passou e avisa o motivo.',
    quando:'Políticas de segurança (bloquear comandos), formatação e lint automáticos, auditoria, enriquecimento do prompt e gates finais como “os testes passaram?”.',
    limite:'Hooks rodam com suas permissões: revise scripts de terceiros. Hook lento ou com bug trava a sessão; a mensagem de negação precisa ser clara para o modelo se ajustar.',
    custo:'Latência de (2n + 2)·t por sessão com n ferramentas; a 40 ms por hook, 12 ferramentas somam cerca de 1 s.'
  },
  refs:[
    {k:'paper', t:'Anthropic. Claude Code: Hooks reference.', u:'https://docs.anthropic.com/en/docs/claude-code/hooks'},
    {k:'soft', t:'OpenAI Agents SDK: Lifecycle hooks.', u:'https://openai.github.io/openai-agents-python/'},
    {k:'read', t:'Anthropic (2024). Building effective agents.', u:'https://www.anthropic.com/research/building-effective-agents'}
  ],
  books:[]
});
})();
