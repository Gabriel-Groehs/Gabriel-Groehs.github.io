/* WLS (mínimos quadrados ponderados) — Aitken (1935). Inadimplência média por agência com tamanhos muito diferentes.
   Dados do diagrama: 8 agências ilustrativas; β̂ OLS e WLS calculados exatamente (numpy) e conferidos. */
(function(){
const nf = (v,d)=> (v<0?'−':'')+Math.abs(v).toFixed(d).replace('.',',');
const MX = (D,x,y,V,o) => {
  const cw = o.cw||44, ch = o.ch||20, W = V[0].length*cw, H = V.length*ch, fs = o.fs||10.5;
  let r = '';
  V.forEach((row,i)=>row.forEach((v,j)=>{
    const op = o.op ? o.op(v,i,j) : .16;
    r += `<rect class="gc" x="${x+j*cw+1}" y="${y+i*ch+1}" width="${cw-2}" height="${ch-2}" rx="2.5" fill="var(--bc)" fill-opacity="${op.toFixed(2)}"/>`;
    const t = typeof v==='string' ? v : (o.fmt ? o.fmt(v,i,j) : nf(v, o.d!=null?o.d:2));
    r += `<text class="tm" x="${x+j*cw+cw/2}" y="${(y+i*ch+ch/2+3.8).toFixed(1)}" text-anchor="middle" style="font-size:${fs}px">${t}</text>`;
  }));
  r += `<path class="brc" d="M${x-3} ${y-2} h-4 v${H+4} h4 M${x+W+3} ${y-2} h4 v${H+4} h-4"/>`;
  return `<g class="grd lbl" ${D.dat(o)}>${r}</g>`;
};
const LN = (D,d,o) => `<g class="lbl" ${D.dat(o,[])}><path class="brc" d="${d}"${o.dash?' stroke-dasharray="3 3"':''}/></g>`;

/* 8 agências: participação de consignado (%), nº de contratos, inadimplência média (%) */
const XA = [8,15,22,30,38,46,55,64], NA = [60,1800,150,900,45,2400,320,70], YA = [2.8,4.7,1.5,4.1,6.2,2.6,2.6,2.0];
const P = XA.map(x=>(5.5-.06*x)/100), SD = P.map((p,i)=>Math.sqrt(p*(1-p)/NA[i])*100);
const WN = NA.map(n=>n/(NA.reduce((a,b)=>a+b,0)/8)), WMAX = Math.max(...WN);
const BO = [3.903,-0.01699], BW = [5.405,-0.05741];
const EW = YA.map((y,i)=>y-(BW[0]+BW[1]*XA[i]));

DL.model({
  id:'wls', name:'WLS', full:'Mínimos quadrados ponderados (weighted least squares)', year:1935,
  authors:'Alexander C. Aitken', venue:'Proceedings of the Royal Society of Edinburgh 55',
  fam:'eco', tipo:'sup', apps:['tab'],
  summary:'Quando algumas observações são muito mais ruidosas que outras, cada uma recebe peso inverso à sua variância. Médias de agências grandes valem mais que as de agências pequenas, e o estimador volta a ser o mais preciso.',
  diaTitle:'variância desigual, matriz de pesos, transformação √W e FGLS',
  vb:'0 0 960 540',
  legend:['op','edge'],
  diagram: D => {
    const sb = D.sb;
    const X = x => 54 + x*208/70, Y = v => 250 - Math.max(0,Math.min(8,v))*23.75;
    const bars = XA.map((x,i)=>{ const a = Y(YA[i]-2*SD[i]), b = Y(YA[i]+2*SD[i]), px = X(x).toFixed(1); return `M${px} ${a.toFixed(1)} V${b.toFixed(1)} M${(X(x)-3).toFixed(1)} ${a.toFixed(1)} h6 M${(X(x)-3).toFixed(1)} ${b.toFixed(1)} h6`; }).join(' ');
    const dots = XA.map((x,i)=>`<circle cx="${X(x).toFixed(1)}" cy="${Y(YA[i]).toFixed(1)}" r="${(2.6+5.4*Math.sqrt(NA[i]/2400)).toFixed(1)}" fill="var(--bc)" fill-opacity=".85"/>`).join('');
    const line = b => `M${X(0)} ${Y(b[0]).toFixed(1)} L${X(70).toFixed(1)} ${Y(b[0]+70*b[1]).toFixed(1)}`;
    /* diagnóstico: resíduos × log n, funil ±2σ(n) */
    const LX = n => 540 + (Math.log10(n)-1.5)*100, EY = e => 430 - Math.max(-6,Math.min(6,e))*12.5, sg = n => 17.86/Math.sqrt(n);
    const ns = Array.from({length:41},(_,k)=>Math.pow(10,1.5+k*.05));
    const up = 'M'+ns.map(n=>`${LX(n).toFixed(1)} ${EY(2*sg(n)).toFixed(1)}`).join(' L'), dn = 'M'+ns.map(n=>`${LX(n).toFixed(1)} ${EY(-2*sg(n)).toFixed(1)}`).join(' L');
    const rdots = NA.map((n,i)=>`<circle cx="${LX(n).toFixed(1)}" cy="${EY(EW[i]).toFixed(1)}" r="4" fill="var(--bc)" fill-opacity=".9"/>`).join('');
    return `
    ${D.plate({x:14,y:24,w:296,h:266,label:'AGÊNCIAS · VARIÂNCIA DESIGUAL',s:0,n:0})}
    ${D.edge([[50,252],[270,252]],{s:0,n:0,hot:[],flow:false})}
    ${D.edge([[50,252],[50,52]],{s:0,n:0,hot:[],flow:false})}
    ${D.txt(54,266,'0',{c:'tm',s:0,n:0,size:10})}${D.txt(158,266,'35',{c:'tm',s:0,n:0,size:10})}${D.txt(262,266,'70',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(45,254,'0',{c:'tm',a:'end',s:0,n:0,size:10})}${D.txt(45,159,'4',{c:'tm',a:'end',s:0,n:0,size:10})}${D.txt(45,64,'8',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(158,283,'consignado na carteira (%)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(58,50,'inadimplência (%)',{c:'t2',a:'start',s:0,n:0,size:10.5})}
    ${LN(D,bars,{s:0,n:0,hot:[0]})}
    <g ${D.dat({s:0,n:0})}>${dots}</g>
    ${D.txt(296,78,'barra = ±2σᵢ',{c:'tm',a:'end',s:0,n:0,hot:[0],size:10.5})}
    ${D.curve(line(BO),{s:4,n:4,c:'dash',w:2.2})}
    ${D.curve(line(BW),{s:4,n:4,w:2.6})}
    ${D.txt(268,190,'OLS',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}${D.txt(268,222,'WLS',{c:'tmb',a:'start',s:4,n:4,hot:[4]})}

    ${D.plate({x:330,y:24,w:300,h:266,label:'MATRIZ DE PESOS W',s:1,n:1})}
    ${D.grid({x:346,y:62,rows:8,cols:8,cell:22,gap:2,s:1,n:1,vals:(i,j)=>i===j?.12+.88*WN[i]/WMAX:0})}
    ${D.txt(591,52,sb('n','i'),{c:'tx',s:1,n:1,size:15})}
    ${MX(D,566,62,NA.map(n=>[n.toLocaleString('pt-BR')]),{cw:50,ch:24,s:1,n:1,op:(v,i)=>.08+.5*WN[i]/WMAX})}
    ${D.txt(441,274,'W = diag(w₁, …, w₈)',{c:'tx',s:1,n:1,hot:[1],size:14})}
    ${D.txt(591,274,sb('w','i')+' ∝ '+sb('n','i'),{c:'tx',s:1,n:1,hot:[1],size:14})}

    ${D.plate({x:650,y:24,w:296,h:266,label:'TRANSFORMAÇÃO √W',s:2,n:2})}
    ${D.txt(689,60,'X',{c:'tx',s:2,n:2,size:15})}
    ${D.grid({x:668,y:70,rows:8,cols:2,cell:20,gap:2,s:2,n:2,vals:(i,j)=>j===0?.35:.1+.8*XA[i]/64})}
    ${D.edge([[714,157],[730,157]],{s:2,n:2,flow:false})}
    ${D.box({x:732,y:142,w:46,h:30,t:'√W',s:2,n:2,badge:false,fs:13})}
    ${D.edge([[778,157],[794,157]],{s:2,n:2,flow:false})}
    ${D.txt(819,60,'X̃',{c:'tx',s:2,n:2,size:15})}
    ${D.grid({x:798,y:70,rows:8,cols:2,cell:20,gap:2,s:2,n:2,vals:(i,j)=>(j===0?.8:.1+.8*XA[i]/64)*Math.sqrt(WN[i]/WMAX)})}
    ${D.txt(872,60,'ỹ',{c:'tx',s:2,n:2,size:15})}
    ${D.grid({x:862,y:70,rows:8,cols:1,cell:20,gap:2,s:2,n:2,vals:i=>(.2+.8*YA[i]/6.2)*Math.sqrt(WN[i]/WMAX)})}
    ${D.txt(798,264,'linhas de agências pequenas encolhem',{c:'t2',s:2,n:2,size:11})}
    ${D.txt(798,282,'OLS em (X̃, ỹ)  ≡  WLS',{c:'tx',s:2,n:2,hot:[2],size:14})}

    ${D.plate({x:14,y:310,w:466,h:216,label:'SOLUÇÃO PONDERADA',s:3,n:3})}
    ${D.txt(106,356,'(XᵀWX)⁻¹',{c:'tx',s:3,n:3,size:15})}${D.txt(240,356,'XᵀWy',{c:'tx',s:3,n:3,size:15})}
    ${D.txt(338,356,sb('β̂','WLS'),{c:'tx',s:3,n:3,hot:[3],size:15})}${D.txt(428,356,sb('β̂','OLS'),{c:'tx',s:3,n:3,size:15})}
    ${MX(D,40,368,[['0,754','−0,0188'],['−0,0188','0,000563']],{cw:66,ch:24,s:3,n:3,op:(v,i,j)=>i===j?.32:.12})}
    ${D.op({x:190,y:392,r:11,t:'×',s:3,n:3})}
    ${MX(D,210,368,[['27,90'],['830,3']],{cw:60,ch:24,s:3,n:3,op:()=>.2})}
    ${D.txt(290,397,'=',{c:'t1',s:3,n:3,size:16})}
    ${MX(D,306,368,[['5,41'],['−0,0574']],{cw:64,ch:24,fs:11.5,s:3,n:3,op:()=>.4})}
    ${MX(D,396,368,[['3,90'],['−0,0170']],{cw:64,ch:24,s:3,n:3,op:()=>.07})}
    ${D.txt(34,446,'verdadeiro: (5,50; −0,060) · pesos wᵢ = nᵢ / n̄',{c:'tm',a:'start',s:3,n:3,hot:[3]})}
    ${D.txt(34,470,'intercepto e inclinação (p.p. por ponto de consignado)',{c:'t2',a:'start',s:3,n:3})}
    ${D.txt(34,496,'com σᵢ² conhecidos, WLS = máxima verossimilhança',{c:'t2',a:'start',s:3,n:3})}

    ${D.plate({x:500,y:310,w:446,h:216,label:'DIAGNÓSTICO E PESOS ESTIMADOS (FGLS)',s:5,n:5})}
    ${D.edge([[536,508],[748,508]],{s:5,n:5,hot:[],flow:false})}
    ${D.edge([[536,508],[536,344]],{s:5,n:5,hot:[],flow:false})}
    ${LN(D,'M540 430 H744',{s:5,n:5,hot:[],dash:true})}
    ${D.curve(up,{s:5,n:5,c:'dash',w:1.6})}${D.curve(dn,{s:5,n:5,c:'dash',w:1.6})}
    <g ${D.dat({s:5,n:5})}>${rdots}</g>
    ${D.txt(544,352,sb('e','i'),{c:'tx',a:'start',s:5,n:5,size:14})}
    ${D.txt(744,522,sb('n','i')+' (escala log)',{c:'t2',a:'end',s:5,n:5,size:10.5})}
    ${D.txt(700,398,'±2σ(n)',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(766,366,'1º OLS → resíduos',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(766,394,sb('σ̂','i')+'² = '+sb('p̂','i')+'(1 − '+sb('p̂','i')+')/'+sb('n','i'),{c:'tx',a:'start',s:5,n:5,hot:[5],size:13.5})}
    ${D.txt(766,422,sb('ŵ','i')+' = 1/'+sb('σ̂','i')+'²',{c:'tx',a:'start',s:5,n:5,hot:[5],size:13.5})}
    ${D.txt(766,450,'WLS com ŵ; repetir',{c:'t2',a:'start',s:5,n:5,hot:[5]})}
    ${D.txt(766,486,'funil ⇒ heterocedástico',{c:'t2',a:'start',s:5,n:5,size:11})}
    ${D.txt(766,504,'(Breusch–Pagan, White)',{c:'t2',a:'start',s:5,n:5,size:11})}
    `;
  },
  steps:[
    {t:'Variância desigual', d:'$\\mathrm{Var}(\\varepsilon_i)=\\sigma_i^2$', cap:'Cada ponto é a inadimplência média de uma agência; as que têm poucos contratos produzem médias muito mais ruidosas (barras de ±2σ). O erro é heterocedástico: sua variância muda de agência para agência.',
      ex:'\\sigma_i=\\sqrt{p(1-p)/n_i}:\\;2{,}6\\;(n=45)\\text{ vs }0{,}33\\;(n=2400)'},
    {t:'Pesos', d:'$w_i=1/\\sigma_i^2$', cap:'Mínimos quadrados ponderados (weighted least squares) dão a cada observação peso inverso à sua variância. Para médias de agência, σᵢ² é proporcional a 1/nᵢ: o peso cresce com o número de contratos.',
      ex:'w_{2400}/w_{45}=2400/45\\approx53'},
    {t:'Transformação', d:'$\\tilde X=W^{1/2}X$', cap:'Multiplicar cada linha por √wᵢ deixa o erro transformado homocedástico, com variância 1. Rodar OLS nos dados transformados (X̃, ỹ) é exatamente o WLS.',
      ex:'\\mathrm{Var}(\\sqrt{w_i}\\,\\varepsilon_i)=w_i\\,\\sigma_i^2=1'},
    {t:'Solução', d:'$(X^\\top WX)^{-1}X^\\top Wy$', cap:'As equações normais ganham W no meio: XᵀWXβ = XᵀWy. Com as 8 agências, a inclinação ponderada é −0,057 p.p. por ponto de consignado, perto do valor verdadeiro de −0,060.',
      ex:'\\hat\\beta_{WLS}=(5{,}41;\\;-0{,}0574),\\;\\;\\hat\\beta_{OLS}=(3{,}90;\\;-0{,}017)'},
    {t:'OLS × WLS', d:'Aitken: BLUE', cap:'O OLS continua não viesado, mas se deixa puxar pelas agências pequenas e ruidosas e erra bastante nesta amostra. Pelo teorema de Aitken, com os pesos corretos o WLS é o melhor estimador linear não viesado.',
      ex:'\\mathrm{dp}(\\hat\\beta_1):\\;0{,}034\\;(\\text{OLS})\\to0{,}016\\;(\\text{WLS})'},
    {t:'Pesos estimados', d:'FGLS', cap:'Na prática σᵢ² é estimado: um primeiro OLS gera resíduos, o funil confirma a heterocedasticidade e σ̂ᵢ² = p̂ᵢ(1 − p̂ᵢ)/nᵢ define os pesos. É o WLS factível (FGLS), que pode ser iterado até convergir.',
      ex:'\\hat w_i=n_i/[\\hat p_i(1-\\hat p_i)]'}
  ],
  fm:[
    {n:0, tex:'y_i=x_i^{\\top}\\beta+\\varepsilon_i,\\quad \\mathrm{Var}(\\varepsilon_i)=\\sigma_i^2', lbl:'modelo com erros heterocedásticos'},
    {n:1, tex:'\\min_{\\beta}\\sum_i w_i\\,(y_i-x_i^{\\top}\\beta)^2,\\quad w_i=1/\\sigma_i^2', lbl:'soma ponderada dos quadrados dos resíduos'},
    {n:2, tex:'\\tilde y=W^{1/2}y,\\quad \\tilde X=W^{1/2}X', lbl:'transformação que torna o erro homocedástico'},
    {n:3, tex:'\\hat\\beta_{WLS}=(X^{\\top}WX)^{-1}X^{\\top}Wy', lbl:'equações normais ponderadas'},
    {n:4, tex:'\\mathrm{Var}(\\hat\\beta_{WLS})=(X^{\\top}WX)^{-1}\\preceq\\mathrm{Var}(\\hat\\beta_{OLS})', lbl:'Aitken (1935): BLUE com W = Σ⁻¹'},
    {n:5, tex:'\\hat\\sigma_i^2=\\hat p_i(1-\\hat p_i)/n_i,\\quad \\hat w_i=1/\\hat\\sigma_i^2', lbl:'pesos estimados: WLS factível (FGLS)'}
  ],
  charts:[
    {name:'Precisão da inclinação', prov:'calc', note:'Distribuição exata (erros normais) da inclinação estimada para as 8 agências do diagrama: os dois estimadores são centrados no valor verdadeiro, mas o desvio-padrão cai de 0,034 (OLS) para 0,016 (WLS). Mesmos dados, menos incerteza: o ganho vem só dos pesos.',
      fn: api => {
        const n = XA.length, s2 = SD.map(s=>s*s);
        const inv2 = M => { const d = M[0][0]*M[1][1]-M[0][1]*M[1][0]; return [[M[1][1]/d,-M[0][1]/d],[-M[1][0]/d,M[0][0]/d]]; };
        const xtx = (w) => { const M = [[0,0],[0,0]]; for (let i=0;i<n;i++){ const x = [1,XA[i]]; for (let a=0;a<2;a++) for (let b=0;b<2;b++) M[a][b] += w[i]*x[a]*x[b]; } return M; };
        const A = inv2(xtx(XA.map(()=>1))), B = xtx(s2);
        const AB = [[A[0][0]*B[0][0]+A[0][1]*B[1][0], A[0][0]*B[0][1]+A[0][1]*B[1][1]],[A[1][0]*B[0][0]+A[1][1]*B[1][0], A[1][0]*B[0][1]+A[1][1]*B[1][1]]];
        const Vo = AB[1][0]*A[0][1]+AB[1][1]*A[1][1];
        const Vw = inv2(xtx(s2.map(v=>1/v)))[1][1];
        const g = (b, sd) => Math.exp(-.5*((b+.06)/sd)**2)/(sd*Math.sqrt(2*Math.PI));
        const bs = Array.from({length:241},(_,k)=>-.18+k*.001);
        return DL.C.lines({xmin:-.18, xmax:.06, ymin:0, ymax:27, xl:'inclinação estimada (p.p. por ponto de consignado)', yl:'densidade', xt:[-.15,-.1,-.05,0,.05], yt:[0,5,10,15,20,25],
          xf:v=>api.nf(v,2), yf:v=>api.nf(v,0), tf:v=>api.nf(v,2),
          series:[{name:`OLS · dp ${api.nf(Math.sqrt(Vo),3)}`, pts:bs.map(b=>[b, g(b, Math.sqrt(Vo))]), col:DL.SER[1], area:true},
                  {name:`WLS · dp ${api.nf(Math.sqrt(Vw),3)}`, pts:bs.map(b=>[b, g(b, Math.sqrt(Vw))]), col:DL.SER[0], area:true}],
          marks:[{x:-.06, label:'verdadeiro'},{x:BO[1], label:'OLS amostra'}], dur:2200})(api);
      }}
  ],
  cards:{
    oque:'OLS com uma ponderação: minimiza Σ wᵢ eᵢ² com wᵢ = 1/σᵢ², o que equivale a rodar OLS depois de multiplicar cada linha por √wᵢ.',
    intuicao:'Nem toda observação merece o mesmo voto: a média de uma agência com 2.400 contratos é muito mais confiável que a de uma com 45, e o WLS conta os votos pela confiabilidade.',
    quando:'Dados agregados (médias por agência, safra ou segmento com tamanhos diferentes), variância proporcional a exposição ou saldo, modelos de LGD e de taxa por segmento.',
    limite:'Pesos errados podem piorar o estimador; se a variância depende de quantidades estimadas, use FGLS e erros-padrão robustos (White). Não corrige viés de especificação.',
    custo:'O mesmo do OLS, O(n·k²), mais o cálculo dos pesos; o FGLS iterado repete o ajuste algumas vezes.'
  },
  refs:[
    {k:'paper', t:'Aitken, A. C. (1935). On least squares and linear combination of observations. Proceedings of the Royal Society of Edinburgh, 55, 42–48.', u:'https://doi.org/10.1017/S0370164600014346'},
    {k:'paper', t:'Breusch, T. S.; Pagan, A. R. (1979). A simple test for heteroscedasticity and random coefficient variation. Econometrica, 47(5), 1287–1294.', u:'https://doi.org/10.2307/1911963'},
    {k:'paper', t:'White, H. (1980). A heteroskedasticity-consistent covariance matrix estimator and a direct test for heteroskedasticity. Econometrica, 48(4), 817–838.', u:'https://doi.org/10.2307/1912934'},
    {k:'read', t:'Wooldridge, J. M. (2019). Introductory Econometrics: A Modern Approach, 7. ed., cap. 8 (heteroscedasticidade). Boston: Cengage.'}
  ],
  books:[]
});
})();
