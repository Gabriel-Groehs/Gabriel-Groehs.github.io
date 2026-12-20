/* Verificação, crítica e resolução de conflitos — self-consistency (Wang et al., 2022),
   debate multiagente (Du et al., 2023), júri de Condorcet (1785). Conteúdo: architecture_ai.html, T('verification'). */
DL.model({
  id:'verification', name:'Verificação e votação', full:'Self-consistency, crítico verificador e resolução de conflitos', year:2022,
  authors:'Xuezhi Wang, Jason Wei, Dale Schuurmans et al.', venue:'ICLR 2023',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Conferir é mais fácil do que gerar: amostras independentes votam, um crítico com testes procura falhas e um resolvedor trata divergências. Com p > 50% e erros independentes, a maioria acerta mais.',
  diaTitle:'amostras, votação, Condorcet, crítico e resolvedor de conflitos',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    const ys = [52,86,120,154,188,222,256];
    const P = [.000643,.008364,.046597,.144238,.267871,.298485,.184776,.049022];
    let s = '';
    /* ---------- A · pergunta, gerador e 7 cadeias ---------- */
    s += D.txt(220,30,'n = 7 amostras · CoT',{c:'tm',s:0,n:0,hot:[0]});
    s += D.txt(317,30,sb('y','i'),{c:'tmb',s:0,n:0,hot:[0,1]});
    s += D.box({x:18,y:44,w:118,h:44,t:'pergunta q',sub:'final comparável',s:0,n:0});
    s += D.edge([[77,88],[77,128]],{s:0,n:0});
    s += D.box({x:18,y:128,w:118,h:52,t:'LLM gerador',sub:'T = 0,8 · n = 7',s:0,n:0,c:'dark',badge:false});
    ys.forEach((y,i)=>{ s += D.edge([[136,154],[170,y]],{curve:true,s:0,n:0,flow:i%3===0?1:false}); });
    ys.forEach((y,i)=>{ s += D.box({x:170,y:y-12,w:100,h:24,t:'cadeia '+(i+1),fs:12,s:0,n:0,badge:false,rx:5}); s += D.edge([[270,y],[294,y]],{s:0,n:0,flow:false}); });
    s += D.tokens({x:296,y:40,words:['42','42','38','42','40','42','42'],w:42,h:24,gap:10,dir:'v',mask:[2,4],s:0,n:0,hot:[0,1]});
    /* ---------- C · votação majoritária ---------- */
    s += D.plate({x:384,y:40,w:208,h:228,label:'VOTAÇÃO MAJORITÁRIA',s:1,n:1,hot:[1]});
    s += D.brace({y1:40,y2:268,x:344,label:'',s:1,n:1,hot:[1]});
    s += D.edge([[362,154],[396,154]],{s:1,n:1});
    s += D.op({x:412,y:154,r:15,t:'Σ',s:1,n:1});
    s += D.edge([[427,154],[440,154]],{s:1,n:1,flow:false});
    s += D.bars({x:444,y:66,w:132,h:110,vals:[5,1,1],max:7,gap:12,labels:['42','38','40'],lsize:12.5,s:1,n:1});
    s += D.txt(462,92,'5',{c:'tmb',s:1,n:1,hot:[1],size:13});
    s += D.txt(510,155,'1',{c:'tmb',s:1,n:1,hot:[1],size:13});
    s += D.txt(558,155,'1',{c:'tmb',s:1,n:1,hot:[1],size:13});
    s += D.edge([[412,169],[412,212]],{s:1,n:1});
    s += D.box({x:400,y:212,w:176,h:44,t:'ŷ = 42',sub:'votos/n = 5/7 = 0,71',s:1,n:1,c:'dark'});
    /* ---------- D · crítico verificador ---------- */
    s += D.plate({x:620,y:40,w:322,h:228,label:'CRÍTICO · VERIFICADOR',s:4,n:4,hot:[4]});
    s += D.edge([[576,234],[606,234],[606,95],[636,95]],{s:4,n:4});
    s += D.box({x:636,y:70,w:140,h:50,t:'Crítico',sub:'prompt adversarial',s:4,n:4});
    s += D.box({x:636,y:156,w:96,h:40,t:'evidências',sub:'fontes',s:4,n:4,badge:false,c:'soft'});
    s += D.edge([[684,156],[684,121]],{s:4,n:4});
    s += D.box({x:800,y:60,w:128,h:30,t:'buscar fontes',fs:12.5,s:4,n:4,badge:false,rx:6});
    s += D.box({x:800,y:100,w:128,h:30,t:'rodar testes',fs:12.5,s:4,n:4,badge:false,rx:6});
    s += D.edge([[776,75],[800,75]],{s:4,n:4,flow:false});
    s += D.edge([[776,115],[800,115]],{s:4,n:4,flow:false});
    s += D.tokens({x:800,y:140,words:['✓','✓','✓','✗','✓'],w:22,h:22,gap:4.5,mask:[3],s:4,n:4});
    s += D.txt(793,156,'4/5',{c:'tm',a:'end',s:4,n:4,hot:[4]});
    s += D.edge([[752,121],[752,215],[800,215]],{s:4,n:4});
    s += D.box({x:800,y:178,w:128,h:74,t:'',s:4,n:4,c:'ghost',badge:false});
    s += D.txt(864,198,'issues',{c:'t1',s:4,n:4,hot:[4],size:13});
    s += D.txt(812,221,'• teste 4 falhou',{c:'t2',a:'start',s:4,n:4,hot:[4]});
    s += D.txt(812,241,'• fonte não citada',{c:'t2',a:'start',s:4,n:4,hot:[4]});
    /* ---------- E · Condorcet ---------- */
    s += D.plate({x:18,y:300,w:290,h:246,label:'CONDORCET · BINOMIAL',s:2,n:2,hot:[2]});
    s += D.bars({x:40,y:356,w:121,h:110,vals:P.slice(0,4),max:.3,gap:6,labels:['0','1','2','3'],lsize:11.5,op:.3,s:2,n:2});
    s += D.bars({x:167,y:356,w:121,h:110,vals:P.slice(4),max:.3,gap:6,labels:['4','5','6','7'],lsize:11.5,op:.92,s:2,n:2});
    s += D.curve('M36 466.5 L292 466.5',{s:2,n:2,c:'thin'});
    s += D.brace({x1:167,x2:288,y:350,up:true,label:'Σ = 0,80',c:'tmb',s:2,n:2,hot:[2]});
    s += D.txt(100,398,'Σ = 0,20',{c:'tm',s:2,n:2,hot:[2]});
    s += D.txt(163,498,'k acertos em n = 7 (p = 0,65)',{c:'t2',s:2,n:2,hot:[2]});
    s += D.txt(163,524,sb('P','maj')+'(7) = 0,80 > p = 0,65',{c:'tmb',s:2,n:2,hot:[2]});
    /* ---------- F · erros correlacionados ---------- */
    s += D.plate({x:326,y:300,w:276,h:246,label:'ERROS CORRELACIONADOS',s:3,n:3,hot:[3]});
    s += D.txt(464,330,'corr(eᵢ, eⱼ) entre as 7 amostras',{c:'t2',s:3,n:3,hot:[3]});
    s += D.grid({x:344,y:342,rows:7,cols:7,cell:13,gap:1.5,vals:(i,j)=>i===j?1:.3,label:'mesmo modelo',dims:'ρ = 0,3',s:3,n:3});
    s += D.grid({x:484,y:342,rows:7,cols:7,cell:13,gap:1.5,vals:(i,j)=>i===j?1:.1,label:'modelos diversos',dims:'ρ = 0,1',s:3,n:3,badge:false});
    s += D.box({x:338,y:482,w:118,h:42,t:sb('n','ef')+' = 2,5',sub:'7 / (1 + 6·0,3)',s:3,n:3,badge:false,c:'dark'});
    s += D.box({x:478,y:482,w:118,h:42,t:sb('n','ef')+' = 4,4',sub:'7 / (1 + 6·0,1)',s:3,n:3,badge:false});
    /* ---------- G · debate e resolvedor ---------- */
    s += D.plate({x:620,y:300,w:322,h:246,label:'DEBATE + CONFLITOS',s:5,n:5,hot:[5]});
    s += D.op({x:660,y:350,r:18,t:'A',s:5,n:5});
    s += D.op({x:744,y:350,r:18,t:'B',s:5,n:5});
    s += D.op({x:702,y:420,r:18,t:'C',s:5,n:5});
    s += D.edge([[679,350],[725,350]],{s:5,n:5});
    s += D.edge([[740,368],[716,406]],{s:5,n:5,curve:true,vert:true,flow:false});
    s += D.edge([[688,406],[664,368]],{s:5,n:5,curve:true,vert:true,flow:false});
    s += D.txt(660,388,'42',{c:'tm',s:5,n:5,hot:[5]});
    s += D.txt(744,388,'40 → 42',{c:'tm',s:5,n:5,hot:[5]});
    s += D.txt(702,457,'42',{c:'tm',s:5,n:5,hot:[5]});
    s += D.txt(702,480,'R = 2 rodadas',{c:'t2',s:5,n:5,hot:[5]});
    s += D.edge([[864,252],[864,316]],{s:5,n:5,label:'issues',lx:872,ly:290,la:'start'});
    s += D.edge([[762,343],[792,343]],{s:5,n:5});
    s += D.box({x:792,y:316,w:138,h:46,t:'Resolvedor',sub:'regra → voto → re-run',s:5,n:5});
    ['1 · regra','2 · votação','3 · nova evidência','4 · re-run seletivo'].forEach((t,i)=>{ s += D.box({x:792,y:372+i*28,w:138,h:24,t,fs:12,s:5,n:5,badge:false,c:'soft',rx:5}); });
    s += D.edge([[861,484],[861,496]],{s:5,n:5,flow:false});
    s += D.box({x:640,y:496,w:290,h:40,t:'resultado auditado · ŷ = 42',sub:'origem rastreável às subtarefas',s:5,n:5,badge:false,c:'gold'});
    return s;
  },
  /* partículas das setas nascem em (0,0) até serem animadas; posicioná-las no início do traço
     evita que o enquadramento da câmera inclua a origem do SVG */
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c=>{ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); }); },
  steps:[
    {t:'Amostras', d:'$n=7,\\ T=0{,}8$', cap:'O mesmo LLM responde à pergunta <b>n = 7</b> vezes com temperatura 0,8, gerando cadeias de raciocínio (chain of thought) diferentes. De cada cadeia extrai-se só a resposta final <b>yᵢ</b>, que precisa ser comparável.',
      ex:'y=\\{42,42,38,42,40,42,42\\}'},
    {t:'Votação', d:'self-consistency', cap:'Um contador soma os votos de cada resposta e a maioria vence: <b>42</b> recebe 5 de 7 votos. A fração de votos vira uma confiança empírica, útil para decidir quando escalar para um humano.',
      ex:'\\hat y=42,\\quad c=5/7\\approx0{,}71'},
    {t:'Condorcet', d:'$P_{\\text{maj}}(n)$', cap:'Se cada votante acerta com p > 0,5 e os erros são independentes, a maioria acerta com probabilidade crescente em n. Com p = 0,65 e n = 7, somam-se os casos com 4 ou mais acertos: <b>0,80</b>.',
      ex:'p=0{,}65,\\ n=7\\ \\Rightarrow\\ P_{\\text{maj}}\\approx0{,}80'},
    {t:'Correlação', d:'$n_{\\text{ef}}<n$', cap:'Amostras do mesmo modelo erram juntas: com correlação ρ = 0,3 entre os erros, 7 votos valem como <b>2,5</b> independentes e o ganho satura. Modelos e prompts diversos baixam ρ e recuperam parte do efeito.',
      ex:'\\rho=0{,}3:\\ n_{\\text{ef}}=7/2{,}8=2{,}5'},
    {t:'Crítico', d:'verificador com ferramentas', cap:'Um agente crítico recebe o rascunho e as evidências com instruções adversariais e procura falhas, de preferência executando testes e buscando fontes. Verificador executável vale mais que opinião: aqui o teste 4 falha.',
      ex:'4/5\\ \\text{testes ok}\\ \\Rightarrow\\ \\text{issue: teste 4}'},
    {t:'Debate e conflitos', d:'resolver divergências', cap:'No debate multiagente, cada agente revisa a própria resposta lendo as dos outros por algumas rodadas. O que ainda diverge vai ao resolvedor, que aplica regra, votação, nova evidência ou reexecução seletiva.',
      ex:'R=2:\\ B\\ \\text{muda de}\\ 40\\ \\text{para}\\ 42'}
  ],
  fm:[
    {n:0, tex:'y_i=\\operatorname{extrair}\\big(\\mathrm{LLM}_{T}(q)\\big),\\quad i=1,\\dots,n', lbl:'n cadeias amostradas com temperatura T'},
    {n:1, tex:'\\hat y=\\arg\\max_a\\sum_{i=1}^{n}\\mathbf{1}[y_i=a],\\quad c=\\frac{\\text{votos}(\\hat y)}{n}', lbl:'voto majoritário e confiança empírica'},
    {n:2, tex:'P_{\\text{maj}}(n)=\\sum_{k=\\lceil n/2\\rceil}^{n}\\binom{n}{k}p^{k}(1-p)^{n-k}', lbl:'Condorcet: probabilidade de a maioria acertar (n ímpar)'},
    {n:3, tex:'n_{\\text{ef}}=\\frac{n}{1+(n-1)\\,\\rho}', lbl:'tamanho efetivo com erros correlacionados (ρ)'},
    {n:4, tex:'\\hat y_V=\\arg\\max_{a:\\,V(a)=1}\\ \\text{votos}(a)', lbl:'votar só entre candidatos aprovados pelo verificador V'},
    {n:5, tex:'y_i^{(r+1)}=\\mathrm{LLM}_i\\big(q,\\ \\{y_j^{(r)}\\}_{j\\neq i}\\big)', lbl:'debate: cada agente revisa lendo os outros (rodada r)'}
  ],
  charts:[
    {name:'Maioria × nº de votantes', prov:'calc', note:'Fórmula de Condorcet calculada para n ímpar de 1 a 25: com p = 0,65 a maioria sobe de 65% para 94%; com p = 0,45 ela piora. A curva tracejada supõe erros correlacionados (beta-binomial, ρ = 0,3) e satura perto de 71%.',
      fn: api => {
        const C = (n,k)=>{ let r = 1; for (let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };
        const pm = (n,p)=>{ let s = 0; for (let k=Math.ceil(n/2);k<=n;k++) s += C(n,k)*Math.pow(p,k)*Math.pow(1-p,n-k); return s; };
        const LZ = [0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
        const lg = x => { if (x<.5) return Math.log(Math.PI/Math.sin(Math.PI*x)) - lg(1-x); x -= 1; let a = LZ[0]; const t = x+7.5; for (let i=1;i<9;i++) a += LZ[i]/(x+i); return .5*Math.log(2*Math.PI) + (x+.5)*Math.log(t) - t + Math.log(a); };
        const lB = (a,b)=>lg(a)+lg(b)-lg(a+b);
        const pc = (n,p,rho)=>{ const a = p*(1-rho)/rho, b = (1-p)*(1-rho)/rho; let s = 0; for (let k=Math.ceil(n/2);k<=n;k++) s += C(n,k)*Math.exp(lB(k+a,n-k+b)-lB(a,b)); return s; };
        const ns = []; for (let n=1;n<=25;n+=2) ns.push(n);
        return DL.C.lines({xmin:1, xmax:25, ymin:0, ymax:1, xl:'n (votantes / amostras)', yl:'P(maioria correta)', xt:[1,5,9,13,17,21,25], yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%',
          series:[{name:'p = 0,65 independentes', pts:ns.map(n=>[n,pm(n,.65)]), col:DL.SER[0]},
                  {name:'p = 0,65 com ρ = 0,3', pts:ns.map(n=>[n,pc(n,.65,.3)]), col:DL.SER[1], dash:[5,4]},
                  {name:'p = 0,45 independentes', pts:ns.map(n=>[n,pm(n,.45)]), col:DL.SER[4]}],
          marks:[{x:7, label:'n = 7'}], points:[{x:7, y:pm(7,.65), label:'80,0%', col:DL.SER[0], dy:-8}], dur:2400})(api);
      }},
    {name:'Binomial n = 7', prov:'calc', note:'Distribuição do número de votantes corretos entre 7, com p = 0,65 e erros independentes. As barras de 4 a 7 (maioria correta) somam 0,80; as de 0 a 3 somam 0,20.',
      fn: api => {
        const C = (n,k)=>{ let r = 1; for (let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };
        const v = Array.from({length:8},(_,k)=>C(7,k)*Math.pow(.65,k)*Math.pow(.35,7-k)*100);
        return DL.C.bars({cats:['0','1','2','3','4','5','6','7'], horiz:false, series:[{name:'P(k corretos)', vals:v, colf:i=>i>=4?DL.SER[0]:'#9aa7b5'}], unit:'%', dec:1, max:35, yl:'probabilidade (%)', catHead:'k corretos'})(api);
      }}
  ],
  cards:{
    oque:'Camada de qualidade de um sistema de agentes: amostras independentes votam (self-consistency), um crítico adversarial com ferramentas procura falhas e um resolvedor trata as divergências.',
    intuicao:'Vários palpites independentes erram em lugares diferentes, e a maioria acerta mais do que cada um. Mas palpites do mesmo modelo erram juntos: diversidade e testes valem mais.',
    quando:'Respostas finais comparáveis (número, classe, código com testes), decisões de alto custo e sínteses multiagente que precisam citar fontes.',
    limite:'Erros correlacionados fazem o ganho saturar; crítico do mesmo modelo tende a concordar com o gerador; com p < 50% a votação piora em vez de ajudar.',
    custo:'n chamadas de geração (o artigo original amostra até 40 cadeias) mais as do crítico e do debate: paraleliza bem, mas multiplica tokens e custo por consulta.'
  },
  refs:[
    {k:'paper', t:'Wang, X.; Wei, J.; Schuurmans, D.; Le, Q.; Chi, E.; Narang, S.; Chowdhery, A.; Zhou, D. (2022). Self-consistency improves chain of thought reasoning in language models. ICLR 2023. arXiv:2203.11171.', u:'https://arxiv.org/abs/2203.11171'},
    {k:'paper', t:'Du, Y.; Li, S.; Torralba, A.; Tenenbaum, J. B.; Mordatch, I. (2023). Improving factuality and reasoning in language models through multiagent debate. arXiv:2305.14325.', u:'https://arxiv.org/abs/2305.14325'},
    {k:'paper', t:'Condorcet, M. de (1785). Essai sur l’application de l’analyse à la probabilité des décisions rendues à la pluralité des voix. Paris: Imprimerie Royale.'}
  ],
  books:[]
});
