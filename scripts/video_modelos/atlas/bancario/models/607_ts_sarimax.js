/* SARIMAX — ARIMA sazonal multiplicativo de Box & Jenkins (1970, modelo "airline") com regressora exógena
   (regressão com erros SARIMA), estimado em espaço de estados pelo filtro de Kalman (como no statsmodels).
   Exemplo: saldo de depósitos à vista (R$ bi), s = 12, Selic como X. Parâmetros: θ1 = −0,4, Θ1 = −0,6,
   σ = 1,2%, β = −0,02 por ponto de Selic. Histórico de 60 meses simulado do próprio modelo (semente fixa);
   previsão, pesos ψ e banda calculados exatamente. */
(function(){
const TH = -.4, THS = -.6, SIG = .012, BETA = -.02, N = 60, H = 24;
const f1 = v => Math.round(v*10)/10;
let SEAS = [-.03,-.045,-.02,-.01,-.005,0,.005,0,-.005,.01,.025,.075];
const mS = SEAS.reduce((a,b)=>a+b,0)/12; SEAS = SEAS.map(v=>v-mS);
const selic = t => t<6 ? 6.5 : t<24 ? 6.5+7.25*(t-6)/18 : t<40 ? 13.75 : t<52 ? 13.75-3.25*(t-40)/12 : 10.5;
const xAlta = h => Math.min(13.75, 10.5+3.25*h/6);
function lcg(seed){ let s = seed>>>0; return ()=>{ s = (Math.imul(s,1664525) + 1013904223)>>>0; return s/4294967296; }; }
const gs = r => Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(2*Math.PI*r());
/* ruído SARIMA (0,1,1)×(0,1,1)12 simulado e série observada y = β(x − 6,5) + n (log do saldo) */
const n = [], e = [];
(()=>{ const r = lcg(11);
  for (let t=0;t<N;t++){
    if (t<13){ n.push(Math.log(40)+.004*t+SEAS[t%12]); e.push(0); continue; }
    const et = SIG*gs(r);
    n.push(n[t-1]+n[t-12]-n[t-13]+et+TH*e[t-1]+THS*e[t-12]+TH*THS*e[t-13]); e.push(et);
  }
})();
const y = n.map((v,t)=>BETA*(selic(t)-6.5)+v);
const DEP = y.map(Math.exp);
/* previsão exata do ruído (choques futuros = 0) e pesos ψ */
const nn = n.slice(), ee = e.slice();
for (let h=1;h<=H;h++){ const t = N-1+h; ee[t] = 0; nn[t] = nn[t-1]+nn[t-12]-nn[t-13]+TH*ee[t-1]+THS*ee[t-12]+TH*THS*ee[t-13]; }
const a = new Array(H).fill(0); a[0] = 1; a[1] += TH; a[12] += THS; if (H>13) a[13] += TH*THS;
const c = []; a.reduce((s,v,j)=>(c[j] = s+v), 0);
const PSI = []; c.forEach((v,j)=>PSI.push(v + (j>=12 ? PSI[j-12] : 0)));
const SD = []; PSI.reduce((s,v,j)=>(SD[j] = SIG*Math.sqrt(s+v*v), s+v*v), 0);
const FB = [], FA = [];
for (let h=1;h<=H;h++){ FB.push(BETA*(10.5-6.5)+nn[N-1+h]); FA.push(BETA*(xAlta(h)-6.5)+nn[N-1+h]); }
/* ACF teórica de w_t = (1 + θB)(1 + ΘB¹²)ε_t */
const g0 = (1+TH*TH)*(1+THS*THS);
const ACF = Array.from({length:13},(_,i)=>{ const k = i+1; const g = k===1 ? TH*(1+THS*THS) : k===11 ? TH*THS : k===12 ? THS*(1+TH*TH) : k===13 ? TH*THS : 0; return g/g0; });
const sbar = (D, x, base, w, val, k, o, i) => { const h = Math.max(1, Math.abs(val)*k), yy = val>=0 ? base-h : base;
  return `<rect class="gr" x="${f1(x)}" y="${f1(yy)}" width="${w}" height="${f1(h)}" rx="1.5" fill="var(--bc)" fill-opacity=".85" ${D.dat(Object.assign({}, o, {style:(val<0?'transform-origin:50% 0%;':'')+`transition-delay:${i*45}ms`}))}/>`; };
/* caminho de uma série encaixada numa caixa */
const fitPath = (v, x0, x1, y0, y1, lo, hi) => { const mn = lo!=null?lo:Math.min(...v), mx = hi!=null?hi:Math.max(...v);
  return 'M' + v.map((q,i)=>`${f1(x0+i*(x1-x0)/(v.length-1))} ${f1(y1-(q-mn)/(mx-mn)*(y1-y0))}`).join(' L'); };

DL.model({
  id:'sarimax', name:'SARIMAX', full:'ARIMA sazonal com regressoras exógenas', year:1970,
  authors:'George E. P. Box & Gwilym M. Jenkins (SARIMA)', venue:'Time Series Analysis: Forecasting and Control · forma de espaço de estados',
  fam:'ts', tipo:'sup', apps:['ts'],
  summary:'Tendência, ciclo anual e o efeito da Selic num único modelo: duas diferenças limpam a série, um polinômio sazonal captura os choques e a regressora exógena transforma cenários de juros em previsões de liquidez.',
  diaTitle:'diferenças, polinômio sazonal, regressora e filtro de Kalman',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb;
    /* partículas das setas nascem no início do traço (e não em 0,0), para não puxar a câmera para a origem */
    const E0 = D.edge; D.edge = (p, o={}) => E0(p, o).replace(/<circle class="pt" r="3.6"\/>/g, `<circle class="pt" r="3.6" cx="${p[0][0]}" cy="${p[0][1]}"/>`);
    /* ---------- A: série e sazonalidade ---------- */
    const AX = t => 40 + t*244/(N-1), AY = v => 170 - (v-36)*100/14;
    const dec = DEP.map((v,t)=>t%12===11 ? `<circle cx="${f1(AX(t))}" cy="${f1(AY(v))}" r="3.6" fill="var(--bc)" ${D.dat({s:0,n:0,hot:[]})}/>` : '').join('');
    const mon = 'JFMAMJJASOND'.split('');
    const A = `
    ${D.plate({x:20,y:30,w:280,h:252,label:'SÉRIE · DEPÓSITOS À VISTA',s:0,n:0,hot:[0]})}
    ${D.txt(34,60,'R$ bi · 60 meses',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:12})}
    ${D.txt(286,60,'● dezembro',{c:'t2',a:'end',s:0,n:0,size:10.5})}
    ${D.edge([[36,180],[288,180]],{s:0,n:0,hot:[],noarrow:true,flow:false})}
    ${D.curve('M'+DEP.map((v,t)=>`${f1(AX(t))} ${f1(AY(v))}`).join(' L'),{s:0,n:0,hot:[0],w:1.9})}
    ${dec}
    ${D.grid({x:36,y:204,rows:1,cols:12,cell:19,gap:2,s:0,n:0,vals:SEAS.map(v=>(v-Math.min(...SEAS))/(Math.max(...SEAS)-Math.min(...SEAS)))})}
    ${mon.map((m,j)=>D.txt(45.5+j*21,238,m,{c:'tm',s:0,n:0,size:10.5})).join('')}
    ${D.txt(160,264,'fator sazonal: +7,5% em dezembro',{c:'t2',s:0,n:0,hot:[0],size:11})}`;
    /* ---------- B: diferenças ---------- */
    const d12 = y.slice(12).map((v,i)=>v-y[i]);
    const w = y.slice(13).map((v,i)=>v-y[i+12]-y[i+1]+y[i]);
    const wm = Math.max(...w.map(Math.abs));
    const B = `
    ${D.plate({x:316,y:30,w:324,h:252,label:'DIFERENÇAS · (1 − B)(1 − B¹²)',s:1,n:1,hot:[1]})}
    ${D.txt(352,70,sb('y','t'),{c:'tx',s:1,n:0,hot:[1],size:16})}
    ${D.curve(fitPath(y,384,628,50,90),{s:1,n:0,hot:[],w:1.6})}
    ${D.edge([[352,80],[352,102]],{s:1,n:1})}
    ${D.box({x:322,y:102,w:60,h:24,t:'1 − B¹²',fs:12,rx:5,s:1,n:1,badge:false})}
    ${D.curve(fitPath(d12,384+12*244/59,628,104,146),{s:1,n:1,hot:[1],w:1.6})}
    ${D.txt(628,100,'variação anual',{c:'t2',a:'end',s:1,n:1,size:10.5})}
    ${D.edge([[352,126],[352,166]],{s:1,n:1})}
    ${D.box({x:322,y:166,w:60,h:24,t:'1 − B',fs:12,rx:5,s:1,n:1,badge:false})}
    ${D.edge([[384+13*244/59,192],[628,192]],{s:1,n:1,hot:[],dash:true,noarrow:true,flow:false})}
    ${D.curve(fitPath(w,384+13*244/59,628,168,216,-wm,wm),{s:1,n:1,hot:[1],w:1.6})}
    ${D.txt(352,212,sb('w','t'),{c:'tx',s:1,n:1,hot:[1],size:16})}
    ${D.txt(478,250,'w = y − y₋₁ − y₋₁₂ + y₋₁₃',{c:'tmb',s:1,n:1,hot:[1],size:12.5})}`;
    /* ---------- C: regressora exógena ---------- */
    const xs = Array.from({length:20},(_,i)=>selic(i*3+2));
    const C = `
    ${D.plate({x:656,y:30,w:288,h:252,label:'REGRESSORA EXÓGENA · X',s:3,n:3,hot:[3]})}
    ${D.txt(672,62,'Selic x',{c:'tmb',a:'start',s:3,n:3,hot:[3],size:12})}${D.txt(722,62,'(% a.a.)',{c:'t2',a:'start',s:3,n:3,size:10.5})}
    ${D.bars({x:672,y:78,w:110,h:84,vals:xs,max:14,gap:1.5,s:3,n:3})}
    ${D.edge([[668,162],[786,162]],{s:3,n:3,hot:[],noarrow:true,flow:false})}
    ${D.txt(727,180,'6,5 → 13,75 → 10,5',{c:'tm',s:3,n:3,size:10.5})}
    ${D.edge([[786,112],[806,112]],{s:3,n:3})}
    ${D.box({x:806,y:92,w:68,h:40,t:'× β',sub:'β = −0,02',fs:15,s:3,n:3,badge:false})}
    ${D.edge([[874,112],[891,112]],{s:3,n:3})}
    ${D.op({x:904,y:112,r:13,t:'+',s:3,n:3})}
    ${D.box({x:846,y:196,w:92,h:40,t:sb('n','t'),sub:'erro SARIMA',m:true,s:3,n:2,hot:[3],badge:false})}
    ${D.edge([[904,196],[904,125]],{s:3,n:2,hot:[3]})}
    ${D.edge([[904,99],[904,80]],{s:3,n:3})}
    ${D.box({x:880,y:44,w:48,h:36,t:sb('y','t'),m:true,fs:17,s:3,n:3,badge:false})}
    ${D.txt(760,232,'+3,25 pp de Selic:',{c:'t2',s:3,n:3,size:11})}
    ${D.txt(760,252,'β·Δx ≈ −6,5% no saldo',{c:'tmb',s:3,n:3,hot:[3],size:12})}`;
    /* ---------- D: MA sazonal multiplicativo ---------- */
    const B0 = 452, K = 80;
    const Dp = `
    ${D.plate({x:20,y:340,w:312,h:204,label:'MA SAZONAL MULTIPLICATIVO',s:2,n:2,hot:[2]})}
    ${D.txt(176,370,'(1 − 0,4B)(1 − 0,6B¹²)',{c:'tmb',s:2,n:2,hot:[2],size:13})}
    ${D.txt(176,390,'= 1 − 0,4B − 0,6B¹² + 0,24B¹³',{c:'tmb',s:2,n:2,hot:[2],size:12})}
    ${D.txt(176,412,'ACF teórica de w',{c:'t2',s:2,n:2,size:11})}
    ${D.edge([[34,B0],[308,B0]],{s:2,n:2,hot:[],noarrow:true,flow:false})}
    ${ACF.map((q,i)=>sbar(D, 40+i*20.5, B0, 12, q, K, {s:2,n:2}, i)).join('')}
    ${ACF.map((q,i)=>D.txt(f1(46+i*20.5),528,String(i+1),{c:'tm',s:2,n:2,size:10,hot:[1,12,13].includes(i+1)?[2]:[]})).join('')}
    ${D.txt(46,504,'−0,34',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(f1(46+11*20.5),504,'−0,44',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(f1(46+12*20.5)+6,434,'+0,15',{c:'tm',s:2,n:2,size:10})}`;
    /* ---------- E: estimação ---------- */
    const E = `
    ${D.plate({x:346,y:340,w:292,h:204,label:'ESTIMAÇÃO · FILTRO DE KALMAN',s:4,n:4,hot:[4]})}
    ${D.txt(480,370,'ϑ = (β, θ₁, Θ₁, σ²)',{c:'tmb',s:4,n:4,hot:[4],size:12.5})}
    ${D.vec({x:364,y:396,len:8,cell:9,gap:1.2,s:4,n:4,vals:[.9,.4,.7,.2,.6,.3,.8,.5]})}
    ${D.txt(369,494,'α',{c:'tx',s:4,n:4,size:15})}
    ${D.txt(369,510,'ℝ²⁷',{c:'tm',s:4,n:4,size:10})}
    ${D.edge([[378,412],[400,412]],{s:4,n:4})}
    ${D.box({x:400,y:396,w:78,h:32,t:'prever',sub:'a, P',fs:12,s:4,n:4,badge:false})}
    ${D.edge([[439,428],[439,446]],{s:4,n:4})}
    ${D.box({x:400,y:446,w:78,h:32,t:'atualizar',sub:'ganho K',fs:12,s:4,n:4,badge:false})}
    ${D.edge([[400,462],[390,462],[390,430],[392,430]],{s:4,n:4,noarrow:true,flow:false})}
    ${D.edge([[478,412],[496,412]],{s:4,n:4,label:'',flow:2})}
    ${D.box({x:496,y:396,w:62,h:32,t:'v, F',sub:'erro, var.',fs:12.5,s:4,n:4,badge:false})}
    ${D.edge([[527,428],[527,446]],{s:4,n:4})}
    ${D.box({x:496,y:446,w:62,h:32,t:'ℓ(ϑ)',fs:14,s:4,n:4,badge:false})}
    ${D.edge([[558,462],[576,462]],{s:4,n:4})}
    ${D.box({x:576,y:446,w:52,h:32,t:'max',sub:'L-BFGS',fs:12,s:4,n:4,badge:false})}
    ${D.edge([[602,446],[602,376],[562,376]],{s:4,n:4,dash:true})}
    ${D.txt(492,520,'erros de previsão → verossimilhança',{c:'t2',s:4,n:4,size:11})}`;
    /* ---------- F: previsão por cenário ---------- */
    const FX = i => 668 + i*236/47, FY = v => 512 - (v-36)*7.5;
    const hist = DEP.slice(N-24);
    const P = arr => arr.map(p=>`${f1(p[0])} ${f1(p[1])}`).join(' L');
    const hp = hist.map((v,i)=>[FX(i), FY(v)]);
    const bp = [[FX(23), FY(hist[23])], ...FB.map((v,h)=>[FX(24+h), FY(Math.exp(v))])];
    const ap = [[FX(23), FY(hist[23])], ...FA.map((v,h)=>[FX(24+h), FY(Math.exp(v))])];
    const up = [[FX(23), FY(hist[23])], ...FB.map((v,h)=>[FX(24+h), FY(Math.exp(v+1.2816*SD[h]))])];
    const lo = [[FX(23), FY(hist[23])], ...FB.map((v,h)=>[FX(24+h), FY(Math.exp(v-1.2816*SD[h]))])];
    const F = `
    ${D.plate({x:652,y:340,w:292,h:204,label:'PREVISÃO · 2 CENÁRIOS',s:5,n:5,hot:[5]})}
    ${D.txt(666,370,'R$ bi',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:12})}
    ${D.txt(930,370,'Selic: 10,5 ou 13,75%',{c:'t2',a:'end',s:5,n:5,size:10.5})}
    <path d="M${P(up)} L${P(lo.slice().reverse())} Z" fill="var(--bc)" fill-opacity=".18" stroke="none" ${D.dat({s:5,n:5,hot:[]})}/>
    ${D.edge([[664,522],[930,522]],{s:5,n:5,hot:[],noarrow:true,flow:false})}
    ${D.edge([[FX(23),360],[FX(23),522]],{s:5,n:5,hot:[],dash:true,noarrow:true,flow:false})}
    ${D.curve('M'+P(hp),{s:5,n:0,hot:[],w:1.7})}
    ${D.curve('M'+P(bp),{s:5,n:5,hot:[5],w:2.2})}
    ${D.curve('M'+P(ap),{s:5,n:1,hot:[5],w:2.2})}
    ${D.txt(909,f1(bp[bp.length-1][1]+4),'10,5',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11})}
    ${D.txt(909,f1(ap[ap.length-1][1]+4),'13,75',{c:'tmb',a:'start',s:5,n:1,hot:[5],size:11})}
    ${D.txt(FX(23),536,'hoje',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(716,536,'histórico',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(872,536,'banda 80%',{c:'t2',s:5,n:5,size:10.5})}`;
    return A + B + C + Dp + E + F;
  },
  steps:[
    {t:'Sazonalidade', d:'período $s=12$', cap:'O saldo de depósitos à vista tem tendência e um <b>ciclo anual</b>: sobe em dezembro (13º salário, fim de ano) e recua em janeiro e fevereiro. O SARIMAX trata esse padrão com defasagens de 12 meses.',
      ex:'S_{\\text{dez}}\\approx+7{,}5\\%,\\;\\;S_{\\text{fev}}\\approx-4{,}5\\%'},
    {t:'Diferenças', d:'$(1-B)(1-B^{12})$', cap:'Duas diferenças tornam a série estacionária: (1 − B¹²) compara cada mês com o mesmo mês do ano anterior e (1 − B) remove a tendência que sobra. A série w<sub>t</sub> resultante não tem tendência nem ciclo.',
      ex:'w_t=y_t-y_{t-1}-y_{t-12}+y_{t-13}'},
    {t:'MA sazonal', d:'$\\theta(B)\\,\\Theta(B^{12})$', cap:'Os choques entram por um polinômio <b>multiplicativo</b>, (1 + θ₁B)(1 + Θ₁B¹²). O produto cria um termo na defasagem 13 sem parâmetro novo, e a ACF de w<sub>t</sub> só tem picos em 1, 11, 12 e 13.',
      ex:'(-0{,}4)\\times(-0{,}6)=+0{,}24\\text{ na defasagem }13'},
    {t:'Exógena X', d:'$y_t=\\beta x_t+n_t$', cap:'O “X” é uma regressão com erros SARIMA: a Selic entra como variável exógena com coeficiente β e o erro n<sub>t</sub> segue o modelo sazonal. Com β = −0,02 no log, cada ponto de Selic tira cerca de 2% do saldo.',
      ex:'\\beta\\,\\Delta x=-0{,}02\\times3{,}25\\approx-6{,}5\\%'},
    {t:'Estimação', d:'Kalman + verossimilhança', cap:'O modelo é escrito em espaço de estados e o <b>filtro de Kalman</b> produz os erros de previsão v<sub>t</sub> e suas variâncias F<sub>t</sub>, que formam a verossimilhança exata. Um otimizador maximiza ℓ em β, θ₁, Θ₁ e σ².',
      sym:[['v_t=y_t-\\hat y_{t\\mid t-1}','erro de previsão'],['F_t','variância de v_t']]},
    {t:'Previsão', d:'cenários de Selic', cap:'A previsão soma o efeito da Selic projetada ao ruído sazonal previsto. Dois cenários (Selic em 10,5% ou subindo a 13,75%) mostram, mês a mês, quanto de liquidez o banco perde com juros mais altos.',
      ex:'\\hat y_{T+h}=\\beta\\,x_{T+h}+\\hat n_{T+h\\mid T}', ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{SARIMA}(0,1,1)\\times(0,1,1)_{12}', lbl:'modelo “airline” de Box e Jenkins, período s = 12'},
    {n:1, tex:'(1-B)(1-B^{12})\\,y_t=y_t-y_{t-1}-y_{t-12}+y_{t-13}', lbl:'diferença simples e sazonal'},
    {n:2, tex:'\\phi(B)\\Phi(B^{12})\\,w_t=\\theta(B)\\Theta(B^{12})\\,\\varepsilon_t', lbl:'AR e MA comuns × sazonais (aqui p = P = 0)'},
    {n:3, tex:'y_t=\\beta\\,x_t+n_t,\\qquad n_t\\sim\\text{SARIMA}', lbl:'regressão com erros SARIMA (o X do nome)'},
    {n:4, tex:'\\ell(\\vartheta)=-\\tfrac12\\textstyle\\sum_t\\big(\\log F_t+v_t^2/F_t\\big)', lbl:'verossimilhança pela decomposição dos erros de previsão (sem a constante)'},
    {n:5, tex:'\\hat y_{T+h}=\\beta\\,x_{T+h}+\\hat n_{T+h\\mid T}', lbl:'previsão condicional ao cenário da exógena'}
  ],
  charts:[
    {name:'Depósitos em dois cenários', prov:'calc', note:'Histórico de 60 meses simulado do próprio SARIMAX (θ₁ = −0,4, Θ₁ = −0,6, σ = 1,2%, β = −0,02, semente fixa). Previsões e banda de 80% (cenário base) são exatas, pelos pesos ψ do modelo airline.',
      fn: api => {
        const hist = DEP.map((v,t)=>[t+1, v]);
        const last = [N, DEP[N-1]];
        const base = [last, ...FB.map((v,h)=>[N+h+1, Math.exp(v)])];
        const alta = [last, ...FA.map((v,h)=>[N+h+1, Math.exp(v)])];
        const lo = [last, ...FB.map((v,h)=>[N+h+1, Math.exp(v-1.2816*SD[h])])];
        const hi = [last, ...FB.map((v,h)=>[N+h+1, Math.exp(v+1.2816*SD[h])])];
        return DL.C.lines({xmin:1, xmax:N+H, ymin:34, ymax:60, xl:'mês', yl:'depósitos à vista (R$ bi)', yt:[35,40,45,50,55,60], xt:[1,12,24,36,48,60,72,84], tf:v=>'R$ '+api.nf(v,1)+' bi',
          series:[{name:'histórico (simulado)', pts:hist, col:DL.SER[0], w:1.8},{name:'Selic 10,5% (base)', pts:base, col:DL.SER[2], w:2.4},{name:'Selic sobe a 13,75%', pts:alta, col:DL.SER[1], w:2.4}],
          bands:[{lo, hi, col:DL.SER[2]}], marks:[{x:N, label:'hoje'}], dur:2600})(api);
      }},
    {name:'Pesos ψ', prov:'calc', note:'Efeito de um choque de hoje sobre o log do saldo h meses depois (pesos ψ do modelo airline). Como há duas raízes unitárias, o choque não some: fica 0,6 no ano e volta a crescer a cada aniversário (1, 1,24, …).',
      fn: api => DL.C.bars({cats:PSI.map((_,j)=>String(j)), series:[{name:'ψ', vals:PSI}], horiz:false, dec:2, min:0, max:1.4, xl:'meses após o choque', catHead:'h', cb:30})(api)}
  ],
  cards:{
    oque:'ARIMA sazonal multiplicativo, (p,d,q)×(P,D,Q)<sub>s</sub>, aplicado ao erro de uma regressão em variáveis exógenas: y<sub>t</sub> = βx<sub>t</sub> + n<sub>t</sub>, com n<sub>t</sub> SARIMA. Estimado por máxima verossimilhança via filtro de Kalman.',
    intuicao:'Primeiro se tira o que é previsível pelo calendário e pela tendência; o que sobra tem memória curta. A Selic entra por fora, como um botão que desloca a previsão inteira.',
    quando:'Séries mensais ou diárias com calendário forte: depósitos, saques, volume de cartões, liquidez, energia. Ideal para cenários e testes de estresse em que a exógena é dada.',
    limite:'Linear no log e com efeito de x constante no tempo; a previsão da exógena precisa vir de fora. Um único período sazonal (para vários, use TBATS ou Fourier) e choques persistentes alargam muito a banda.',
    custo:'Poucos parâmetros (aqui 4), mas o vetor de estado cresce com s: 27 componentes no airline mensal. Kalman O(T·m²) por avaliação da verossimilhança.'
  },
  refs:[
    {k:'paper', t:'Box, G. E. P.; Jenkins, G. M. (1970). Time Series Analysis: Forecasting and Control. San Francisco: Holden-Day (modelos sazonais multiplicativos, série airline).'},
    {k:'soft', t:'statsmodels — SARIMAX: seasonal AutoRegressive Integrated Moving Average with eXogenous regressors (documentação).', u:'https://www.statsmodels.org/stable/generated/statsmodels.tsa.statespace.sarimax.SARIMAX.html'},
    {k:'read', t:'Durbin, J.; Koopman, S. J. (2012). Time Series Analysis by State Space Methods, 2ª ed. Oxford University Press.'},
    {k:'read', t:'Hyndman, R. J.; Athanasopoulos, G. (2021). Forecasting: Principles and Practice, 3ª ed. — Dynamic regression models. OTexts.', u:'https://otexts.com/fpp3/dynamic.html'}
  ],
  books:[]
});
})();
