/* CI/CD para sistemas de LLM — architecture_ai.html, T('cicd').
   Fluxo da página: branch → PR → CI (Ruff, gitleaks, pytest, evals de prompt como gate) → merge → CD (imagem Docker, ECR,
   staging, smoke, produção) e métricas DORA. Durações do Gantt da página: lint 1,5 min; gitleaks 1; pytest 5; evals 9; build 9→16;
   staging 16→21; smoke 21→23; produção 23→28. Golden set (40 casos, corte 0,85 como no `--min-score 0.85`), PRs #41 e #42 e o
   histórico de 30 dias de deploys são ilustrativos. */
(function(){
const pinPts = (k, svg) => svg.querySelectorAll('.ed').forEach(g => { const p = g.querySelector('path.ln'); if (!p) return; g.querySelectorAll('.pt:not([cx])').forEach(c => { const q = p.getPointAtLength(0); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); }); });
const nf = (v,d=1) => v.toFixed(d).replace('.',',');
const dm = v => String(v).replace('.',',');
/* fonte única dos números */
const JOBS = [['lint + format','ruff',0,1.5,1],['gitleaks','segredos',0,1,1],['unit tests','pytest',0,5,1],['prompt evals','golden set',0,9,1],
              ['build image','docker',9,16,3],['deploy staging','',16,21,4],['smoke','',21,23,4],['deploy prod','',23,28,4]];
const T_CI = Math.max(...JOBS.slice(0,4).map(j=>j[3])), T_SER = JOBS.slice(0,4).reduce((a,j)=>a+(j[3]-j[2]),0), T_LEAD = JOBS[7][3];
const N = 40, TAU = .85, KMIN = Math.ceil(TAU*N-1e-9);                       /* golden set: 40 casos, 34 acertos mínimos */
const CATS = ['factual','contrato JSON','recusa','citação','multi-turno'];
const PR41 = [7,6,7,6,7], PR42 = [7,7,8,6,7], SUM = a => a.reduce((x,y)=>x+y,0);
const S41 = SUM(PR41)/N, S42 = SUM(PR42)/N;
const pass = p => { let s = 0; for (let k=KMIN; k<=N; k++){ let c = 1; for (let i=1;i<=k;i++) c *= (N-k+i)/i; s += c*Math.pow(p,k)*Math.pow(1-p,N-k); } return s; };
const DEPLOYS = 24, INC = 3, MTTRS = [42,18,30], CFR = INC/DEPLOYS, MTTR = SUM(MTTRS)/MTTRS.length;

DL.model({
  id:'cicd', name:'CI/CD para LLMs', full:'Branch → PR → CI com evals de prompt como gate → CD → produção', year:2019,
  authors:'Sato, Wider & Windheuser (CD4ML) · Iusztin & Labonne', venue:'martinfowler.com (2019) · LLM Engineer’s Handbook (2024)',
  fam:'ops', tipo:'gen', apps:['nlp'],
  summary:'O sistema de LLM entrega como software: cada PR roda checks em paralelo, evals de prompt barram regressões e a mesma imagem imutável sobe por staging até a produção, em 28 minutos.',
  diaTitle:'git, CI em paralelo, gate de prompt, imagem e registry, ambientes e métricas DORA',
  vb:'0 0 960 580',
  legend:['box','op','edge'],
  diagram: D => {
    /* B · linhas do pipeline */
    const X0 = 462, PX = 458/30, xo = m => X0+m*PX;
    let rows = '';
    JOBS.forEach(([nm,tool,a,b,s],i) => { const y = 62+i*24, w = (b-a)*PX, hot = i===3?[1,2]:[s];
      rows += D.txt(346, y+12.5, nm, {c:'t2', a:'start', s, n:s, hot});
      rows += `<rect class="grx" x="${xo(a).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="16" rx="3" fill="var(--bc)" fill-opacity="${[.55,.55,.55,.9,.7,.5,.5,.9][i]}" ${D.dat({s,n:s,hot})}/>`;
      rows += D.txt(xo(b)+6, y+12.5, dm(b-a)+' min'+(tool?' · '+tool:''), {c:'t2', a:'start', size:11, s, n:s, hot}); });
    let ax = ''; for (let m=0; m<=30; m+=5) ax += D.txt(xo(m).toFixed(1), 268, String(m), {c:'tm', size:10, s:1, n:1, hot:[1]});
    /* C · barras do golden set */
    let cat = '';
    CATS.forEach((c,i) => { const y = 360+i*22;
      cat += D.txt(32, y+12, c, {c:'t2', a:'start', size:11, s:2, n:2, hot:[2]});
      cat += `<rect class="grx" x="128" y="${y+1}" width="${(PR41[i]/8*136).toFixed(1)}" height="7" rx="2" fill="var(--bc)" fill-opacity=".35" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      cat += `<rect class="grx" x="128" y="${y+10}" width="${(PR42[i]/8*136).toFixed(1)}" height="7" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      cat += D.txt(300, y+14, PR41[i]+' → '+PR42[i], {c:'tm', a:'end', size:10, s:2, n:2, hot:[2]}); });
    const gx = 32+TAU*220;
    /* E · DORA */
    const tile = (y,nm,sub) => D.box({x:708,y,w:222,h:46,t:'',c:'soft',s:5,n:5,badge:false}) + D.txt(722,y+19,nm,{c:'tmb',a:'start',s:5,n:5,hot:[5]}) + D.txt(722,y+37,sub,{c:'t2',a:'start',size:11,s:5,n:5,hot:[5]});
    return `
    <!-- 0 · git -->
    ${D.plate({x:16,y:30,w:300,h:260,label:'GIT · BRANCH → PR #42',s:0,n:0,hot:[0]})}
    ${D.edge([[40,84],[296,84]],{s:0,n:0,flow:2})}
    ${D.edge([[104,84],[104,134],[152,134],[284,134],[284,84]],{s:0,n:0,flow:1,noarrow:true,r:10})}
    ${[56,104,284].map(x=>D.op({x,y:84,r:6,t:'',s:0,n:0})).join('')}
    ${[152,200,248].map(x=>D.op({x,y:134,r:6,t:'',s:0,n:0})).join('')}
    ${D.txt(40,68,'main',{c:'tmb',a:'start',s:0,n:0,hot:[0]})}${D.txt(284,68,'merge',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.brace({x1:146,x2:254,y:146,up:false,label:'PR #42 · feat/rerank',s:0,n:0})}
    ${D.box({x:30,y:196,w:272,h:76,t:'',c:'soft',s:0,n:0,badge:false})}
    ${D.txt(44,216,'prompts/rag.v7.txt, versionado',{c:'t2',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(44,236,'3 commits · +86 −12 linhas',{c:'tmb',a:'start',size:11,s:0,n:0,hot:[0]})}
    ${D.txt(44,256,'review + checks verdes para o merge',{c:'t2',a:'start',size:11,s:0,n:0,hot:[0]})}

    <!-- 1,3,4 · pipeline -->
    ${D.plate({x:330,y:30,w:614,h:260,label:'PIPELINE DE UM PR · MINUTOS',s:1,n:1,hot:[1,3,4]})}
    ${rows}
    ${D.edge([[xo(T_CI),128],[xo(T_CI),246]],{s:1,n:1,flow:false,noarrow:true,dash:true,hot:[1]})}
    ${D.edge([[X0,250],[X0+458,250]],{s:1,n:1,flow:false,noarrow:true,hot:[]})}
    ${ax}
    ${D.txt(xo(T_CI),284,'CI verde → merge',{c:'tmb',size:10.5,s:1,n:1,hot:[1]})}
    ${D.txt(930,84,'em paralelo: '+nf(T_CI)+' min (série: '+nf(T_SER)+')',{c:'tmb',a:'end',size:11,s:1,n:1,hot:[1]})}
    ${D.txt(930,102,'os evals são o gargalo',{c:'t2',a:'end',size:11,s:1,n:1,hot:[1]})}
    ${D.txt(930,284,'PR → produção: '+T_LEAD+' min',{c:'tmb',a:'end',size:10.5,s:4,n:4,hot:[4]})}

    <!-- 2 · gate de prompt -->
    ${D.plate({x:16,y:316,w:300,h:250,label:'GATE DE PROMPT · GOLDEN SET',s:2,n:2,hot:[2]})}
    ${D.txt(32,348,'casos certos de 8 (claro: PR #41 · escuro: #42)',{c:'t2',a:'start',size:10.5,s:2,n:2,hot:[2]})}
    ${cat}
    ${D.edge([[gx,478],[gx,528]],{s:2,n:2,flow:false,noarrow:true,dash:true,hot:[2]})}
    ${D.txt(gx,474,'corte '+nf(TAU,2),{c:'tmb',size:10.5,s:2,n:2,hot:[2]})}
    ${D.txt(32,492,'#41  '+SUM(PR41)+'/'+N+' = '+nf(S41,3),{c:'t2',a:'start',size:10.5,s:2,n:2,hot:[2]})}
    <rect class="grx" x="32" y="496" width="${(S41*220).toFixed(1)}" height="9" rx="2" fill="var(--bc)" fill-opacity=".4" ${D.dat({s:2,n:2,hot:[2]})}/>
    ${D.txt(300,492,'bloqueado',{c:'tmb',a:'end',size:10.5,s:2,n:2,hot:[2]})}
    ${D.txt(32,520,'#42  '+SUM(PR42)+'/'+N+' = '+nf(S42,3),{c:'tmb',a:'start',size:10.5,s:2,n:2,hot:[2]})}
    <rect class="grx" x="32" y="524" width="${(S42*220).toFixed(1)}" height="9" rx="2" fill="var(--bc)" fill-opacity=".9" ${D.dat({s:2,n:2,hot:[2]})}/>
    ${D.txt(300,520,'passa',{c:'tmb',a:'end',size:10.5,s:2,n:2,hot:[2]})}
    ${D.txt(166,552,'abaixo do corte, o merge é bloqueado',{c:'t2',size:10.5,s:2,n:2,hot:[2]})}

    <!-- 3,4 · CD -->
    ${D.plate({x:330,y:316,w:350,h:250,label:'CD · IMAGEM E AMBIENTES',s:3,n:3,hot:[3,4]})}
    ${D.box({x:346,y:344,w:88,h:44,t:'docker build',sub:'Dockerfile',fs:12.5,s:3,n:3,badge:false})}
    ${D.edge([[434,366],[456,366]],{s:3,n:3})}
    ${D.box({x:456,y:344,w:104,h:44,t:'api:7f3a9c1',sub:'tag = SHA',fs:12.5,s:3,n:3,badge:false})}
    ${D.edge([[560,366],[582,366]],{s:3,n:3})}
    ${D.box({x:582,y:344,w:84,h:44,t:'ECR',sub:'registry',fs:12.5,s:3,n:3,badge:false})}
    ${D.txt(506,410,'imagem imutável: a mesma sobe em todos os ambientes',{c:'t2',size:10.5,s:3,n:3,hot:[3]})}
    ${D.box({x:346,y:432,w:96,h:48,t:'staging',sub:'7f3a9c1',fs:12.5,s:4,n:4,badge:false})}
    ${D.edge([[442,456],[462,456]],{s:4,n:4})}
    ${D.box({x:462,y:432,w:92,h:48,t:'smoke',sub:'5 req · schema',fs:12.5,s:4,n:4,badge:false})}
    ${D.edge([[554,456],[574,456]],{s:4,n:4})}
    ${D.box({x:574,y:432,w:92,h:48,t:'produção',sub:'7f3a9c1',fs:12.5,c:'dark',s:4,n:4,badge:false})}
    ${D.edge([[620,480],[620,504],[394,504],[394,482]],{s:4,n:4,dash:true,flow:1})}
    ${D.txt(507,521,'rollback: tag anterior 4d1e0b2',{c:'t2',size:10.5,s:4,n:4,hot:[4]})}
    ${D.txt(505,548,'staging valida a integração antes da produção',{c:'t2',size:10.5,s:4,n:4,hot:[4]})}

    <!-- 5 · DORA -->
    ${D.plate({x:694,y:316,w:250,h:250,label:'MÉTRICAS DORA · 30 DIAS',s:5,n:5,hot:[5]})}
    ${tile(344,'frequência de deploy',DEPLOYS+' em 30 dias = '+nf(DEPLOYS/30)+' por dia')}
    ${tile(398,'lead time','PR → produção: '+T_LEAD+' min')}
    ${tile(452,'CFR',INC+' / '+DEPLOYS+' = '+nf(CFR*100)+'%')}
    ${D.grid({x:810,y:468,rows:2,cols:12,cell:5,gap:1,vals:(i,j)=>(i*12+j)%8===5?1:.16,s:5,n:5,badge:false,frame:false})}
    ${tile(506,'MTTR','('+MTTRS.join('+')+') / '+MTTRS.length+' = '+MTTR+' min')}
    ${D.bars({x:858,y:514,w:60,h:30,vals:MTTRS,max:42,gap:4,s:5,n:5})}
    `;
  },
  onStep: pinPts,
  steps:[
    {t:'Branch e PR', d:'prompts como código', cap:'Código, configs e prompts seguem o fluxo clássico: branch, pull request, CI, merge e CD. Os prompts são versionados no repositório, então uma mudança de prompt passa pelo mesmo review e pelos mesmos checks.',
      ex:'\\text{3 commits},\\ +86\\,/\\,-12\\text{ linhas}'},
    {t:'CI em paralelo', d:'$\\max$ em vez de $\\sum$', cap:`No GitHub Actions, os checks rodam ao mesmo tempo: lint e formato (Ruff), segredos (gitleaks), testes (pytest) e evals de prompt. O feedback sai em ${nf(T_CI,0)} min, o do mais lento, e não em ${nf(T_SER)} min em série.`,
      ex:`\\max(1{,}5;\\,1;\\,5;\\,9)=9\\ \\text{min}\\ \\ (\\text{série: }${nf(T_SER).replace(',','{,}')})`},
    {t:'Eval como gate', d:'$m\\ge\\tau=0{,}85$', cap:`Um conjunto dourado (golden set) de ${N} casos roda a cada PR, incluindo o contrato JSON de saída. O PR #41 acerta ${SUM(PR41)} (${nf(S41,3)}) e é bloqueado; o #42 acerta ${SUM(PR42)} (${nf(S42,3)}) e segue para o merge.`,
      ex:`${SUM(PR42)}/${N}=${nf(S42,3).replace(',','{,}')}\\ge0{,}85\\;\\Rightarrow\\;\\text{merge liberado}`},
    {t:'Build e registry', d:'imagem = SHA do commit', cap:'Após o merge, a CD constrói a imagem Docker, marca com o SHA do commit e a publica no ECR (registry). A mesma imagem imutável segue para todos os ambientes; o build leva 7 min.',
      ex:'\\text{api:7f3a9c1}\\to\\text{ECR},\\ 7\\text{ min}'},
    {t:'Staging e produção', d:'smoke antes de promover', cap:`O staging valida a integração antes da produção: 5 min de deploy e 2 min de smoke test. Passando, a produção recebe a mesma tag em 5 min; falhando, o rollback volta à tag anterior. Total: ${T_LEAD} min do PR à produção.`,
      ex:`${T_CI}+7+5+2+5=${T_LEAD}\\ \\text{min}`},
    {t:'Métricas DORA', d:'CFR e MTTR', cap:`As métricas DORA medem a saúde da entrega. Em 30 dias ilustrativos: ${DEPLOYS} deploys (${nf(DEPLOYS/30)} por dia), lead time de ${T_LEAD} min, ${INC} deploys com incidente (CFR = ${nf(CFR*100)}%) e recuperação média de ${MTTR} min.`,
      ex:`\\text{CFR}=\\tfrac{${INC}}{${DEPLOYS}}=${nf(CFR*100).replace(',','{,}')}\\%,\\ \\text{MTTR}=${MTTR}\\text{ min}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'x\\in\\{\\text{código},\\,\\text{config},\\,\\text{prompt}\\}\\ \\Rightarrow\\ \\text{PR}\\to\\text{CI}\\to\\text{CD}', lbl:'tudo que muda o comportamento é versionado e revisado'},
    {n:1, tex:'T_{\\text{CI}}=\\max_{j}\\,t_j\\ \\ \\text{(paralelo)}\\ <\\ \\sum_{j}t_j', lbl:'feedback no tempo do job mais lento'},
    {n:2, tex:'m=\\frac{\\#\\text{casos aprovados}}{N}\\ \\ge\\ \\tau\\ \\Rightarrow\\ \\text{merge}', lbl:'gate de prompt no PR (golden set de N casos)'},
    {n:2, tex:'P(\\text{passar})=\\sum_{k\\ge34}\\binom{40}{k}p^{k}(1-p)^{40-k}', lbl:'com N = 40 o gate é ruidoso: p real × aprovação'},
    {n:3, tex:'\\text{tag}=\\text{SHA}(\\text{commit})\\ \\Rightarrow\\ \\text{imagem imutável}', lbl:'a mesma imagem em staging e produção'},
    {n:4, tex:'T_{\\text{lead}}=T_{\\text{CI}}+t_{b}+t_{s}+t_{\\text{sm}}+t_{p}', lbl:'do PR à produção: CI, build, staging, smoke, prod'},
    {n:5, tex:'\\text{CFR}=\\frac{\\#\\text{deploys com incidente}}{\\#\\text{deploys}}', lbl:'change failure rate'},
    {n:5, tex:'\\text{MTTR}=\\frac{1}{n}\\sum_{i=1}^{n}\\big(t^{\\text{resolvido}}_i-t^{\\text{início}}_i\\big)', lbl:'tempo médio de recuperação'}
  ],
  charts:[
    {name:'Tempo até o feedback', prov:'calc', note:`Durações do Gantt da página: lint 1,5, gitleaks 1, pytest 5 e evals 9 min. Em série somam ${nf(T_SER)} min; em paralelo, ${nf(T_CI,0)}. Com build, staging, smoke e produção, o PR chega à produção em ${T_LEAD} min.`,
      fn: api => DL.C.bars({cats:['checks em série','checks em paralelo','PR → produção'], series:[{name:'minutos', vals:[T_SER, T_CI, T_LEAD]}], dec:1, unit:' min', xl:'minutos', catHead:'Etapa', hl:[1]})(api)},
    {name:'Ruído do gate', prov:'calc', note:'Probabilidade de um PR passar num gate de 40 casos com corte de 34 acertos (0,85), se a qualidade real é p (binomial exata). Com p = 0,825 (PR #41) ainda passa 43% das vezes; com p = 0,875 (PR #42), só 77%.',
      fn: api => { const ps = Array.from({length:81},(_,i)=>.6+i*.005);
        return DL.C.lines({xmin:.6, xmax:1, ymin:0, ymax:1.02, xl:'qualidade real p do sistema', yl:'P(passar o gate)', xt:[.6,.7,.8,.9,1], xf:v=>api.nf(v,1), yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', tf:v=>api.nf(v*100,1)+'%', endLabels:false,
          series:[{name:'N = 40, corte 34', pts:ps.map(p=>[p,pass(p)]), col:DL.SER[0]}], marks:[{x:S41, label:'#41'},{x:S42, label:'#42'}]})(api); }}
  ],
  cards:{
    oque:'O fluxo de entrega do sistema (APIs, pipelines, prompts): CI com lint, segredos, testes e evals de prompt como gate, e CD que publica uma imagem imutável por staging até a produção.',
    intuicao:'É a linha de montagem com inspeção em cada estação: o prompt é uma peça como qualquer outra, e a peça fora de padrão para na esteira antes de chegar ao cliente.',
    quando:'Sempre que prompts, RAG ou agentes estão em produção: cada mudança vira PR com evals; deploy frequente e pequeno, com rollback pela tag anterior.',
    limite:'Golden sets pequenos são ruidosos (com 40 casos, um sistema de 0,825 ainda passa 43% das vezes); evals não substituem monitoramento online.',
    custo:'Minutos de CI por PR (aqui 9, dominados pelos evals) e chamadas de LLM nos evals; em troca, menor taxa de falha e recuperação mais rápida.'
  },
  refs:[
    {k:'paper', t:'Sato, D.; Wider, A.; Windheuser, C. (2019). Continuous Delivery for Machine Learning (CD4ML). martinfowler.com.', u:'https://martinfowler.com/articles/cd4ml.html'},
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'DORA: DevOps Research and Assessment.', u:'https://dora.dev/'},
    {k:'soft', t:'GitHub Actions documentation.', u:'https://docs.github.com/actions'}
  ],
  books:[]
});
})();
