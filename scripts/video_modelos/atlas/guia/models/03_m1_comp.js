/* Computação Estatística em Escala (guia, cap. 3) — um job Spark que monta a base de PD point-in-time:
   plano preguiçoso, partições e ondas de tarefas, shuffle com chave quente, janela as-of e Lei de Amdahl.
   Exemplo ILUSTRATIVO: posição mensal de 12,8 GB, partições de 128 MB (padrão do Spark SQL), 200 partições de shuffle
   (padrão), 20 núcleos; job de 400 min num núcleo com 20 min seriais (5%). As contas saem das constantes abaixo. */
(function(){
const GB = 12.8, PART = 128, TASKS = Math.round(GB*1000/PART), CORES = 20, WAVES = Math.ceil(TASKS/CORES);
const SHUF = 200, BLOCKS = TASKS*SHUF, AVG = GB*1000/SHUF, HOT = 8*AVG;
const T1 = 400, TS = 20, TP = T1 - TS, PSER = TS/T1, PP = 1 - PSER;
const amd = (N, p=PP) => 1/((1-p) + p/N);
const T = N => TS + TP/N;
const DPD = [0,0,0,5,0,0,0,12,0,0,35,31, 33,64,95,125,156,187,218,249,280,311,342,373];
const MAX12 = Math.max(...DPD.slice(0,12)), N30 = DPD.slice(0,12).filter(v => v >= 30).length;
const FIRST90 = DPD.slice(12).findIndex(v => v >= 90) + 1;
const f = (v, d=1) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const ki = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const tx = (v, d=1) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const rv = (i,j) => ((i*7 + j*13 + 5) % 11)/10;

DL.model({
  id:'comp', name:'Computação em Escala', full:'Spark: partições, shuffle e Lei de Amdahl',
  authors:'Gene M. Amdahl · Matei Zaharia et al.', venue:'AFIPS Spring Joint Computer Conference (1967) · NSDI (2012)',
  fam:'m1', tipo:'rep', apps:['tab'],
  summary:'Um job Spark que monta a base de PD divide 12,8 GB em 100 tarefas, embaralha por contrato e esbarra na parte serial: com 5% serial, 64 núcleos rendem só 15 vezes, não 64.',
  diaTitle:'plano lazy, partições, shuffle, janela point-in-time e Lei de Amdahl',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const sb = D.sb;
    const E = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const rect = (x, y, w, h, n, fill, op) => `<rect class="gr" x="${x}" y="${y.toFixed(1)}" width="${w}" height="${h.toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${op||.9}" ${D.dat({s:n,n})}/>`;
    /* P4 */
    const bpx = 34, bpw = 256, bpy = 332, bph = 84, bwid = (bpw - 3*23)/24, ppit = bwid + 3, t0x = bpx + 12*ppit - 1.5;
    /* P5 */
    const X = n => 372 + n*238/64, Y = s => 478 - 150*s/24;
    const cur = 'M' + Array.from({length:64}, (_,i) => X(i+1).toFixed(1) + ' ' + Y(amd(i+1)).toFixed(1)).join(' L');
    /* P6 */
    const sc = 120/T1, base = 500, bxs = [698,778,858];
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'PLANO PREGUIÇOSO · DAG',s:0,n:0,hot:[0]})}
    ${D.box({x:34,y:48,w:262,h:46,t:'Estágio 0 · '+TASKS+' tarefas',sub:'scan · filter · select (narrow)',fs:13,s:0,n:0})}
    ${E([[165,94],[165,118]],{s:0,n:0})}
    ${D.box({x:34,y:118,w:262,h:34,t:'Exchange · hash(contrato_id)',c:'ghost',fs:12.5,s:0,n:0,badge:false})}
    ${E([[165,152],[165,176]],{s:0,n:0})}
    ${D.box({x:34,y:176,w:262,h:46,t:'Estágio 1 · '+SHUF+' tarefas',sub:'window · join · groupBy · write',fs:13,s:0,n:0,badge:false})}
    ${D.txt(165,244,'transformações só montam o plano',{c:'t2',s:0,n:0,hot:[0]})}
    ${D.txt(165,262,'a ação write dispara o job',{c:'tmb',s:0,n:0,hot:[0]})}

    ${E([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'PARTIÇÕES E TAREFAS',s:1,n:1,hot:[1]})}
    ${D.txt(480,62,'núcleos (colunas) × ondas (linhas)',{c:'t2',s:1,n:1})}
    ${D.grid({x:351,y:72,rows:WAVES,cols:CORES,cell:10,gap:3,s:1,n:1,vals:(i) => .25 + .17*i,badge:false})}
    ${D.brace({x1:351,x2:351+CORES*13-3,y:142,label:CORES+' núcleos',s:1,n:1,hot:[1]})}
    ${D.txt(480,196,f(GB)+' GB ÷ '+PART+' MB = '+TASKS+' partições',{c:'tmb',s:1,n:1,hot:[1]})}
    ${D.txt(480,214,'1 partição = 1 tarefa = 1 núcleo por vez',{c:'t2',s:1,n:1})}
    ${D.txt(480,236,TASKS+' tarefas ÷ '+CORES+' núcleos = '+WAVES+' ondas',{c:'tmb',s:1,n:1,hot:[1]})}

    ${E([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'SHUFFLE · '+SHUF+' PARTIÇÕES',s:2,n:2,hot:[2]})}
    ${D.txt(795,62,'partições de saída (20 grupos de 10)',{c:'t2',s:2,n:2})}
    ${D.grid({x:676,y:72,rows:10,cols:20,cell:10,gap:2,s:2,n:2,vals:(i,j) => j===7 ? .92 : .1 + .22*rv(i,j),badge:false})}
    ${D.txt(795,222,TASKS+' × '+SHUF+' = '+ki(BLOCKS)+' blocos',{c:'tmb',s:2,n:2,hot:[2]})}
    ${D.txt(795,240,'média '+AVG.toFixed(0)+' MB por partição ('+f(GB)+' GB ÷ '+SHUF+')',{c:'t2',s:2,n:2})}
    ${D.txt(795,258,'chave quente: '+HOT.toFixed(0)+' MB (8×) segura o estágio',{c:'t2',s:2,n:2,hot:[2]})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'JANELA POINT-IN-TIME',s:3,n:3,hot:[3]})}
    ${D.bars({x:bpx,y:bpy,w:bpw,h:bph,vals:DPD.map(v => Math.min(v,120)),max:120,gap:3,s:3,n:3,cols:(i,v) => v >= 90 ? '#c2416b' : 'var(--bc)'})}
    ${D.curve(`M${bpx} ${(bpy+bph*(1-90/120)).toFixed(1)} L${bpx+bpw} ${(bpy+bph*(1-90/120)).toFixed(1)}`,{c:'dash',s:3,n:3,col:'#7d8b9b',w:1.2})}
    ${D.txt(bpx+2,bpy+bph*(1-90/120)-4,'mau: dpd ≥ 90',{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.curve(`M${t0x.toFixed(1)} ${bpy-6} L${t0x.toFixed(1)} ${bpy+bph+6}`,{c:'dash',s:3,n:3,w:1.6})}
    ${D.txt(bpx+4,bpy+bph+14,'−12m',{c:'tm',a:'start',s:3,n:3,size:10})}
    ${D.txt(t0x,bpy+bph+14,'t₀',{c:'tmb',s:3,n:3,hot:[3],size:11})}
    ${D.txt(bpx+bpw-2,bpy+bph+14,'+12m',{c:'tm',a:'end',s:3,n:3,size:10})}
    ${D.brace({x1:bpx,x2:t0x-4,y:436,label:'variáveis x(t₀)',s:3,n:3,hot:[3]})}
    ${D.brace({x1:t0x+4,x2:bpx+bpw,y:436,label:'janela de desempenho',s:3,n:3,hot:[3]})}
    ${D.txt(165,490,'x: max_atraso='+MAX12+' · meses_30p='+N30,{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(165,508,'y: '+DPD[11+FIRST90]+' dpd no mês +'+FIRST90+' ⇒ mau_12m = 1',{c:'tmb',s:3,n:3,hot:[3]})}
    ${D.txt(165,526,'join as-of: só informação de t₀ para trás',{c:'t2',s:3,n:3})}

    ${E([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'LEI DE AMDAHL · p = '+Math.round(100*PP)+'%',s:4,n:4,hot:[4]})}
    ${D.curve('M366 478 L614 478',{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${D.curve('M372 478 L372 326',{s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${[0,16,32,48,64].map(n => D.txt(X(n),492,String(n),{c:'tm',s:4,n:4,size:10})).join('')}
    ${[0,10,20].map(s => D.txt(366,Y(s)+4,String(s),{c:'tm',a:'end',s:4,n:4,size:10})).join('')}
    ${D.curve(`M${X(0).toFixed(1)} ${Y(0).toFixed(1)} L${X(24).toFixed(1)} ${Y(24).toFixed(1)}`,{c:'dash',s:4,n:4,col:'#7d8b9b',w:1.3})}
    ${D.txt(X(24)+8,Y(24)+10,'ideal S = N',{c:'tm',a:'start',s:4,n:4,size:10})}
    ${D.curve(`M372 ${Y(20).toFixed(1)} L614 ${Y(20).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.4})}
    ${D.txt(612,Y(20)+14,'teto '+f(1/PSER,0)+'×',{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.curve(cur,{s:4,n:4,w:2.6})}
    <g class="bx" ${D.dat({s:4,n:4})}><circle cx="${X(16).toFixed(1)}" cy="${Y(amd(16)).toFixed(1)}" r="5"/><circle cx="${X(64).toFixed(1)}" cy="${Y(amd(64)).toFixed(1)}" r="5"/></g>
    ${D.txt(X(16)+10,Y(amd(16))+20,f(amd(16))+'× com 16',{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11})}
    ${D.txt(X(64)-8,Y(amd(64))+22,f(amd(64))+'× com 64',{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11})}
    ${D.txt(480,516,'S(N) = 1 / ((1 − p) + p/N)',{c:'tmb',s:4,n:4,hot:[4]})}
    ${D.txt(480,534,'núcleos N · '+Math.round(100*PSER)+'% serial limita a 20×',{c:'t2',s:4,n:4})}

    ${E([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'TEMPO DO JOB T(N)',s:5,n:5,hot:[5]})}
    ${D.txt(795,336,'T(N) = '+TS+' + '+TP+'/N  (min)',{c:'tmb',s:5,n:5,hot:[5]})}
    ${D.txt(795,354,'serial (ocre) + paralelo (cor)',{c:'t2',s:5,n:5})}
    ${D.curve(`M676 ${base} L926 ${base}`,{s:5,n:5,col:'#7d8b9b',w:1.3})}
    ${[1,16,64].map((n,k) => rect(bxs[k],base-T(n)*sc,56,(T(n)-TS)*sc,5,'var(--bc)',.9) + rect(bxs[k],base-TS*sc,56,TS*sc,5,'#b8892f',.9)).join('')}
    ${D.curve(`M676 ${(base-TS*sc).toFixed(1)} L926 ${(base-TS*sc).toFixed(1)}`,{c:'dash',s:5,n:5,col:'#b8892f',w:1.2})}
    ${[1,16,64].map((n,k) => D.txt(bxs[k]+28,base-T(n)*sc-6,f(T(n),n===1?0:1)+' min',{c:'tmb',s:5,n:5,hot:[5],size:11})).join('')}
    ${[1,16,64].map((n,k) => D.txt(bxs[k]+28,base+16,n+(n===1?' núcleo':' núcleos'),{c:'tm',s:5,n:5,size:11})).join('')}
    ${D.txt(795,536,f(100*TS/T(64),0)+'% serial com 64 núcleos',{c:'tmb',s:5,n:5,hot:[5]})}
    `;
  },
  steps:[
    {t:'Plano preguiçoso', d:'transformações → DAG', cap:'Ler, filtrar, janelar e juntar não executam nada: só montam um plano. O Spark o divide em estágios nas fronteiras de shuffle e só roda quando a ação write pede o resultado: 2 estágios para a base de PD.',
      ex:'2\\ \\text{estágios},\\ 1\\ \\text{shuffle},\\ 1\\ \\text{ação}'},
    {t:'Partições e ondas', d:'$\\lceil V/128\\,\\text{MB}\\rceil$ tarefas', cap:'Os 12,8 GB de posição mensal viram partições de 128 MB: 100 tarefas, uma por partição. Com 20 núcleos, elas rodam em 5 ondas, e o tempo do estágio é o de 5 tarefas em fila.',
      ex:'\\lceil 12800/128\\rceil=100;\\ \\lceil100/20\\rceil=5\\ \\text{ondas}'},
    {t:'Shuffle por contrato', d:'$M\\times R$ blocos', cap:'Janela, join e groupBy agrupam por contrato_id: cada uma das 100 tarefas grava seus dados em 200 partições de saída, 20.000 blocos. Uma chave quente de 512 MB (8× a média) deixa o estágio esperando uma tarefa.',
      ex:'12800/200=64\\ \\text{MB};\\ 8\\times64=512\\ \\text{MB}'},
    {t:'Janela point-in-time', d:'$x(t_0)$ e $y$ em $(t_0,t_0+H]$', cap:'Para cada ponto de observação t₀, as variáveis olham 12 meses para trás e o alvo, 12 para frente. O contrato do exemplo teve atraso máximo de 35 dias e passou de 90 dias no mês +3: é mau.',
      ex:'x=(35,\\,2);\\ \\ \\text{dpd}(t_0{+}3)=95\\ge90\\Rightarrow y=1'},
    {t:'Lei de Amdahl', d:'$S(N)=1/((1-p)+p/N)$', cap:'Só a parte paralelizável encolhe com mais núcleos. Com 5% de trabalho serial (plano, leitura única, coleta no driver), 16 núcleos aceleram 9,1 vezes, 64 aceleram 15,4 e o teto é 20.',
      ex:'S(16)=\\tfrac{1}{0{,}05+0{,}95/16}='+tx(amd(16),2)+';\\ S(64)='+tx(amd(64),2)},
    {t:'Tempo do job', d:'$T(N)=T_s+T_p/N$', cap:'O job leva 400 min num núcleo: 20 serial e 380 paralelos. Com 16 núcleos cai para 43,8 min, e com 64, para 25,9 min: aí o serial já é 77% do tempo e dobrar o cluster quase não ajuda.',
      ex:'T(64)=20+380/64='+tx(T(64),1)+'\\ \\text{min}', ms:5400}
  ],
  fm:[
    {n:0, tex:'\\text{job}=\\text{ação}\\circ T_k\\circ\\dots\\circ T_1(\\text{dados})', lbl:'transformações preguiçosas compõem o plano'},
    {n:1, tex:'\\text{tarefas}=\\Big\\lceil\\frac{V}{128\\,\\text{MB}}\\Big\\rceil,\\quad \\text{ondas}=\\Big\\lceil\\frac{\\text{tarefas}}{N}\\Big\\rceil', lbl:'uma tarefa por partição; ondas de N núcleos'},
    {n:2, tex:'\\text{blocos}=M\\times R,\\qquad t_{\\text{estágio}}\\propto\\max_r|P_r|', lbl:'shuffle: o estágio espera a maior partição'},
    {n:3, tex:'y_i=\\mathbf 1\\Big\\{\\max_{t\\in(t_0,\\,t_0+H]}\\text{dpd}_i(t)\\ge90\\Big\\}', lbl:'alvo na janela de desempenho; x só até t₀'},
    {n:4, tex:'S(N)=\\frac{1}{(1-p)+p/N}\\;\\xrightarrow{N\\to\\infty}\\;\\frac{1}{1-p}', lbl:'Lei de Amdahl: aceleração e teto'},
    {n:5, tex:'T(N)=T_s+\\frac{T_p}{N}', lbl:'tempo do job: serial fixo + paralelo dividido'}
  ],
  charts:[
    {name:'Amdahl por fração serial', prov:'calc', note:'Lei de Amdahl, S(N) = 1/((1−p) + p/N), para 2%, 5%, 10% e 20% de trabalho serial. O teto 1/(1−p) é 50, 20, 10 e 5 vezes: reduzir o serial vale mais do que dobrar o cluster.',
      fn: api => {
        const ns = Array.from({length:64}, (_,i) => i+1), mk = ps => ns.map(n => [n, amd(n, 1-ps)]);
        return DL.C.lines({xmin:1, xmax:64, ymin:0, ymax:50, xl:'núcleos N', yl:'aceleração S(N)', xt:[1,16,32,48,64], yt:[0,10,20,30,40,50], xf:v => String(v), tf:v => api.nf(v,1)+'×', endLabels:true,
          series:[{name:'2% serial', pts:mk(.02), col:DL.SER[0]},{name:'5%', pts:mk(.05), col:DL.SER[1]},{name:'10%', pts:mk(.10), col:DL.SER[5]},{name:'20%', pts:mk(.20), col:DL.SER[3]}], dur:2400})(api);
      }},
    {name:'Tempo do job × núcleos', prov:'calc', note:'T(N) = 20 + 380/N minutos: o tempo cai rápido até uns 16 núcleos e depois se achata no piso serial de 20 min.',
      fn: api => DL.C.lines({xmin:1, xmax:64, ymin:0, ymax:100, xl:'núcleos N', yl:'tempo (min)', xt:[1,16,32,48,64], yt:[0,20,40,60,80,100], xf:v => String(v), tf:v => api.nf(v,1)+' min',
        series:[{name:'T(N)', pts:Array.from({length:64}, (_,i) => [i+1, T(i+1)]).filter(p => p[1] <= 100), col:DL.SER[0], w:2.6},{name:'piso serial', pts:[[1,TS],[64,TS]], col:DL.SER[1], dash:[5,4]}]})(api)}
  ],
  cards:{
    oque:'Modelo de execução do Spark aplicado a uma base de PD: plano preguiçoso, tarefas por partição, shuffle por chave e o limite de Amdahl para o ganho de paralelizar.',
    intuicao:'Mais cozinheiros aceleram o corte dos legumes, mas não o tempo do forno: o que não se divide, o trecho serial, manda no tempo total.',
    quando:'Bases de modelagem com centenas de milhões de linhas, um modelo por carteira ou safra, jobs agendados que não cabem na memória de uma máquina.',
    limite:'Chaves quentes, shuffles demais e coletas no driver. Dados pequenos ficam mais rápidos em pandas; ponto flutuante exige cuidado em somas e variâncias.',
    custo:'Tempo T(N) = T_s + T_p/N; o shuffle move até todos os dados pela rede e grava em disco: minimizar fronteiras de estágio vale mais que ajuste fino.'
  },
  refs:[
    {k:'paper', t:'Amdahl, G. M. (1967). Validity of the single processor approach to achieving large scale computing capabilities. AFIPS Spring Joint Computer Conference, 483–485.', u:'https://doi.org/10.1145/1465482.1465560'},
    {k:'paper', t:'Zaharia, M. et al. (2012). Resilient Distributed Datasets: A Fault-Tolerant Abstraction for In-Memory Cluster Computing. NSDI 2012.'},
    {k:'read', t:'Chambers, B.; Zaharia, M. (2018). Spark: The Definitive Guide. O\'Reilly.'}
  ],
  books:[]
});
})();
