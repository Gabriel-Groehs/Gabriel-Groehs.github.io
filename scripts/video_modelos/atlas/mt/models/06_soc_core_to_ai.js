/* Do núcleo à entrega de IA — exemplo ilustrativo de serving de LLM (valores de brinquedo, não medidos):
   fila 0,04 s + tokenização 0,01 s + prefill 0,25 s; decode 20 ms/token; resposta de 100 tokens; lote de 32 slots; λ = 8 req/s.
   Threads: CPU c = 10 ms por requisição, espera de E/S w = 40 ms. Little (1961): L = λ·W. Tudo calculado das constantes abaixo. */
(function(){
const C_MS = 10, W_MS = 40, NTHR = 1+W_MS/C_MS;
const TQ = .04, TTOK = .01, TPRE = .25, TTOKEN = .02, NOUT = 100, SLOTS = 32, LAM = 8;
const TTFT = TQ+TTOK+TPRE, WTOT = TTFT+(NOUT-1)*TTOKEN, LL = LAM*WTOT, TPS = 1/TTOKEN, LAMAX = SLOTS/WTOT, TOKMAX = LAMAX*NOUT;
const f = (v,d=2)=>v.toFixed(d).replace('.',',');
const mil = v=>Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const TC = [DL.SER[0],DL.SER[1],DL.SER[2],DL.SER[3],DL.SER[4]];

DL.model({
  id:'core_to_ai', name:'Do núcleo à IA', full:'Threads, GPU/NPU e a Lei de Little numa resposta de LLM', year:1961,
  authors:'John D. C. Little', venue:'Operations Research, 1961',
  fam:'soc', tipo:'gen', apps:['nlp','gen'],
  summary:'Uma resposta de LLM atravessa threads de CPU, fila, GPU/NPU e uma sequência de tokens. A Lei de Little, L = λ·W, liga a concorrência no servidor à latência e à vazão.',
  diaTitle:'threads de CPU, lote na GPU/NPU e linha do tempo de uma resposta',
  vb:'0 0 960 580',
  legend:['box','edge'],
  diagram: D => {
    /* threads */
    let o = D.plate({x:16,y:30,w:928,h:152,label:'THREADS NO SERVIDOR · E/S SOBREPOSTA À CPU',s:0,n:0,hot:[0],tw:330});
    const X0 = 110, PX = 4;
    for (let k=0;k<NTHR;k++){
      const y = 60+k*18;
      o += D.txt(X0-8,y+11,'thread '+(k+1),{c:'tm',a:'end',s:0,n:0,hot:[0]});
      let t = C_MS*k, cpu = true;
      while (t<100){
        const dur = Math.min(cpu?C_MS:W_MS,100-t);
        o += D.box({x:X0+t*PX,y,w:dur*PX,h:14,t:'',c:cpu?'dark':'ghost',rx:2,s:0,n:0,hot:[0],badge:false});
        t += dur; cpu = !cpu;
      }
    }
    o += D.txt(X0-8,y2()+11,'núcleo',{c:'tmb',a:'end',s:0,n:0,hot:[0]});
    for (let t=0;t<100;t+=C_MS) o += D.box({x:X0+t*PX,y:y2(),w:C_MS*PX,h:14,t:'',c:'dark',rx:2,s:0,n:0,hot:[0],badge:false});
    o += D.txt(540,76,'azul-escuro: CPU (c = '+C_MS+' ms) · claro: espera de E/S (w = '+W_MS+' ms)',{c:'t2',a:'start',s:0,n:0,hot:[0]});
    o += D.txt(540,112,'N = 1 + w/c = 1 + '+W_MS+'/'+C_MS+' = '+NTHR+' threads',{c:'t1',a:'start',s:0,n:0,hot:[0],size:15});
    o += D.txt(540,138,'mantêm o núcleo ocupado 100% do tempo',{c:'t2',a:'start',s:0,n:0,hot:[0]});
    function y2(){ return 60+NTHR*18+2; }
    /* serving */
    o += D.plate({x:16,y:198,w:928,h:180,label:'SERVIÇO · FILA, LOTE E ACELERADOR',s:1,n:1,hot:[1],tw:230});
    o += D.box({x:36,y:262,w:104,h:56,t:'Clientes',sub:'λ = '+LAM+' req/s',fs:13,s:1,n:1,badge:true});
    o += D.edge([[140,290],[168,290]],{s:1,n:1,flow:false});
    o += D.box({x:170,y:262,w:150,h:56,t:'Fila + escalonador',sub:'a cada iteração',fs:12.5,s:1,n:1,badge:false});
    o += D.edge([[320,290],[352,290]],{s:1,n:1,flow:false});
    o += D.plate({x:354,y:224,w:440,h:134,label:'GPU / NPU · '+SLOTS+' SLOTS DE LOTE',s:1,n:1,hot:[1,4,5],tw:260});
    o += D.grid({x:376,y:246,rows:4,cols:8,cell:24,gap:3,s:1,n:1,vals:(i,j)=>(i*8+j)<Math.round(LL)?.9:.1,badge:false});
    o += D.txt(660,262,'L ≈ '+Math.round(LL)+' em voo',{c:'t1',a:'start',s:4,n:4,hot:[4],size:15});
    o += D.txt(660,284,'de '+SLOTS+' slots',{c:'t2',a:'start',s:4,n:4,hot:[4]});
    o += D.txt(660,312,'λmax = '+f(LAMAX,1)+' req/s',{c:'t1',a:'start',s:5,n:5,hot:[5],size:15});
    o += D.txt(660,334,'≈ '+mil(TOKMAX)+' tokens/s',{c:'t2',a:'start',s:5,n:5,hot:[5]});
    o += D.edge([[794,290],[814,290]],{s:1,n:1,flow:false});
    o += D.box({x:816,y:262,w:112,h:56,t:'KV cache',sub:'memória do acel.',fs:12.5,fs2:10.5,c:'soft',s:1,n:1,badge:false});
    /* linha do tempo */
    o += D.plate({x:16,y:394,w:928,h:172,label:'UMA REQUISIÇÃO · LINHA DO TEMPO (ESCALA 380 PX/S)',s:2,n:2,hot:[2,3,4],tw:360});
    const S = 380, x0 = 40, xa = x0+(TQ+TTOK)*S, xb = x0+TTFT*S, xe = x0+WTOT*S;
    o += D.box({x:x0,y:440,w:xa-x0,h:30,t:'',c:'ghost',rx:2,s:2,n:2,hot:[2],badge:false});
    o += D.txt(x0,432,'fila '+f(TQ)+' + tok. '+f(TTOK)+' s',{c:'tm',a:'start',s:2,n:2,hot:[2]});
    o += D.box({x:xa,y:440,w:xb-xa,h:30,t:'prefill',fs:12.5,s:2,n:2,badge:true});
    o += D.txt(xb+4,432,f(TPRE)+' s',{c:'tm',a:'start',s:2,n:2,hot:[2]});
    o += D.box({x:xb,y:440,w:xe-xb,h:30,t:'decode: 1 token a cada '+Math.round(TTOKEN*1000)+' ms = '+Math.round(TPS)+' tokens/s',fs:13,c:'soft',s:3,n:3,badge:false});
    o += D.brace({x1:x0,x2:xb,y:480,label:'TTFT = '+f(TTFT)+' s',s:2,n:2});
    o += D.brace({x1:xb,x2:xe,y:480,label:(NOUT-1)+' tokens × '+f(TTOKEN)+' s = '+f((NOUT-1)*TTOKEN)+' s',s:3,n:3});
    o += D.brace({x1:x0,x2:xe,y:526,label:'W = '+f(TTFT)+' + '+(NOUT-1)+' × '+f(TTOKEN)+' = '+f(WTOT)+' s',s:4,n:4});
    return o;
  },
  steps:[
    {t:'Threads e E/S', d:'$N=1+w/c$', cap:'Cada requisição gasta c = 10 ms de CPU e depois espera w = 40 ms de E/S (rede, disco). Com <b>5 threads</b> em fase, enquanto uma espera outra usa a CPU, e o núcleo nunca fica parado.',
      ex:'N=1+\\frac{40}{10}=5'},
    {t:'Fila e lote', d:'λ chega, slots atendem', cap:'As requisições chegam a λ = 8 por segundo e esperam numa fila. A cada iteração o escalonador as encaixa num lote de <b>32 slots</b> na GPU/NPU, e cada uma guarda seu estado no KV cache.',
      ex:'\\lambda=8\\ \\text{req/s},\\ 32\\ \\text{slots}'},
    {t:'Prefill e TTFT', d:'tempo até o 1º token', cap:'Antes do 1º token há fila, tokenização e prefill do prompt: 0,04 + 0,01 + 0,25 s. Esse total é o <b>TTFT</b> (time to first token), o que o usuário sente como espera.',
      ex:'0{,}04+0{,}01+0{,}25=0{,}30\\ \\text{s}'},
    {t:'Decode', d:'tokens por segundo', cap:'Depois do prefill a resposta sai token a token: 1 a cada 20 ms. Para o usuário são <b>50 tokens/s</b>, e a latência total soma o TTFT e os 99 tokens restantes.',
      ex:'W=0{,}30+99\\cdot0{,}02=2{,}28\\ \\text{s}'},
    {t:'Lei de Little', d:'$L=\\lambda W$', cap:'Pela Lei de Little, o número médio de requisições em voo é a taxa de chegada vezes o tempo no sistema. Com 8 req/s e 2,28 s, há em média <b>18 requisições</b> ocupando slots.',
      ex:'L=8\\cdot2{,}28\\approx18{,}2'},
    {t:'Capacidade', d:'$\\lambda_{\\max}=L_{\\max}/W$', cap:'Com 32 slots e W = 2,28 s o servidor sustenta no máximo 14 req/s, ou cerca de '+mil(TOKMAX)+' tokens/s. Acima disso a fila cresce e o TTFT sobe, mesmo com CPU e GPU "ocupadas".',
      sym:[['L','requisições em voo'],['W','tempo no sistema']]}
  ],
  fm:[
    {n:0, tex:'N=1+\\frac{w}{c}=1+\\frac{40}{10}=5', lbl:'threads para esconder a espera de E/S'},
    {n:1, tex:'\\lambda=8\\ \\text{req/s},\\quad L_{\\max}=32', lbl:'taxa de chegada e slots do lote'},
    {n:2, tex:'\\mathrm{TTFT}=t_{\\text{fila}}+t_{\\text{tok}}+t_{\\text{pref}}=0{,}30', lbl:'tempo até o 1º token, em segundos'},
    {n:3, tex:'W=\\mathrm{TTFT}+(n-1)\\,t_{\\text{tok}}=0{,}30+99\\cdot0{,}02', lbl:'latência total de 100 tokens'},
    {n:3, tex:'\\text{tokens/s}=\\frac{1}{t_{\\text{tok}}}=\\frac{1}{0{,}02}=50', lbl:'velocidade de geração por usuário'},
    {n:4, tex:'L=\\lambda W=8\\cdot2{,}28\\approx18{,}2', lbl:'Lei de Little: requisições em voo'},
    {n:5, tex:'\\lambda_{\\max}=\\frac{L_{\\max}}{W}=\\frac{32}{2{,}28}\\approx14{,}0', lbl:'vazão máxima em req/s'}
  ],
  charts:[
    {name:'Vazão × concorrência', prov:'calc', note:'Lei de Little λ = L/W para três latências (valores de exemplo). Com W = 2,28 s e 32 slots, λmax = 14 req/s, ou cerca de 1.404 tokens/s com respostas de 100 tokens. Latência menor eleva o teto.',
      fn: api => { const Ls = []; for (let l=1;l<=64;l++) Ls.push(l);
        return DL.C.lines({xmin:1, xmax:64, ymin:0, ymax:60, xl:'requisições em voo L', yl:'vazão λ (req/s)', l:46, r:104, endLabels:true,
          xt:[1,16,32,48,64], xf:v=>String(v), yt:[0,20,40,60], yf:v=>String(v), tf:v=>api.nf(v,1)+' req/s',
          series:[{name:'W = '+f(WTOT/2)+' s', pts:Ls.map(l=>[l,l/(WTOT/2)]), col:DL.SER[2]},{name:'W = '+f(WTOT)+' s', pts:Ls.map(l=>[l,l/WTOT]), col:DL.SER[0]},{name:'W = '+f(WTOT*2)+' s', pts:Ls.map(l=>[l,l/(WTOT*2)]), col:DL.SER[1]}],
          marks:[{x:SLOTS, label:'32 slots'}]})(api); }}
  ],
  cards:{
    oque:'Visão ponta a ponta de uma resposta de LLM: threads de CPU, fila, lote em GPU/NPU e a sequência de tokens, ligados pela Lei de Little.',
    intuicao:'Um restaurante: os garçons (threads) anotam pedidos enquanto a cozinha trabalha, e o salão cheio mede-se pela chegada vezes o tempo de cada mesa.',
    quando:'Para dimensionar serving: quantos slots, quantas threads e que latência prometer a uma dada taxa de chegada.',
    limite:'Little vale em regime estável e usa médias; picos, respostas de tamanhos diferentes e a cauda p95 exigem medição.',
    custo:'Mais slots elevam a vazão, mas cada requisição ocupa KV cache e o decode de cada usuário tende a ficar mais lento.'
  },
  refs:[
    {k:'paper', t:'Little, J. D. C. (1961). A Proof for the Queuing Formula: L = λW. Operations Research, v. 9, n. 3, p. 383–387.'},
    {k:'read', t:'Hennessy, J. L.; Patterson, D. A. (2017). Computer Architecture: A Quantitative Approach. 6. ed. Morgan Kaufmann.'}
  ],
  books:[]
});
})();
