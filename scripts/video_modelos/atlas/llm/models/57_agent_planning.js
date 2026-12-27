/* Planejamento e decomposição em DAG — plan-and-execute, LLMCompiler (Kim et al., 2023) e caminho crítico.
   Conteúdo: architecture_ai.html, T('planning'). */
DL.model({
  id:'planning', name:'Plano em DAG', full:'Plan-and-execute, LLMCompiler e caminho crítico', year:2023,
  authors:'Sehoon Kim, Suhong Moon, Ryan Tabrizi et al.', venue:'ICML 2024',
  fam:'agent', tipo:'agente', apps:['nlp','ctrl'],
  summary:'Um planejador quebra o objetivo em subtarefas com dependências; o plano vira um grafo acíclico (DAG) que roda em paralelo. O tempo mínimo é o do caminho crítico: acelerar o resto não muda o total.',
  diaTitle:'planner, DAG de tarefas, despacho paralelo e caminho crítico',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const sb = D.sb;
    let s = '';
    const N = {t1:[208,183], t2:[356,183], t3:[356,93], t4:[356,273], t5:[504,183], t6:[652,93], t7:[652,183]};
    const node = (k, t, dur, crit) => D.box({x:N[k][0], y:N[k][1], w:112, h:46, t, sub:'t = '+dur+' min', fs:13, s:1, n:1, hot:crit?[1,3]:[1], badge:k==='t1', c:crit?'':'soft'});
    /* ---------- planner (coluna esquerda) ---------- */
    s += D.box({x:34,y:44,w:142,h:44,t:'Objetivo',sub:'relatório analítico',s:0,n:0,badge:false});
    s += D.edge([[105,88],[105,112]],{s:0,n:0});
    s += D.box({x:34,y:112,w:142,h:50,t:'Planner LLM',sub:'decompõe + deps',s:0,n:0,c:'dark'});
    s += D.txt(105,182,'plano (JSON)',{c:'tm',s:0,n:0,hot:[0],size:11});
    s += D.box({x:34,y:190,w:142,h:112,t:'',s:0,n:0,c:'ghost',badge:false});
    ['"t5": {',' "task":"análise",',' "deps":[2,3,4],',' "pronto":"teste"','}'].forEach((l,i)=>{ s += D.txt(46,211+i*20,l,{c:'tm',a:'start',s:0,n:0,hot:[0],size:11}); });
    s += D.edge([[176,137],[192,137],[192,206],[208,206]],{s:1,n:0,hot:[0,1]});
    /* ---------- DAG ---------- */
    s += D.plate({x:196,y:56,w:584,h:302,label:'TASK DAG · G = (V, E)',s:1,n:1,hot:[1]});
    [264,412,560,708].forEach((x,i)=>{ s += D.txt(x,82,'nível '+i,{c:'tm',s:1,n:1,hot:[1],size:11}); });
    s += node('t1','t1 objetivo','1',true);
    s += node('t2','t2 fontes A','4',true);
    s += node('t3','t3 fontes B','2,5',false);
    s += node('t4','t4 extrair','3',false);
    s += node('t5','t5 análise','4',true);
    s += node('t6','t6 gráficos','2',false);
    s += node('t7','t7 síntese','4',true);
    s += D.edge([[320,206],[356,206]],{s:1,n:1,hot:[1,3],thick:true});
    s += D.edge([[320,198],[338,198],[338,116],[356,116]],{s:1,n:1,flow:false});
    s += D.edge([[320,214],[338,214],[338,296],[356,296]],{s:1,n:1,flow:false});
    s += D.edge([[468,206],[504,206]],{s:1,n:1,hot:[1,3],thick:true});
    s += D.edge([[468,116],[486,116],[486,194],[504,194]],{s:1,n:1,flow:false});
    s += D.edge([[468,296],[486,296],[486,218],[504,218]],{s:1,n:1,flow:false});
    s += D.edge([[616,206],[652,206]],{s:1,n:1,hot:[1,3],thick:true});
    s += D.edge([[616,196],[634,196],[634,116],[652,116]],{s:1,n:1,flow:false});
    /* término mais cedo e folgas (passo 4) */
    s += D.txt(264,245,'EF = 1',{c:'tmb',s:3,n:3,hot:[3],size:12});
    s += D.txt(412,245,'EF = 5',{c:'tmb',s:3,n:3,hot:[3],size:12});
    s += D.txt(560,245,'EF = 9',{c:'tmb',s:3,n:3,hot:[3],size:12});
    s += D.txt(708,245,'EF = 13',{c:'tmb',s:3,n:3,hot:[3],size:12});
    s += D.txt(412,155,'EF = 3,5',{c:'tm',s:3,n:3,hot:[3],size:11});
    s += D.txt(412,170,'folga 1,5',{c:'t2',s:3,n:3,hot:[3],size:11});
    s += D.txt(412,335,'EF = 4',{c:'tm',s:3,n:3,hot:[3],size:11});
    s += D.txt(412,350,'folga 1',{c:'t2',s:3,n:3,hot:[3],size:11});
    s += D.txt(708,155,'EF = 11',{c:'tm',s:3,n:3,hot:[3],size:11});
    s += D.txt(708,170,'folga 2',{c:'t2',s:3,n:3,hot:[3],size:11});
    /* ---------- despacho paralelo ---------- */
    s += D.plate({x:790,y:56,w:152,h:302,label:'DESPACHO',s:2,n:2,hot:[2]});
    s += D.txt(866,88,'D = {t1} concluída',{c:'tm',s:2,n:2,hot:[2],size:11});
    s += D.edge([[780,124],[802,124]],{s:2,n:2});
    s += D.box({x:802,y:102,w:128,h:44,t:'Task Fetching',sub:'pred(v) ⊆ D ?',s:2,n:2});
    s += D.edge([[866,146],[866,162]],{s:2,n:2,flow:false});
    s += D.tokens({x:802,y:162,words:['t2','t3','t4'],w:36,h:24,gap:10,s:2,n:2});
    s += D.txt(866,203,'R = prontos',{c:'t2',s:2,n:2,hot:[2]});
    ['executor 1 · t2','executor 2 · t3','executor 3 · t4'].forEach((t,i)=>{ s += D.box({x:802,y:214+i*36,w:128,h:30,t,fs:12.5,s:2,n:2,badge:false,rx:6}); });
    s += D.txt(866,340,'asyncio.gather',{c:'tm',s:2,n:2,hot:[2]});
    /* ---------- tempo mínimo × sequencial ---------- */
    s += D.txt(432,421,'DAG · T*',{c:'tm',a:'end',s:4,n:4,hot:[4]});
    s += D.txt(432,463,'sequencial',{c:'tm',a:'end',s:4,n:4,hot:[4]});
    [['t1',0,1],['t2',1,5],['t5',5,9],['t7',9,13]].forEach(([t,a,b])=>{ s += D.box({x:440+a*20,y:404,w:(b-a)*20,h:24,t,fs:11.5,s:4,n:4,badge:false,rx:3,c:'dark'}); });
    [['t1',0,1],['t2',1,5],['t3',5,7.5],['t4',7.5,10.5],['t5',10.5,14.5],['t6',14.5,16.5],['t7',16.5,20.5]].forEach(([t,a,b])=>{ s += D.box({x:440+a*20,y:446,w:(b-a)*20,h:24,t,fs:11.5,s:4,n:4,badge:false,rx:3,c:'soft',hot:[]}); });
    s += D.curve('M700 396 L700 480',{s:4,n:4,c:'dash'});
    s += D.txt(708,421,'13 min',{c:'tmb',a:'start',s:4,n:4,hot:[4]});
    s += D.txt(858,463,'20,5 min',{c:'tmb',a:'start',s:4,n:4,hot:[4]});
    [0,5,10,15,20].forEach(v=>{ s += D.txt(440+v*20,492,String(v),{c:'tm',s:4,n:4,hot:[4],size:11}); });
    s += D.txt(645,524,'ganho do paralelismo: 20,5 / 13 ≈ 1,6×',{c:'t2',s:4,n:4,hot:[4]});
    /* ---------- replanejamento ---------- */
    s += D.box({x:200,y:396,w:150,h:46,t:'observação '+sb('o','t'),sub:'t2: fonte A fora (503)',s:5,n:5,c:'ghost'});
    s += D.edge([[200,419],[176,419]],{s:5,n:5});
    s += D.box({x:34,y:396,w:142,h:46,t:'Replanner',sub:'refaz o DAG',s:5,n:5,badge:false});
    s += D.edge([[34,419],[22,419],[22,137],[34,137]],{s:5,n:5,dash:true});
    s += D.txt(105,470,'mantém o que já foi concluído',{c:'t2',s:5,n:5,hot:[5]});
    return s;
  },
  onStep:(k,svg)=>{ svg.querySelectorAll('.ed').forEach(g=>{ const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c=>{ const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); }); },
  steps:[
    {t:'Decompor', d:'planner → subtarefas', cap:'Um planejador (planner) transforma o objetivo em subtarefas com dependências explícitas e um critério de pronto verificável para cada uma. O plano é um contrato em JSON, não um texto livre.',
      sym:[['\\text{deps}_v','tarefas que v precisa esperar'],['\\text{pronto}_v','critério verificável de conclusão']]},
    {t:'DAG', d:'$G=(V,E)$ acíclico', cap:'As dependências formam um grafo acíclico dirigido (DAG): sete tarefas em quatro níveis. Tarefas do mesmo nível não dependem umas das outras e podem rodar em paralelo.',
      ex:'\\{t_1\\}\\to\\{t_2,t_3,t_4\\}\\to\\{t_5\\}\\to\\{t_6,t_7\\}'},
    {t:'Despacho paralelo', d:'como no LLMCompiler', cap:'Uma unidade de busca de tarefas (task fetching) despacha toda tarefa cujas dependências já terminaram. Com t1 concluída, t2, t3 e t4 rodam ao mesmo tempo em três executores.',
      ex:'D=\\{t_1\\}\\ \\Rightarrow\\ R=\\{t_2,t_3,t_4\\}'},
    {t:'Caminho crítico', d:'término mais cedo', cap:'O término mais cedo de cada tarefa é sua duração somada ao maior término entre os predecessores. A cadeia t1 → t2 → t5 → t7 não tem folga: é o <b>caminho crítico</b>; t3, t4 e t6 têm folga.',
      ex:'\\mathrm{EF}(t_5)=4+\\max(5;\\,3{,}5;\\,4)=9'},
    {t:'Tempo mínimo', d:'$T^*=13$ min', cap:'Com paralelismo ilimitado, o tempo total é o do caminho crítico: <b>13 minutos</b>, contra 20,5 em sequência, como num ReAct passo a passo. Acelerar uma tarefa fora do caminho crítico não muda o total.',
      ex:'T^*=1+4+4+4=13\\ \\text{min}\\ \\ \\text{vs}\\ \\ 20{,}5'},
    {t:'Replanejar', d:'plano diante de $o_t$', cap:'Planos rígidos falham quando o mundo não colabora: se a fonte A sai do ar, a observação volta ao planejador, que refaz o DAG a partir do que já foi concluído. Planos curtos e verificáveis envelhecem menos.',
      ex:'o_t:\\ t_2\\ \\text{falhou}\\ \\Rightarrow\\ \\text{novo DAG}'}
  ],
  fm:[
    {n:0, tex:'\\text{Planner}(\\text{objetivo})\\to\\{(v,\\ \\text{deps}_v,\\ \\text{pronto}_v)\\}', lbl:'cada subtarefa com dependências e critério de pronto'},
    {n:1, tex:'G=(V,E),\\qquad (u\\to v)\\in E\\iff u\\in\\text{deps}_v', lbl:'o plano é um grafo acíclico dirigido'},
    {n:2, tex:'R_t=\\{\\,v\\notin D_t:\\ \\mathrm{pred}(v)\\subseteq D_t\\,\\}', lbl:'prontos para despacho paralelo (D = concluídas)'},
    {n:3, tex:'\\mathrm{EF}(v)=t_v+\\max_{u\\in\\mathrm{pred}(v)}\\mathrm{EF}(u)', lbl:'término mais cedo (earliest finish)'},
    {n:4, tex:'T^*=\\max_v\\,\\mathrm{EF}(v)\\ \\le\\ \\textstyle\\sum_v t_v', lbl:'tempo mínimo com paralelismo ilimitado × sequencial'},
    {n:5, tex:'\\text{plano}_{k+1}=\\text{Planner}(\\text{objetivo},\\ \\text{plano}_k,\\ o_t)', lbl:'replanejamento a partir da observação'}
  ],
  charts:[
    {name:'Plano como DAG', prov:'sim', note:'Plano ilustrativo de sete tarefas executado em paralelo: o caminho crítico t1 → t2 → t5 → t7 fixa T* = 13 min; as caixas tracejadas mostram a folga de t3, t4 e t6. Passe o mouse para ver início, fim e folga.',
      fn: api => {
        const {ctx, TOK, SER} = api;
        const R = [['t1 entender objetivo',0,1,true,1],['t2 buscar fontes A',1,5,true,5],['t3 buscar fontes B',1,3.5,false,5],['t4 extrair dados',1,4,false,5],['t5 análise',5,9,true,9],['t6 gráficos',9,11,false,13],['t7 síntese final',9,13,true,13]];
        api.font(11,600); const lw = Math.max(...R.map(r=>ctx.measureText(r[0]).width))+30;
        const F = api.frame({l:lw, r:18, t:12, b:34, xmin:0, xmax:16, ymin:0, ymax:1, yticks:false, grid:false, xgrid:true, xl:'minutos', xt:[0,2,4,6,8,10,12,14,16]});
        api.legend([{name:'caminho crítico', col:SER[4]},{name:'com folga', col:SER[2]},{name:'folga', col:'#9aa7b5'}]);
        api.table(['Tarefa','início (min)','fim (min)','duração','folga'], R.map(r=>[r[0], api.nf(r[1],1), api.nf(r[2],1), api.nf(r[2]-r[1],1), api.nf(r[4]-r[2],1)]));
        const band = (F.y1-F.y0)/R.length, bh = Math.min(22, band*.62), t0 = api.now(); let hov = null;
        function draw(){
          const p = api.STILL ? 1 : api.clamp((api.now()-t0)/2800), T = 16*api.easeIO(p);
          api.clear(); F.draw();
          R.forEach((r,i)=>{
            const y = F.y0+band*i+band/2, top = y-bh/2;
            api.text(r[0], F.x0-8, y+4, {align:'right', size:11, col:r[3]?TOK.t1:TOK.t2, weight:r[3]?700:500});
            const e = Math.min(r[2], T);
            if (e > r[1]){ ctx.globalAlpha = hov!=null&&hov!==i?.45:1; api.rbar(F.X(r[1]), top, F.X(e)-F.X(r[1]), bh, r[3]?SER[4]:SER[2], true); ctx.globalAlpha = 1; }
            if (T >= r[2] && r[4] > r[2]){ ctx.save(); ctx.setLineDash([3,3]); ctx.strokeStyle = '#9aa7b5'; ctx.strokeRect(F.X(r[2])+.5, top+.5, F.X(r[4])-F.X(r[2])-1, bh-1); ctx.restore(); api.text('folga '+api.nf(r[4]-r[2],1), F.X(r[4])+5, y+4, {size:10.5, col:TOK.t2}); }
          });
          if (p >= 1){ const x = F.X(13); ctx.save(); ctx.strokeStyle = TOK.t2; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(x,F.y0); ctx.lineTo(x,F.y1); ctx.stroke(); ctx.restore(); api.text('T* = 13 min', x-5, F.y0+10, {align:'right', size:11, col:TOK.t1, weight:700}); }
          else { const x = F.X(T); ctx.save(); ctx.strokeStyle = TOK.t3; ctx.beginPath(); ctx.moveTo(x,F.y0); ctx.lineTo(x,F.y1); ctx.stroke(); ctx.restore(); }
          return p < 1 || hov!=null;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hov = null; draw(); api.untip(); return; } const i = Math.floor((y-F.y0)/band);
          if (i>=0 && i<R.length){ hov = i; draw(); const r = R[i]; api.tip(`<b>${r[0]}</b><br>${api.nf(r[1],1)} → ${api.nf(r[2],1)} min<br>${r[3]?'caminho crítico (folga 0)':'folga: '+api.nf(r[4]-r[2],1)+' min'}`, x, y); } else { hov = null; draw(); api.untip(); } });
        return {};
      }}
  ],
  cards:{
    oque:'Arquitetura plan-and-execute: um planejador gera subtarefas com dependências (um DAG), uma unidade de despacho executa em paralelo tudo o que está pronto e o plano pode ser refeito diante de novas observações.',
    intuicao:'Como numa obra: quem depende de quem decide o prazo. Só a cadeia sem folga (o caminho crítico) manda no tempo total; o resto pode correr em paralelo sem atrasar nada.',
    quando:'Tarefas com várias chamadas de ferramenta independentes (buscas, extrações, consultas), relatórios e pesquisas multi-fonte, fluxos em que a latência importa.',
    limite:'Planos longos e detalhados demais ficam obsoletos no segundo passo; dependências erradas causam esperas ou corridas; sem critério de pronto não há como saber se um passo terminou.',
    custo:'Uma chamada de planejamento mais as execuções; o LLMCompiler relata até 3,7× menos latência que o ReAct sequencial. Cada replanejamento custa outra chamada ao planejador.'
  },
  refs:[
    {k:'paper', t:'Kim, S.; Moon, S.; Tabrizi, R.; Lee, N.; Mahoney, M. W.; Keutzer, K.; Gholami, A. (2023). An LLM compiler for parallel function calling. ICML 2024. arXiv:2312.04511.', u:'https://arxiv.org/abs/2312.04511'},
    {k:'paper', t:'Wang, L.; Xu, W.; Lan, Y.; Hu, Z.; Lan, Y.; Lee, R. K.-W.; Lim, E.-P. (2023). Plan-and-solve prompting: improving zero-shot chain-of-thought reasoning by large language models. ACL 2023. arXiv:2305.04091.', u:'https://arxiv.org/abs/2305.04091'},
    {k:'paper', t:'Shen, Y.; Song, K.; Tan, X.; Li, D.; Lu, W.; Zhuang, Y. (2023). HuggingGPT: solving AI tasks with ChatGPT and its friends in Hugging Face. NeurIPS 2023. arXiv:2303.17580.', u:'https://arxiv.org/abs/2303.17580'}
  ],
  books:[]
});
