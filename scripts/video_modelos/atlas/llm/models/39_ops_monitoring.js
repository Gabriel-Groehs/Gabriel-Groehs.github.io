/* Monitoramento de LLMs — LLM Engineer's Handbook (Iusztin & Labonne, 2024; Opik/Comet), Google SRE Book (SLO, error budget, burn rate),
   OpenTelemetry GenAI semantic conventions. Exemplo ilustrativo: 100 mil req/dia (3 M em 30 dias), amostra de 5% (5.000) para o juiz,
   SLO de 99% das respostas em menos de 4 s (budget 1%). Trace: retrieve 180 ms + build_prompt 12 ms + llm 1.950 ms; 1.850 tokens de
   entrada a US$ 2,50/M e 320 de saída a US$ 10/M (preços ilustrativos). Budget: burn 0,8× até o dia 12, 3,3× do dia 12 ao 15, 0,5× depois. */
(function(){
const nf = (v,d=2) => v.toFixed(d).replace('.',',');
const fmtInt = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const edgeOf = D => (pts,o={}) => D.edge(pts,o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${pts[0][0]}" cy="${pts[0][1]}"/>`);
/* fonte única dos números */
const SP = [['rag_answer',0,2.142],['retrieve',0,.180],['build_prompt',.180,.012],['llm',.192,1.950]];     /* nome, início, duração (s) */
const TIN = 1850, TOUT = 320, PIN = 2.5e-6, POUT = 1e-5, CIN = TIN*PIN, COUT = TOUT*POUT, CREQ = CIN+COUT;
const REQ_DIA = 100000, REQ_MES = REQ_DIA*30, SAMP = .05, NS = REQ_DIA*SAMP, CDIA = REQ_DIA*CREQ;
const SLO = .99, BUD = 1-SLO, NBUD = REQ_MES*BUD;
const HC = [50,75,125,200,300,450,700,1050,1250,800], HN = HC.reduce((a,b)=>a+b,0);
const FMEAN = HC.reduce((a,c,i)=>a+c*(.525+.05*i),0)/HN, FLOW = HC.slice(0,4).reduce((a,b)=>a+b,0)/HN, FSLO = .85;
const BURN0 = .8, BURNI = 3.3, BURN1 = .5, D0 = 12, D1 = 15, WIN = 30;
const budget = d => d<=D0 ? 1-BURN0*d/WIN : d<=D1 ? 1-BURN0*D0/WIN-(d-D0)*BURNI/WIN : 1-BURN0*D0/WIN-(D1-D0)*BURNI/WIN-(d-D1)*BURN1/WIN;
const B12 = budget(D0), B15 = budget(D1), TEXH = B12/(BURNI/WIN), TFULL = WIN/BURNI;
const DAYS = Array.from({length:WIN+1},(_,d)=>d);

DL.model({
  id:'monitoring', name:'Monitoramento de LLM', full:'Traces, três camadas, avaliação amostral, SLO, error budget e burn rate', year:2024,
  authors:'Paul Iusztin & Maxime Labonne (Opik, Comet); Google SRE', venue:'LLM Engineer\'s Handbook (2024); Google SRE Book',
  fam:'ops', tipo:'arq', apps:['nlp','gen'],
  summary:'Latência e erros não dizem se a resposta é boa. Monitorar um LLM é registrar traces, avaliar uma amostra com um juiz e alertar pelo consumo do error budget, não por picos soltos.',
  diaTitle:'trace por spans, três camadas, juiz amostral, error budget, burn rate e custo por requisição',
  vb:'0 0 960 580',
  legend:['box','edge','ten'],
  diagram: D => {
    const E = edgeOf(D);
    /* A · trace */
    const X0 = 132, SC = 258/SP[0][2], ROWY = [62,86,110,134];
    let wf = '';
    SP.forEach((r,i) => {
      const [nm,t0,d] = r, y = ROWY[i];
      wf += D.txt(30, y+13, nm, {c:i===0?'tmb':'t2', a:'start', s:0, n:0, hot:[0], size:11.5});
      wf += `<rect class="grx" x="${(X0+t0*SC).toFixed(1)}" y="${y}" width="${Math.max(3,d*SC).toFixed(1)}" height="17" rx="3" fill="var(--bc)" fill-opacity="${i===0?.3:.85}" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      wf += D.txt(448, y+13, d>=1 ? nf(d,2)+' s' : Math.round(d*1000)+' ms', {c:'tmb', a:'end', s:0, n:0, hot:[0], size:11.5});
    });
    /* C · histograma do juiz */
    const HX = 160, HW = 290, HY = 410, HH = 80, mx = HX+(FMEAN-.5)/.5*HW;
    /* D · error budget */
    const x0 = 530, x1 = 780, y0 = 340, y1 = 470, xd = d => x0+d/WIN*(x1-x0), yb = b => y1-b*(y1-y0);
    const path = f => DAYS.map((d,i)=>(i?'L':'M')+xd(d).toFixed(1)+' '+yb(f(d)).toFixed(1)).join(' ');
    const dend = D0+TEXH;
    const col = (x,hd,c,rows,s) => D.box({x,y:56,w:140,h:34,c,t:hd,fs:14,s:1,n:1,badge:s}) + rows.map((r,i)=>
      D.box({x,y:100+i*34,w:140,h:28,c:'ghost',t:'',s:1,n:1,badge:false,hot:[1]}) +
      D.txt(x+8,119+i*34,r[0],{c:'tm',a:'start',s:1,n:1,hot:[1],size:11}) + D.txt(x+132,119+i*34,r[1],{c:'tmb',a:'end',s:1,n:1,hot:[1],size:12})).join('');
    return `
    <!-- A · trace e custo -->
    ${D.plate({x:16,y:30,w:440,h:250,label:'TRACE DE UMA REQUISIÇÃO · OPIK',s:0,n:0,hot:[0,5]})}
    ${wf}
    ${D.tokens({x:30,y:160,words:['entrada','contexto (3)','prompt final','resposta'],w:94,h:22,gap:6,s:0,n:0})}
    ${D.txt(30,206,'custo por requisição (preços ilustrativos)',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(30,226,'entrada '+fmtInt(TIN)+' tok',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(30,248,'saída '+TOUT+' tok',{c:'t2',a:'start',s:5,n:5,hot:[5],size:11.5})}
    <rect class="grx" x="150" y="214" width="${(CIN*40000).toFixed(1)}" height="16" rx="3" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:5,n:5,hot:[5]})}/>
    <rect class="grx" x="150" y="236" width="${(COUT*40000).toFixed(1)}" height="16" rx="3" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:5,n:5,hot:[5]})}/>
    ${D.txt(150+CIN*40000+8,226,'US$ '+nf(CIN,4),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(150+COUT*40000+8,248,'US$ '+nf(COUT,4),{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11.5})}
    ${D.txt(30,272,'C = US$ '+nf(CREQ,4)+' por requisição · US$ '+fmtInt(Math.round(CDIA))+' por dia',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:12.5})}

    <!-- B · três camadas -->
    ${D.plate({x:470,y:30,w:474,h:250,label:'TRÊS CAMADAS DE MONITORAMENTO',s:1,n:1,hot:[1]})}
    ${col(486,'sistema','dark',[['latência p95','2,9 s'],['erros','0,8%'],['custo/dia','US$ '+fmtInt(Math.round(CDIA))]],undefined)}
    ${col(640,'dados','soft',[['PSI prompt','0,08'],['PSI contexto','0,11'],['fora de escopo','3%']],false)}
    ${col(794,'qualidade','soft',[['faithfulness',nf(FMEAN,2)],['relevância','0,91'],['feedback +','82%']],false)}
    ${D.brace({x1:486,x2:626,y:204,label:'APM clássico vê',s:1,n:1,hot:[1]})}
    ${D.brace({x1:640,x2:934,y:204,label:'invisível sem avaliação',s:1,n:1,hot:[1]})}
    ${D.txt(707,262,'SLI = respostas boas ÷ respostas válidas, por camada',{c:'t2',s:1,n:1,hot:[1],size:11.5})}

    <!-- C · avaliação amostral -->
    ${D.plate({x:16,y:300,w:460,h:244,label:'AVALIAÇÃO AMOSTRAL · LLM-AS-JUDGE',s:2,n:2,hot:[2]})}
    ${D.box({x:30,y:326,w:104,h:50,t:'tráfego',sub:fmtInt(REQ_DIA/1000)+' mil req/dia',fs:13.5,s:2,n:2})}
    ${E([[134,351],[154,351]],{s:2,n:2})}
    ${D.box({x:154,y:326,w:104,h:50,t:'amostra',sub:'5% = '+fmtInt(NS),fs:13.5,s:2,n:2,badge:false})}
    ${E([[258,351],[278,351]],{s:2,n:2})}
    ${D.box({x:278,y:326,w:140,h:50,t:'juiz (LLM)',sub:'faithfulness 0 a 1',c:'dark',fs:13.5,s:2,n:2,badge:false})}
    ${E([[348,376],[348,398]],{s:2,n:2})}
    ${D.bars({x:HX,y:HY,w:HW,h:HH,vals:HC,gap:3,labels:['0,5','','','','0,7','','','','0,9',''],lsize:10,s:2,n:2})}
    ${E([[mx,402],[mx,494]],{s:2,n:2,dash:true,flow:false,noarrow:true})}
    ${D.txt(30,424,'n = '+fmtInt(HN)+' casos',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(30,446,Math.round(FLOW*100)+'% abaixo de 0,70',{c:'t2',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(30,468,'média '+nf(FMEAN,2),{c:'tmb',a:'start',s:2,n:2,hot:[2]})}
    ${D.txt(246,522,'média '+nf(FMEAN,2)+' ≥ '+nf(FSLO,2)+' (meta de faithfulness)',{c:'tmb',s:2,n:2,hot:[2],size:12})}

    <!-- D · SLO, budget e burn rate -->
    ${D.plate({x:488,y:300,w:456,h:244,label:'SLO · ERROR BUDGET · BURN RATE',s:3,n:3,hot:[3,4]})}
    ${D.txt(524,330,'budget restante (30 dias)',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:11.5})}
    ${D.txt(524,yb(1)+4,'100%',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})}${D.txt(524,yb(0)+4,'0',{c:'tm',a:'end',s:3,n:3,hot:[3],size:10.5})}
    ${[0,15,30].map(d=>D.txt(xd(d),y1+16,String(d),{c:'tm',s:3,n:3,hot:[3],size:10.5})).join('')}${D.txt(x1+16,y1+16,'dias',{c:'tm',a:'start',s:3,n:3,hot:[3],size:10.5})}
    <rect class="grx" x="${xd(D0).toFixed(1)}" y="${y0}" width="${(xd(D1)-xd(D0)).toFixed(1)}" height="${y1-y0}" fill="var(--bc)" fill-opacity=".16" ${D.dat({s:4,n:4,hot:[4]})}/>
    ${D.curve(path(d=>1-d/WIN),{c:'dash',s:3,n:3,op:.5})}
    ${D.curve(path(budget),{s:3,n:3})}
    ${D.curve('M'+xd(D0).toFixed(1)+' '+yb(B12).toFixed(1)+' L'+xd(dend).toFixed(1)+' '+yb(0).toFixed(1),{c:'dash',s:4,n:4})}
    ${D.txt(xd(D0)+4,y0+12,'incidente',{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(xd(dend),y1+16,String(Math.round(dend)),{c:'tmb',s:4,n:4,hot:[4],size:11})}
    ${D.box({x:796,y:330,w:134,h:44,t:'SLO 99%',sub:'resposta &lt; 4 s',fs:13.5,s:3,n:3})}
    ${D.box({x:796,y:382,w:134,h:44,t:'budget 1%',sub:fmtInt(Math.round(NBUD/1000))+' mil de 3 M',c:'soft',fs:13.5,s:3,n:3,badge:false})}
    ${D.box({x:796,y:434,w:134,h:44,t:'burn '+nf(BURNI,1)+'×',sub:'3,3% ÷ 1% de erro',c:'dark',fs:13.5,s:4,n:4})}
    ${D.txt(716,502,'burn '+nf(BURNI,1)+'×: o budget restante ('+Math.round(B12*100)+'%) acaba em '+nf(TEXH,1)+' dias',{c:'tmb',s:4,n:4,hot:[4],size:11.5})}
    ${D.txt(716,522,'o alerta dispara no começo do incidente, não no estouro',{c:'t2',s:4,n:4,hot:[4],size:11.5})}
    `;
  },
  steps:[
    {t:'Trace de uma chamada', d:'spans: retrieve, prompt, llm', cap:'O Opik registra cada requisição como um trace: entrada, contexto recuperado, prompt final e resposta, com tokens e tempo de cada etapa (span). Aqui a chamada leva 2,14 s e o llm responde por 1,95 s.',
      ex:'0{,}18+0{,}012+1{,}95=2{,}14\\;\\text{s}'},
    {t:'Três camadas', d:'sistema, dados, qualidade', cap:'Há três camadas: sistema (latência, erros, custo), dados (drift das entradas) e qualidade (a resposta é boa?). As duas últimas não aparecem num APM clássico, e é nelas que um LLM falha em silêncio.',
      sym:[['\\mathrm{SLI}','indicador de nível de serviço'],['\\text{boas}','respostas dentro do critério']]},
    {t:'Juiz amostral', d:'5% do tráfego avaliado', cap:'Avaliar tudo custaria demais: um juiz (LLM-as-judge) pontua uma amostra de 5% do tráfego, 5.000 respostas por dia. A faithfulness média é 0,86, e 9% das respostas ficam abaixo de 0,70.',
      ex:'\\bar f=0{,}86\\ge0{,}85,\\;n=5.000'},
    {t:'SLO e error budget', d:'$\\text{budget}=1-\\text{SLO}$', cap:'O SLO diz que 99% das respostas saem em menos de 4 s. O error budget é o que sobra: 1% das requisições, ou 30 mil de 3 milhões por mês, que podem falhar sem quebrar o acordo.',
      ex:'1-0{,}99=1\\%\\;\\Rightarrow\\;30.000\\text{ de }3\\text{ M}'},
    {t:'Burn rate e alerta', d:'erro observado ÷ budget', cap:'O burn rate mede a velocidade do consumo: 3,3% de erro contra 1% de budget dá 3,3×. Com 68% do budget restante, ele acaba em 6,2 dias: alerta pelo ritmo, não por um pico isolado.',
      ex:'\\frac{3{,}3\\%}{1\\%}=3{,}3\\times,\\;\\frac{0{,}68}{3{,}3/30}=6{,}2\\text{ d}'},
    {t:'Custo por requisição', d:'$C=p_{in}t_{in}+p_{out}t_{out}$', cap:'O custo entra no mesmo painel: tokens de entrada e de saída têm preços diferentes. Com 1.850 tokens de entrada e 320 de saída, cada requisição custa US$ 0,0078, ou US$ 783 por dia.',
      ex:'0{,}0046+0{,}0032=0{,}0078', ms:5200}
  ],
  fm:[
    {n:0, tex:'d_{\\text{rag}}=d_{\\text{retr}}+d_{\\text{prompt}}+d_{\\text{llm}}', lbl:'a latência do trace é a soma dos spans (2,14 s)'},
    {n:1, tex:'\\mathrm{SLI}=\\frac{\\text{respostas boas}}{\\text{respostas válidas}}', lbl:'indicador de cada camada: sistema, dados, qualidade'},
    {n:2, tex:'\\bar f=\\frac1n\\sum_{i=1}^{n}f_i\\ge0{,}85,\\quad n=5.000', lbl:'faithfulness média sobre a amostra do juiz'},
    {n:3, tex:'\\text{budget}=1-\\text{SLO}=1-0{,}99=1\\%', lbl:'fração de requisições que pode falhar no mês'},
    {n:4, tex:'\\text{burn rate}=\\frac{\\text{taxa de erro observada}}{1-\\text{SLO}}', lbl:'velocidade de consumo do budget (1× = ritmo ideal)'},
    {n:4, tex:'T_{\\text{esgota}}=\\frac{b_{\\text{restante}}}{\\text{burn}/30}=\\frac{0{,}68}{3{,}3/30}', lbl:'dias até o budget zerar, com 30 dias de janela'},
    {n:5, tex:'C=p_{\\text{in}}\\cdot t_{\\text{in}}+p_{\\text{out}}\\cdot t_{\\text{out}}', lbl:'custo por requisição (preços ilustrativos)'}
  ],
  charts:[
    {name:'Consumo do error budget', prov:'sim', note:'Simulação didática (SLO 99%, janela de 30 dias): burn de 0,8× até o dia 12, 3,3× do dia 12 ao 15 e 0,5× depois. O budget cai a 68%, depois a 35% em três dias e termina o mês com 10%; a linha cinza é o consumo ideal.',
      fn: api => DL.C.lines({xmin:0, xmax:WIN, ymin:0, ymax:1.05, xl:'dias', yl:'budget restante', l:48,
        xt:[0,5,10,15,20,25,30], yt:[0,.25,.5,.75,1], yf:v=>Math.round(v*100)+'%', endLabels:true, tf:v=>api.nf(v*100,0)+'%',
        series:[{name:'ideal', pts:DAYS.map(d=>[d,1-d/WIN]), col:'#8a96a3', dash:[5,4], w:1.5, nolabel:true},
                {name:'observado', pts:DAYS.map(d=>[d,budget(d)]), col:DL.SER[0], w:2.4, ldy:-6}],
        marks:[{x:D0, label:'incidente'}], points:[{x:D1, y:B15, col:DL.SER[1], label:'35%', dx:8, dy:-8}]})(api)},
    {name:'Burn rate × duração', prov:'calc', note:'Com a janela de 30 dias, um budget cheio dura 30 ÷ burn dias: 1× dura o mês todo, 3,3× dura 9,1 dias e 10× dura 3. Por isso o alerta olha o ritmo (burn rate), e não só o saldo.',
      fn: api => { const bs = []; for (let b=1; b<=20.01; b+=.5) bs.push(b);
        return DL.C.lines({xmin:1, xmax:20, ymin:0, ymax:32, xl:'burn rate (× o ritmo ideal)', yl:'dias até zerar', l:46,
          xt:[1,3.3,5,10,15,20], xf:v=>nf(v,v%1?1:0), yt:[0,10,20,30], endLabels:true, tf:v=>api.nf(v,1)+' dias',
          series:[{name:'30 ÷ burn', pts:bs.map(b=>[b,WIN/b]), col:DL.SER[0], w:2.4}],
          points:[{x:BURNI, y:TFULL, col:DL.SER[1], label:'3,3×: 9,1 dias', dx:10, dy:-6}]})(api); }}
  ],
  cards:{
    oque:'Observabilidade de LLM em três camadas (sistema, dados, qualidade): traces de cada chamada, avaliação amostral por juiz e alertas por consumo de error budget.',
    intuicao:'É o painel de um carro que mostra o combustível (sistema), a estrada (dados) e se o passageiro chegou satisfeito (qualidade): só o primeiro aparece no APM comum.',
    quando:'Todo LLM em produção. Defina SLOs de latência e de qualidade antes do lançamento e rode o juiz sobre uma amostra contínua do tráfego real.',
    limite:'O juiz também erra e tem custo: calibre com notas humanas. Logar prompts completos exige tratar PII (mascarar, reter pouco).',
    custo:'Traces e juiz sobre 5% do tráfego custam uma fração da inferência; o ganho é detectar regressões de qualidade que nenhum painel de latência mostra.'
  },
  refs:[
    {k:'read', t:"Iusztin, P.; Labonne, M. (2024). LLM Engineer's Handbook. Packt.", u:'https://www.packtpub.com/en-us/product/llm-engineers-handbook-9781836200079'},
    {k:'soft', t:'Comet. Opik documentation.', u:'https://www.comet.com/docs/opik/'},
    {k:'read', t:'Beyer, B.; Jones, C.; Petoff, J.; Murphy, N. R. (2016). Site Reliability Engineering: Service Level Objectives. O\'Reilly / Google.', u:'https://sre.google/sre-book/service-level-objectives/'},
    {k:'soft', t:'OpenTelemetry. Semantic conventions for generative AI.', u:'https://opentelemetry.io/docs/specs/semconv/gen-ai/'}
  ],
  books:[]
});
})();
