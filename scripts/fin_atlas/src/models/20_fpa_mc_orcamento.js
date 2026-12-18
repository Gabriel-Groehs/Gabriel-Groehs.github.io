/* Monte Carlo do orçamento — Metropolis & Ulam (1949), "The Monte Carlo Method", JASA.
   Exemplo bancário (cooperativa): margem após risco M = V·(s − PD·LGD), R$ mi, com volume V, spread s e PD aleatórios e correlacionados.
   Orçado: 1.000 × (8,00% − 3,00% × 45%) = 66,50. Todas as contas saem de run(): PRNG com semente fixa (mulberry32), 10.000 sorteios.
   Correlações: ρ(V,s) = +0,2; ρ(V,PD) = −0,5 (recessão: volume cai, PD sobe); ρ(s,PD) = +0,3. */
(function(){
/* ---------- modelo de cálculo ---------- */
const P = {muV:1000, sdV:80, muS:.08, sdS:.005, muPD:.03, sdLn:.30, lgd:.45, rVS:.2, rVP:-.5, rSP:.3, N:10000, seed:20240617};
const ORC = P.muV*(P.muS-P.muPD*P.lgd);
function mulberry32(a){ return ()=>{ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1|a); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; }; }
const Z = new Float64Array(P.N*3);
(function(){ const r = mulberry32(P.seed); for (let i=0;i<P.N*3;i++){ const u = r()+1e-12, v = r(); Z[i] = Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); } })();
const chol = (a,b,c)=>{ const l22 = Math.sqrt(1-a*a), l32 = (c-a*b)/l22; return [[1,0,0],[a,l22,0],[b,l32,Math.sqrt(1-b*b-l32*l32)]]; };
const L = chol(P.rVS, P.rVP, P.rSP);
const R = [[1,P.rVS,P.rVP],[P.rVS,1,P.rSP],[P.rVP,P.rSP,1]];
/* mask: quais drivers variam; corr: usa L ou z independentes; n: usa só os n primeiros sorteios */
function sim(o){
  o = Object.assign({mask:[1,1,1], corr:true, n:P.N}, o||{});
  const M = new Float64Array(o.n), draws = [];
  for (let i=0;i<o.n;i++){
    const z0 = Z[3*i], z1 = Z[3*i+1], z2 = Z[3*i+2];
    const e = o.corr ? [z0, L[1][0]*z0+L[1][1]*z1, L[2][0]*z0+L[2][1]*z1+L[2][2]*z2] : [z0,z1,z2];
    const V = o.mask[0] ? P.muV+P.sdV*e[0] : P.muV, s = o.mask[1] ? P.muS+P.sdS*e[1] : P.muS;
    const pd = o.mask[2] ? P.muPD*Math.exp(P.sdLn*e[2]-P.sdLn*P.sdLn/2) : P.muPD;
    M[i] = V*(s-pd*P.lgd); if (i<160) draws.push([V,s,pd]);
  }
  const srt = Float64Array.from(M).sort(), mean = M.reduce((a,b)=>a+b,0)/o.n;
  const sd = Math.sqrt(M.reduce((a,b)=>a+(b-mean)*(b-mean),0)/(o.n-1));
  const p5 = srt[Math.round(.05*o.n)-1], miss = M.reduce((a,b)=>a+(b<ORC?1:0),0)/o.n;
  return {M, mean, sd, p5, miss, draws};
}
const BASE = sim();
const IND = sim({corr:false}), ONLY = [0,1,2].map(i=>sim({mask:[i==0?1:0,i==1?1:0,i==2?1:0], corr:false}));
const NS = [100,250,500,1000,2500,5000,10000], CONV = NS.map(n=>sim({n}));
const BW = 3, B0 = 27, NB = 26, H = new Array(NB).fill(0);
BASE.M.forEach(v=>{ H[Math.max(0,Math.min(NB-1,Math.floor((v-B0)/BW)))]++; });
const MAR = ORC-BASE.p5;
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const sg = (v,d=1)=>(v<0?'−':'+')+nf(Math.abs(v),d);
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const pc = (v,d=1)=>nf(v*100,d)+' %';

DL.model({
  id:'mc_orcamento', name:'Monte Carlo do orçamento', full:'Simulação de Monte Carlo do orçamento: distribuição da margem após risco', year:1949,
  authors:'Nicholas Metropolis & Stanislaw Ulam', venue:'Journal of the American Statistical Association',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`Troca o orçamento de um número por uma distribuição: sorteia volume, spread e PD correlacionados e mostra que a meta de ${nf(ORC)} é um cara ou coroa (falha em ${pc(BASE.miss,0)} dos cenários) e que o pior 5 % começa em ${nf(BASE.p5)}.`,
  diaTitle:'3 drivers correlacionados · 10.000 sorteios · distribuição da margem após risco',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const Ts = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const ln = (x1,y1,x2,y2,n,o)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${(o&&o.col)||'#9aa7b5'}"${o&&o.dash?` stroke-dasharray="${o.dash}"`:''}${o&&o.w?` stroke-width="${o.w}"`:''} ${D.dat({s:(o&&o.s!=null)?o.s:n,n,hot:(o&&o.hot)||[]})}/>`;
    let g = '';
    /* ---------- 1. drivers ---------- */
    g += D.plate({x:18,y:30,w:402,h:250,label:'1 · DRIVERS ALEATÓRIOS DO ORÇAMENTO',tw:268,s:0,n:0});
    const rows = [['Volume médio V','N(1.000; 80)','orçado 1.000 R$ mi · σ 8 %',0],['Spread s','N(8,00 %; 0,50 p.p.)','orçado 8,00 % a.a. (líquido de funding)',1],['PD em 12 meses','lognormal, média 3,00 %','σ do log 0,30 · cauda à direita',2]];
    rows.forEach(([a,b,c,k],i)=>{
      const y0 = 50+i*62, xa = 262, xb = 404, base = y0+48, hh = 38;
      g += Ts(34,y0+18,a,0,{c:'t1',size:11.5,hot:[0]}) + Ts(34,y0+34,b,0,{size:10.5}) + Ts(34,y0+48,c,0,{c:'t2',size:10});
      const pts = [], zs = [];
      for (let j=0;j<=40;j++){ const z = -3.2+6.4*j/40; zs.push(z); }
      let ymax = 0; const dd = zs.map(z=>{ const y = k==2 ? Math.exp(-z*z/2)/(P.muPD*Math.exp(P.sdLn*z-P.sdLn*P.sdLn/2)) : Math.exp(-z*z/2); ymax = Math.max(ymax,y); return [z,y]; });
      const xs = dd.map(([z])=>k==2 ? P.muPD*Math.exp(P.sdLn*z-P.sdLn*P.sdLn/2) : z);
      const x0v = Math.min(...xs), x1v = Math.max(...xs);
      dd.forEach(([z,y],j)=>{ pts.push(`${(xa+(xs[j]-x0v)/(x1v-x0v)*(xb-xa)).toFixed(1)} ${(base-y/ymax*hh).toFixed(1)}`); });
      g += ln(xa,base,xb,base,0,{s:0});
      g += D.curve('M'+pts.join(' L'),{s:0,n:0,hot:[0],col:DL.hue(0),w:2});
      const mx = k==2 ? xa+(P.muPD-x0v)/(x1v-x0v)*(xb-xa) : (xa+xb)/2;
      g += ln(mx,base-hh-2,mx,base,0,{s:0,dash:'3 3'});
      g += T(mx,base+11,k==0?'1.000':k==1?'8,00 %':'3,00 %',0,{c:'t2',size:10,hot:[]});
    });
    g += Ts(34,262,'LGD fixa 45 % · EAD = volume · PDD = V · PD · LGD',0,{size:10.5});
    g += B(18,30,0);
    /* ---------- 2. correlação e Cholesky ---------- */
    g += D.edge([[420,155],[438,155]],{s:1,n:1,flow:false});
    g += D.plate({x:438,y:30,w:250,h:250,label:'2 · CORRELAÇÃO',tw:122,s:1,n:1});
    const nm = ['V','s','PD'];
    g += Ts(452,70,'matriz R',1,{c:'tmb'});
    nm.forEach((t,i)=>{ g += T(488+i*31,92,t,1,{c:'t2',size:10.5,hot:[]}) + D.txt(468,115+i*31,t,{c:'t2',a:'end',s:1,n:1,size:10.5,hot:[]}); });
    g += D.grid({x:474,y:98,rows:3,cols:3,cell:28,gap:3,s:1,n:1,badge:false,vals:(i,j)=>Math.abs(R[i][j]),nums:true,fmt:(v,i,j)=>nf(R[i][j],2),frame:false});
    g += D.edge([[566,142],[582,142]],{s:1,n:1,flow:false});
    g += D.plate({x:584,y:64,w:98,h:142,label:'L = chol(R)',tw:88,s:1,n:1,dash:true,rx:8});
    g += D.grid({x:592,y:98,rows:3,cols:3,cell:26,gap:3,s:1,n:1,badge:false,vals:(i,j)=>j>i?0:Math.abs(L[i][j]),nums:true,fmt:(v,i,j)=>j>i?'':nf(L[i][j],2),frame:false});
    g += T(633,194,'L Lᵀ = R',1,{c:'t2',size:10});
    g += Ts(452,224,'ρ(V,PD) = −0,50: na recessão o',1,{size:10.5});
    g += Ts(452,238,'volume cai e a PD sobe; os dois',1,{size:10.5});
    g += Ts(452,252,'derrubam a margem.',1,{size:10.5});
    g += Ts(452,270,'ρ(V,s) = +0,20 · ρ(s,PD) = +0,30',1,{c:'t2',size:10});
    g += B(438,30,1);
    /* ---------- 3. sorteio ---------- */
    g += D.edge([[688,155],[708,155]],{s:2,n:2,flow:false});
    g += D.plate({x:708,y:30,w:234,h:250,label:'3 · SORTEIO (V, PD)',tw:150,s:2,n:2});
    const sx = v=>726+(v-740)/(1260-740)*196, sy = v=>196-(v-.005)/(.075-.005)*128;
    g += ln(722,196,930,196,2,{s:2}) + ln(722,196,722,58,2,{s:2});
    g += ln(sx(P.muV),60,sx(P.muV),196,2,{s:2,dash:'3 3'}) + ln(722,sy(P.muPD),930,sy(P.muPD),2,{s:2,dash:'3 3'});
    BASE.draws.forEach(([V,s,pd],i)=>{ const x = Math.max(726,Math.min(924,sx(V))), y = Math.max(62,Math.min(194,sy(pd))); g += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="var(--bc)" fill-opacity=".55" ${D.dat({s:2,n:2,hot:[2]})}/>`; });
    g += T(826,210,'volume V (R$ mi)',2,{c:'t2',size:10}) + Ts(728,70,'PD ↑',2,{c:'t2',size:10});
    g += T(826,232,'x = μ + σ · (L z),  z ~ N(0, I)',2,{size:10.5});
    g += T(826,250,`${nf(P.N,0)} sorteios · semente fixa`,2,{size:10.5});
    g += T(826,268,'160 pontos no gráfico · ρ(V, PD) < 0',2,{c:'t2',size:10});
    g += B(708,30,2);
    /* ---------- 4. margem ---------- */
    g += D.plate({x:18,y:322,w:300,h:206,label:'4 · MARGEM APÓS RISCO',tw:182,s:3,n:3});
    g += D.edge([[220,280],[220,322]],{s:3,n:3,dash:true,flow:false});
    g += D.box({x:30,y:344,w:120,h:40,t:'V · s',sub:'margem financeira (NII)',s:3,n:3,badge:false,fs:13,fs2:10});
    g += D.op({x:160,y:364,r:11,t:'−',s:3,n:3,fs:15});
    g += D.box({x:170,y:344,w:136,h:40,t:'V · PD · LGD',sub:'PDD (perda esperada)',s:3,n:3,badge:false,fs:13,fs2:10});
    g += D.edge([[90,384],[90,402],[168,402],[168,414]],{s:3,n:3,flow:false});
    g += D.edge([[238,384],[238,402],[168,402]],{s:3,n:3,flow:false,noarrow:true});
    g += D.box({x:42,y:414,w:252,h:38,t:'M = V · (s − PD · LGD)',sub:'margem após risco, R$ mi',s:3,n:3,badge:false,fs:13,fs2:10});
    g += Ts(34,474,`orçado: 1.000 × (8,00 % − 1,35 %) = ${nf(ORC,2)}`,3,{size:10.5});
    g += Ts(34,490,`média simulada ${nf(BASE.mean,2)} · σ ${nf(BASE.sd,2)}`,3,{size:10.5});
    g += Ts(34,506,'a média fica no orçado; o risco está na dispersão',3,{c:'t2',size:10});
    g += B(18,322,3);
    /* ---------- 5. distribuição ---------- */
    g += D.edge([[318,420],[338,420]],{s:4,n:4,flow:false});
    g += D.plate({x:338,y:322,w:380,h:206,label:'5 · DISTRIBUIÇÃO DE M · 10.000 SORTEIOS',tw:306,s:4,n:4});
    const hx0 = 356, hw = 346, hy = 350, hh = 120, hmax = Math.max(...H), bx = v=>hx0+(v-B0)/(BW*NB)*hw;
    g += D.bars({x:hx0,y:hy,w:hw,h:hh,vals:H,max:hmax*1.05,gap:1,s:4,n:4,cols:(i)=>(B0+i*BW+BW/2)<BASE.p5?'#7a1030':'var(--bc)'});
    g += ln(hx0-2,hy+hh,hx0+hw+2,hy+hh,4,{s:4});
    [30,50,70,90].forEach(v=>{ g += T(bx(v),hy+hh+13,String(v),4,{c:'t2',size:10,hot:[]}); });
    g += T(hx0+hw/2,hy+hh+26,'margem após risco, R$ mi',4,{c:'t2',size:10,hot:[]});
    g += ln(bx(ORC),hy-6,bx(ORC),hy+hh,5,{s:5,dash:'4 3',col:'#15202c',hot:[5]}) + Ts(bx(ORC)+4,hy+2,`orçado ${nf(ORC)}`,5,{c:'tmb',size:10});
    g += ln(bx(BASE.p5),hy+30,bx(BASE.p5),hy+hh,5,{s:5,dash:'4 3',col:'#7a1030',hot:[5]}) + D.txt(bx(BASE.p5)-4,hy+42,`P5 ${nf(BASE.p5)}`,{c:'tmb',a:'end',s:5,n:5,hot:[5],size:10});
    g += B(338,322,4);
    /* ---------- 6. leitura e convergência ---------- */
    g += D.edge([[718,420],[738,420]],{s:5,n:5,flow:false});
    g += D.plate({x:738,y:322,w:204,h:206,label:'6 · LEITURA',tw:84,s:5,n:5});
    [[`P(M < orçado) = ${pc(BASE.miss)}`,5],[`P5 = ${nf(BASE.p5)}  ·  MaR ${nf(MAR)}`,5]].forEach(([t,n],i)=>{ g += Ts(752,350+i*16,t,n,{c:'tmb',size:10.5}); });
    g += Ts(752,382,`σ de M = ${nf(BASE.sd,2)}  ·  média ${nf(BASE.mean,2)}`,5,{size:10.5});
    g += D.plate({x:752,y:394,w:176,h:122,label:'convergência',tw:96,s:6,n:6,dash:true,rx:8});
    const cx = i=>766+i*(146/6), cy = v=>496-(v-.42)/(.62-.42)*72;
    [.45,.50,.55,.60].forEach(v=>{ g += ln(762,cy(v),922,cy(v),6,{s:6,col:'#d9e0e7'}) + D.txt(758,cy(v)+3.5,nf(v*100,0),{c:'t2',a:'end',s:6,n:6,size:9.5}); });
    g += D.curve('M'+CONV.map((c,i)=>`${cx(i).toFixed(1)} ${cy(c.miss).toFixed(1)}`).join(' L'),{s:6,n:6,hot:[6],col:DL.hue(6),w:2.2});
    CONV.forEach((c,i)=>{ g += `<circle cx="${cx(i).toFixed(1)}" cy="${cy(c.miss).toFixed(1)}" r="2.6" fill="${DL.hue(6)}" ${D.dat({s:6,n:6,hot:[6]})}/>`; });
    [0,3,6].forEach(i=>{ g += T(cx(i),508,nf(NS[i],0),6,{c:'t2',size:9.5,hot:[]}); });
    g += B(738,322,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:18,y:546,w:924,h:38,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="40" y="560" width="14" height="9" rx="2" fill="#7a1030" ${D.dat({s:0,n:0,hot:[]})}/>` + Ts(60,568,'sorteios com M abaixo do P5 (pior 5 %)',0,{c:'t2',size:10,hot:[]});
    g += ln(270,564,292,564,0,{s:0,dash:'4 3',col:'#15202c'}) + Ts(298,568,'meta orçada (66,5)',0,{c:'t2',size:10,hot:[]});
    g += `<circle cx="420" cy="564" r="2.6" fill="${DL.hue(6)}" ${D.dat({s:0,n:0,hot:[]})}/>` + Ts(428,568,'estimativa de P(M < orçado) com os n primeiros sorteios',0,{c:'t2',size:10,hot:[]});
    g += Ts(740,568,'MaR = orçado − P5 (margin at risk)',0,{c:'t2',size:10,hot:[]});
    return g;
  },
  steps:[
    {t:'Drivers aleatórios', d:'$V,\\;s,\\;PD$', cap:`O orçamento de uma Cooperativa traz um número só: <b>R$ ${nf(ORC)} mi</b> de margem após risco, com volume de R$ 1.000 mi, spread de 8,00 % e PD de 3,00 % (LGD 45 %). O Monte Carlo trata os três como <b>variáveis aleatórias</b>: volume e spread normais, PD lognormal (nunca negativa, com cauda longa à direita).`,
      sym:[['V','saldo médio da carteira, R$ mi'],['s','spread líquido de funding, % a.a.'],['PD','probabilidade de inadimplência em 12 meses'],['LGD','perda dado o default, fixa em 45 %']], ex:`V\\sim N(1\\,000;\\,80^2),\\;\\; s\\sim N(8{,}00\\%;\\,0{,}50^2),\\;\\; PD=3{,}00\\%\\cdot e^{0{,}30z-0{,}045}`},
    {t:'Correlação', d:'$R=LL^{\\top}$', cap:`Os drivers andam juntos. Com <b>ρ(V, PD) = −0,50</b> (na recessão o volume cai e a PD sobe), ρ(V, s) = +0,20 e ρ(s, PD) = +0,30, a matriz <b>R</b> é decomposta por Cholesky em <b>L</b> (triangular inferior, L Lᵀ = R). Ignorar a correlação subestima o risco: o desvio-padrão da margem iria de ${nf(BASE.sd,2)} para ${nf(IND.sd,2)}, e o P5 de ${nf(BASE.p5)} para ${nf(IND.p5)}.`,
      sym:[['R','matriz de correlação dos três drivers'],['L','fator de Cholesky, triangular inferior'],['\\rho_{V,PD}','−0,50: choques adversos juntos']], ex:`L_{31}=\\rho_{V,PD}=${tx(L[2][0],2)};\\;L_{22}=\\sqrt{1-0{,}20^2}=${tx(L[1][1],4)}`},
    {t:'Sorteio', d:'$x=\\mu+\\sigma\\,(Lz)$', cap:`Cada sorteio gera três normais independentes <b>z</b> com um PRNG de semente fixa (o resultado é reproduzível), multiplica por <b>L</b> para impor a correlação e converte cada uma na escala do driver. São <b>${nf(P.N,0)} cenários</b> de (V, s, PD); o gráfico mostra 160 deles em (V, PD): a nuvem inclina para baixo, como pede ρ = −0,50.`,
      sym:[['z','vetor de normais padrão independentes'],['\\varepsilon=Lz','normais correlacionadas'],['\\mu,\\sigma','média e desvio-padrão do driver']], ex:`V=1\\,000+80\\,\\varepsilon_1;\\;\\; s=8{,}00\\%+0{,}50\\%\\,\\varepsilon_2;\\;\\; PD=3{,}00\\%\\,e^{0{,}30\\varepsilon_3-0{,}045}`},
    {t:'Margem após risco', d:'$M=V(s-PD\\cdot LGD)$', cap:`Para cada cenário a margem após risco é a margem financeira menos a perda esperada: <b>M = V · (s − PD · LGD)</b>. No ponto orçado, 1.000 × (8,00 % − 1,35 %) = ${nf(ORC,2)}. A média dos ${nf(P.N,0)} cenários é ${nf(BASE.mean,2)}, <b>quase igual ao orçado</b>: o orçamento por ponto acerta o centro e esconde a dispersão.`,
      sym:[['V\\,s','margem financeira (NII)'],['V\\,PD\\,LGD','PDD esperada do cenário'],['M^{O}','margem orçada, com os drivers nos valores médios']], ex:`M^{O}=1\\,000\\,(8{,}00\\%-3{,}00\\%\\cdot45\\%)=${tx(ORC,2)};\\;\\;\\bar M=${tx(BASE.mean,2)}`},
    {t:'Distribuição', d:'$\\hat F(M)=\\tfrac1N\\sum\\mathbb 1[M_i\\le m]$', cap:`Os ${nf(P.N,0)} valores de M formam a <b>distribuição</b> da margem, em colunas de R$ 3 mi. Ela é quase simétrica em torno de ${nf(BASE.mean,1)}, mas larga: o desvio-padrão é <b>R$ ${nf(BASE.sd,2)} mi</b>, ${nf(BASE.sd/ORC*100,0)} % da margem orçada, e o pior cenário sorteado fica em ${nf(Math.min(...BASE.M),1)}.`,
      sym:[['M_i','margem do cenário i'],['\\hat F','distribuição empírica'],['\\sigma_M','desvio-padrão da margem']], ex:`\\sigma_M=\\sqrt{\\tfrac{1}{N-1}\\sum(M_i-\\bar M)^2}=${tx(BASE.sd,2)}`},
    {t:'P(falhar) e P5', d:'$P(M<M^O),\\;P_5$', cap:`Duas leituras para o comitê: a <b>probabilidade de não bater o orçado</b>, ${pc(BASE.miss)}, e o <b>percentil 5</b>, R$ ${nf(BASE.p5)} mi, o pior cenário dos 95 %. A diferença para o orçado é a <b>margem em risco (MaR) de R$ ${nf(MAR)} mi</b>: quanto do orçamento um banco deveria conseguir absorver sem recorrer a capital ou a corte de despesa.`,
      sym:[['P(M<M^{O})','fração dos cenários abaixo do orçado'],['P_5','percentil 5 da distribuição'],['MaR','margem em risco = M^{O}-P_5']], ex:`P(M<${tx(ORC)})=${tx(BASE.miss*100)}\\%;\\;\\; MaR=${tx(ORC)}-${tx(BASE.p5)}=${tx(MAR)}`},
    {t:'Convergência', d:'$\\varepsilon\\approx\\sqrt{p(1-p)/N}$', cap:`Quantos sorteios bastam? O erro padrão da probabilidade estimada cai com 1/√N: com 100 cenários a estimativa é ${pc(CONV[0].miss,0)}; com ${nf(P.N,0)}, ${pc(BASE.miss)}, com erro de cerca de ${nf(Math.sqrt(BASE.miss*(1-BASE.miss)/P.N)*100)} ponto percentual. Quadruplicar a precisão custa 16 vezes mais sorteios, e a semente fixa torna o relatório auditável.`,
      sym:[['N','número de cenários'],['p','probabilidade estimada'],['\\varepsilon','erro padrão da estimativa']], ex:`\\varepsilon=\\sqrt{${tx(BASE.miss,3)}\\,(1-${tx(BASE.miss,3)})/${tx(P.N,0)}}=${tx(Math.sqrt(BASE.miss*(1-BASE.miss)/P.N)*100)}\\text{ p.p.}`}
  ],
  fm:[
    {n:0, tex:'V\\sim N(\\mu_V,\\sigma_V^2),\\qquad s\\sim N(\\mu_s,\\sigma_s^2)', lbl:'volume e spread normais'},
    {n:0, tex:'PD=\\overline{PD}\\,e^{\\sigma z-\\sigma^2/2},\\qquad z\\sim N(0,1)', lbl:'PD lognormal com média igual à orçada'},
    {n:1, tex:'R=LL^{\\top},\\qquad \\varepsilon=Lz', lbl:'Cholesky: impõe a correlação aos sorteios', hot:[1,2]},
    {n:2, tex:'x_k=\\mu_k+\\sigma_k\\,\\varepsilon_k', lbl:'cada driver na sua escala'},
    {n:3, tex:'M=V\\,(s-PD\\cdot LGD)', lbl:'margem após risco do cenário'},
    {n:4, tex:'\\hat F(m)=\\frac1N\\sum_{i=1}^{N}\\mathbb 1[M_i\\le m]', lbl:'distribuição empírica'},
    {n:5, tex:'P(M<M^{O})=\\frac1N\\sum_i\\mathbb 1[M_i<M^{O}]', lbl:'probabilidade de não bater o orçado'},
    {n:5, tex:'MaR=M^{O}-P_5', lbl:'margem em risco: orçado menos o percentil 5'},
    {n:6, tex:'\\varepsilon\\approx\\sqrt{\\frac{p(1-p)}{N}}', lbl:'erro padrão da probabilidade estimada'}
  ],
  charts:[
    {name:'Distribuição da margem', prov:'sim', note:`<b>Simulação didática</b>: ${nf(P.N,0)} sorteios (PRNG de semente fixa) de volume, spread e PD correlacionados, sobre uma cooperativa fictícia; as contas por cenário são exatas, mas os parâmetros das distribuições são ilustrativos. A linha tracejada é o orçado (${nf(ORC)}); as colunas vermelhas são o pior 5 % (abaixo de ${nf(BASE.p5)}). Passe o mouse nas colunas.`,
      fn: api => {
        const {ctx} = api;
        const F = api.frame({l:46, r:14, t:18, b:44, xmin:B0, xmax:B0+BW*NB, ymin:0, ymax:Math.ceil(Math.max(...H)*1.1/100)*100, xt:[30,40,50,60,70,80,90,100], yf:v=>nf(v/P.N*100,0)+' %', yl:'% dos sorteios', xl:'margem após risco, R$ mi'});
        api.legend([{name:'sorteios',col:DL.SER[0]},{name:'pior 5 % (abaixo do P5)',col:DL.SER[4]}]);
        let cum = 0; const cm = H.map(h=>(cum+=h)/P.N);
        api.table(['Faixa de M (R$ mi)','Sorteios','%','Acumulado'], H.map((h,i)=>[`${nf(B0+i*BW,0)} a ${nf(B0+(i+1)*BW,0)}`, nf(h,0), nf(h/P.N*100,1)+' %', nf(cm[i]*100,1)+' %']));
        const t0 = api.now(); let hv = -1; const geo = [];
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000; api.clear(); F.draw(); geo.length = 0;
          const bw = (F.x1-F.x0)/NB;
          H.forEach((h,i)=>{ const p = api.ease((u-i*.03)/.7), x = F.x0+i*bw, hh = (F.y1-F.Y(h))*p, mid = B0+i*BW+BW/2;
            ctx.globalAlpha = hv>=0&&hv!==i ? .5 : 1; ctx.fillStyle = mid<BASE.p5 ? DL.SER[4] : DL.SER[0]; ctx.fillRect(x+1, F.y1-hh, bw-2, hh); ctx.globalAlpha = 1; geo.push({i,x,w:bw}); });
          [[ORC,'orçado '+nf(ORC),DL.TOK.t1],[BASE.p5,'P5 '+nf(BASE.p5),DL.SER[4]]].forEach(([v,l,c],k)=>{ const x = F.X(v); ctx.save(); ctx.strokeStyle = c; ctx.setLineDash([5,3]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x,F.y0); ctx.lineTo(x,F.y1); ctx.stroke(); ctx.restore(); api.text(l, x+(k?-5:5), F.y0+10, {size:11, col:DL.TOK.t1, weight:700, align:k?'right':'left'}); });
          api.text(`média ${nf(BASE.mean,2)} · σ ${nf(BASE.sd,2)}`, F.x0+8, F.y0+28, {size:11, col:DL.TOK.t2, weight:600}); api.text(`P(M < orçado) = ${pc(BASE.miss)}`, F.x0+8, F.y0+42, {size:11, col:DL.TOK.t2, weight:600});
          return u < 2 || hv>=0;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = -1; api.untip(); draw(); return; }
          const g = geo.find(g=>x>=g.x&&x<=g.x+g.w); hv = g?g.i:-1; draw();
          if (g){ const i = g.i; api.tip(`<b>M entre ${nf(B0+i*BW,0)} e ${nf(B0+(i+1)*BW,0)}</b><br>${nf(H[i],0)} sorteios (${nf(H[i]/P.N*100,1)} %)<br>acumulado: ${nf(cm[i]*100,1)} %`, x, y); } else api.untip(); });
        return {};
      }},
    {name:'Quem gera o risco', prov:'sim', note:`<b>Simulação didática</b> com os mesmos ${nf(P.N,0)} sorteios: desvio-padrão da margem quando só um driver varia (os outros ficam no orçado), quando os três variam de forma independente e quando variam com a correlação do exemplo. A soma dos efeitos isolados não é o total, porque os termos se compõem; com ρ(V, PD) = −0,50 o risco conjunto é maior que o independente. Parâmetros ilustrativos.`,
      fn: api => {
        const sc = [['só volume',ONLY[0]],['só spread',ONLY[1]],['só PD',ONLY[2]],['três drivers, independentes',IND],['três drivers, correlacionados',BASE]];
        return DL.C.bars({cats:sc.map(x=>x[0]), series:[{name:'desvio-padrão de M (R$ mi)', vals:sc.map(x=>x[1].sd), col:DL.SER[0]}], min:0, max:12, dec:2, hl:[4], xl:'desvio-padrão da margem após risco (R$ mi)', catHead:'Cenário', axf:v=>nf(v,0),
          tipx:i=>`média ${nf(sc[i][1].mean,2)} · P5 ${nf(sc[i][1].p5,2)}<br>P(M < orçado) = ${pc(sc[i][1].miss)}`})(api);
      }}
  ],
  cards:{
    oque:'Método numérico que <b>sorteia milhares de cenários</b> para os drivers incertos do orçamento e calcula, em cada um, a margem após risco. O resultado é uma <b>distribuição</b>, da qual saem a probabilidade de falhar a meta e o percentil 5 (margem em risco).',
    intuicao:'Em vez de apostar num único futuro, joga-se o ano 10.000 vezes. A meta deixa de ser um ponto e vira uma faixa com chances.',
    quando:'Orçamento e plano de capital de um banco ou cooperativa, definição de colchão de resultado, teste de meta de margem e de apetite de risco, e qualquer plano em que volume, preço e inadimplência se movem juntos.',
    limite:'O resultado é tão bom quanto as distribuições e as correlações escolhidas; normais subestimam caudas e correlações mudam em crise. A PD é tratada como independente do tempo e o LGD é fixo. O exemplo é de um ano, sem trajetória mensal, sem rolagem e sem decisão da gestão em resposta ao cenário.',
    custo:'Esforço baixo de computação (10.000 cenários rodam em milissegundos) e alto de calibração: séries históricas de volume, spread e PD, matriz de correlação estável e validação do modelo. A semente fixa dá reprodutibilidade para a auditoria.'
  },
  refs:[
    {k:'paper', t:'Metropolis, N.; Ulam, S. (1949). The Monte Carlo Method. Journal of the American Statistical Association, 44(247), 335–341.', u:'https://doi.org/10.1080/01621459.1949.10483310'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['alexander','Orçamento e previsão em FP&A, com cenários e incerteza'],['bessis','Perda esperada (PD, LGD, EAD), correlação e distribuição de resultado de uma carteira'],['koller','Cenários e análise de sensibilidade na projeção de resultados']]
});
})();
