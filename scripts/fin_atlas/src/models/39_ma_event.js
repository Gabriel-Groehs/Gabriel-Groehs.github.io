/* Estudo de evento — Fama, Fisher, Jensen & Roll (1969), International Economic Review; MacKinlay (1997), Journal of Economic Literature.
   Exemplo (SINTÉTICO): o Banco anuncia a compra da Alvo Financeira S.A. (R$ 1.200 mi). Retornos diários gerados por um PRNG com semente fixa (mulberry32):
   R_m ~ N(0,04%; 1,0%), R_i = 0,02% + 1,10·R_m + ε, ε ~ N(0; 0,8%), com choques injetados em t = −1 (+0,4%), 0 (−3,0%) e +1 (−0,8%).
   Estimação: t de −130 a −11 (120 dias); evento: −5 a +5. 30 eventos sintéticos para o CAAR. Valor de mercado do Banco R$ 20.000 mi.
   Todas as contas saem de run(); a mesma sequência foi reproduzida em Python para conferência. */
(function(){
/* ---------- gerador e estimação ---------- */
const A0 = .0002, BT = 1.1, SE = .008, MU = .0004, SM = .01, MCAP = 20000, PRICE = 1200, NEV = 30;
function rng(seed){ let a = seed>>>0; return ()=>{ a = (a+0x6D2B79F5)>>>0; let t = a; t = Math.imul(t^(t>>>15), t|1); t ^= t+Math.imul(t^(t>>>7), t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
const gauss = r=>{ let u = 0; while (u===0) u = r(); const v = r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
function sim(sm, se, sh){
  const rm = rng(sm), re = rng(se), d = [];
  for (let t=-130;t<=10;t++){ const m = MU+SM*gauss(rm), e = SE*gauss(re); d.push({t, m, r:A0+BT*m+e+(sh[t]||0)}); }
  return d;
}
function analyze(d){
  const est = d.filter(x=>x.t>=-130&&x.t<=-11), n = est.length;
  const mx = est.reduce((a,x)=>a+x.m,0)/n, my = est.reduce((a,x)=>a+x.r,0)/n;
  const b = est.reduce((a,x)=>a+(x.m-mx)*(x.r-my),0)/est.reduce((a,x)=>a+(x.m-mx)**2,0), a = my-b*mx;
  const ssr = est.reduce((s,x)=>s+(x.r-a-b*x.m)**2,0), sst = est.reduce((s,x)=>s+(x.r-my)**2,0), s = Math.sqrt(ssr/(n-2));
  const ar = {}; d.forEach(x=>{ ar[x.t] = x.r-a-b*x.m; });
  return {a, b, s, r2:1-ssr/sst, n, ar, est};
}
const car = (ar,lo,hi)=>{ let c = 0; for (let t=lo;t<=hi;t++) c += ar[t]; return c; };
function run(){
  const M = analyze(sim(5,8,{'-1':.004, 0:-.03, 1:-.008}));
  const cs = [car(M.ar,-1,1)];
  for (let i=1;i<NEV;i++){ const g = rng(300+i), s0 = -.015+.012*gauss(g); cs.push(car(analyze(sim(100+i,200+i,{0:s0, 1:.25*s0})).ar,-1,1)); }
  const n = cs.length, caa = cs.reduce((a,c)=>a+c,0)/n, sd = Math.sqrt(cs.reduce((a,c)=>a+(c-caa)**2,0)/(n-1));
  const c3 = car(M.ar,-1,1), c11 = car(M.ar,-5,5), s3 = M.s*Math.sqrt(3), s11 = M.s*Math.sqrt(11);
  return {M, cs, caa, sd, tx:caa/(sd/Math.sqrt(n)), neg:cs.filter(c=>c<0).length, c3, c11, s3, s11, t0:M.ar[0]/M.s, t3:c3/s3, t11:c11/s11, dv:c3*MCAP};
}
const R = run(), M = R.M;
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const pp = (v,d=2)=>nf(v*100,d)+'%';
const tp = (v,d=2)=>tx(v*100,d)+'\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const BINS = []; for (let lo=-6; lo<3; lo++) BINS.push({lo, n:R.cs.filter(c=>c*100>=lo&&c*100<lo+1).length});
const TCRIT = 1.98;
const cumAR = []; { let c = 0; for (let t=-5;t<=10;t++){ c += M.ar[t]; cumAR.push([t,c*100]); } }

DL.model({
  id:'event', name:'Estudo de evento', full:'Estudo de evento: retorno anormal, CAR e a reação do mercado ao anúncio de uma aquisição bancária', year:1969,
  authors:'Fama, Fisher, Jensen & Roll', venue:'International Economic Review',
  fam:'ma', tipo:'emp', apps:['banco'],
  summary:`O retorno anormal é o retorno da ação menos o que o modelo de mercado previa. Na compra anunciada, o Banco tem CAR de ${pp(R.c3)} em 3 dias (t = ${nf(R.t3,2)}): o mercado desconta o preço pago. Dados sintéticos.`,
  diaTitle:'Banco anuncia a compra da Alvo S.A. · janelas, modelo de mercado, AR, CAR, teste t e CAAR (dados sintéticos)',
  vb:'0 0 960 600',
  legend:[],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,col,extra)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}" ${extra||''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. linha do tempo ---------- */
    g += D.plate({x:18,y:18,w:300,h:170,label:'EVENTO E JANELAS · DIAS ÚTEIS',tw:222,s:0,n:0,hot:[0]});
    const tx0 = t=>34+(t+130)*1.88;
    g += rc(tx0(-130),84,tx0(-11)-tx0(-130),16,0,HUE[0],.55);
    g += rc(tx0(-5),84,tx0(5)-tx0(-5),16,0,'#c9962c',.9);
    g += rc(tx0(5),84,tx0(10)-tx0(5),16,0,'#9aa7b5',.35);
    g += ln(tx0(0),66,tx0(0),108,0,HUE[4],'stroke-width="1.6"');
    g += T(tx0(0),60,'anúncio t = 0',0,{size:10,c:'tmb'});
    g += T(150,130,'estimação · 120 dias [−130, −11]',0,{size:10});
    g += T(300,144,'evento [−5, +5] · 11 dias',0,{size:10,a:'end',c:'tmb'});
    ['−130','0','+10'].forEach((s,i)=>{ g += T(tx0([-130,0,10][i]),114,s,0,{size:9,c:'t2'}); });
    g += L(34,162,'Banco anuncia a compra da Alvo (R$ 1.200,0)',0);
    g += L(34,177,'dados sintéticos: PRNG com semente fixa',0,{c:'t2'});
    g += Bd(18,18,0);
    g += D.edge([[168,188],[168,198]],{s:1,n:1});
    /* ---------- 2. modelo de mercado ---------- */
    g += D.plate({x:18,y:198,w:300,h:200,label:'MODELO DE MERCADO · ESTIMAÇÃO',tw:228,s:1,n:1,hot:[1]});
    g += ln(52,292,300,292,1,'#d9e0e7') + ln(176,228,176,356,1,'#d9e0e7');
    M.est.forEach(x=>{ g += `<circle cx="${(176+x.m*4000).toFixed(1)}" cy="${(292-x.r*1500).toFixed(1)}" r="1.9" fill="${HUE[1]}" fill-opacity=".55" ${D.dat({s:1,n:1,hot:[1]})}/>`; });
    g += D.curve(`M${(176-.03*4000).toFixed(1)} ${(292-(M.a+M.b*-.03)*1500).toFixed(1)} L${(176+.03*4000).toFixed(1)} ${(292-(M.a+M.b*.03)*1500).toFixed(1)}`,{s:1,n:1,hot:[1],col:HUE[0],w:2.2});
    g += T(298,306,'Rm',1,{a:'end',size:9.5,c:'t2'}) + T(182,236,'Ri',1,{a:'start',size:9.5,c:'t2'});
    g += T(168,372,'Ri = α + β·Rm + ε  (120 dias)',1,{size:10,c:'tmb'});
    g += T(168,387,`α ${nf(M.a*100,2)}% · β ${nf(M.b,2)} · R² ${nf(M.r2,2)} · σ ${nf(M.s*100,2)}%`,1,{size:10});
    g += Bd(18,198,1);
    g += D.edge([[318,230],[334,230]],{s:2,n:2});
    /* ---------- 3. AR diário ---------- */
    g += D.plate({x:334,y:18,w:608,h:226,label:'RETORNO ANORMAL DIÁRIO · t = −10 A +10',tw:334,s:2,n:2,hot:[2]});
    const bx = t=>366+(t+10)*27.2, by = 150, k = 22;
    g += rc(bx(-5)-13,56,bx(5)-bx(-5)+26,170,2,'#c9962c',.10,[]);
    g += ln(360,by,930,by,2);
    g += ln(360,by-2*M.s*100*k,930,by-2*M.s*100*k,2,'#6f7f90','stroke-dasharray="3 3"') + ln(360,by+2*M.s*100*k,930,by+2*M.s*100*k,2,'#6f7f90','stroke-dasharray="3 3"');
    for (let t=-10;t<=10;t++){ const a = M.ar[t]*100, h = Math.abs(a)*k;
      g += rc(bx(t)-9,a>=0?by-h:by,18,Math.max(h,1),2,a>=0?HUE[2]:HUE[4],.85);
      if (Math.abs(a)>1.5) g += a>=0 ? T(bx(t),by-h-4,nf(a),2,{size:9.5,c:'tmb'}) : T(bx(t)+12,by+h-3,nf(a),2,{size:9.5,c:'tmb',a:'start'});
      if (t%5==0 || Math.abs(t)<=1) g += T(bx(t),238,(t>0?'+':'')+t,2,{size:9,c:t==0?'tmb':'t2'}); }
    g += L(360,64,'AR_t = R_t − α − β·Rm_t   (retorno − retorno normal)',2,{size:10,c:'tmb'});
    g += L(360,78,`tracejado: ±2σ = ±${nf(2*M.s*100,2)}% · faixa dourada: evento`,2,{size:10});
    g += Bd(334,18,2);
    g += D.edge([[484,244],[484,254]],{s:3,n:3});
    /* ---------- 4. CAR ---------- */
    g += D.plate({x:334,y:254,w:300,h:160,label:'CAR ACUMULADO · DE t = −5',tw:206,s:3,n:3,hot:[3]});
    const cmin = Math.min(...cumAR.map(p=>p[1]),0)-.4, cmax = Math.max(...cumAR.map(p=>p[1]),0)+.4, cxp = t=>366+(t+5)*15.6, cyp = v=>288+(cmax-v)/(cmax-cmin)*80;
    g += ln(360,cyp(0),622,cyp(0),3) + ln(cxp(0),282,cxp(0),372,3,HUE[4],'stroke-dasharray="2 3"');
    g += D.curve('M'+cumAR.map(p=>`${cxp(p[0]).toFixed(1)} ${cyp(p[1]).toFixed(1)}`).join(' L'),{s:3,n:3,hot:[3],col:HUE[3],w:2.2});
    g += `<circle cx="${cxp(5).toFixed(1)}" cy="${cyp(cumAR.find(p=>p[0]==5)[1]).toFixed(1)}" r="4.5" fill="${HUE[3]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    [-5,0,5,10].forEach(t=>{ g += T(cxp(t),383,(t>0?'+':'')+t,3,{size:9,c:'t2'}); });
    g += L(348,398,`CAR[−1,+1] = ${pp(R.c3)} · CAR[−5,+5] = ${pp(R.c11)}`,3,{size:10,c:'tmb'});
    g += Bd(334,254,3);
    g += D.edge([[634,334],[650,334]],{s:4,n:4});
    /* ---------- 5. teste t ---------- */
    g += D.plate({x:650,y:254,w:292,h:160,label:'TESTE DE SIGNIFICÂNCIA',tw:196,s:4,n:4,hot:[4]});
    const TXs = [758,818,872,916];
    ['CAR','σ√L','t','5%'].forEach((h,i)=>{ g += T(TXs[i],292,h,4,{c:'tmb',size:10}); });
    [['AR dia 0',M.ar[0],M.s,R.t0],['CAR[−1,+1]',R.c3,R.s3,R.t3],['CAR[−5,+5]',R.c11,R.s11,R.t11]].forEach(([nm,c,s,t],i)=>{ const y = 316+i*20;
      g += L(662,y+4,nm,4,{c:'t1'}) + T(TXs[0],y+4,pp(c),4) + T(TXs[1],y+4,pp(s),4) + T(TXs[2],y+4,nf(t,2),4,{c:'tmb'}) + T(TXs[3],y+4,Math.abs(t)>TCRIT?'sim':'não',4,{c:Math.abs(t)>TCRIT?'tmb':'t2'});
      g += rc(656,y-8,4,18,4,Math.abs(t)>TCRIT?HUE[4]:'#9aa7b5',.9); });
    g += ln(660,372,932,372,4);
    g += L(662,386,`crítico: |t| > ${nf(TCRIT,2)} (5%, ${M.n-2} g.l.)`,4,{size:10,c:'tmb'});
    g += L(662,401,'janela longa dilui o sinal: σ√L cresce com √L',4,{size:10,c:'t2'});
    g += Bd(650,254,4);
    g += D.edge([[168,398],[168,408]],{s:5,n:5});
    /* ---------- 6. vários eventos ---------- */
    g += D.plate({x:18,y:408,w:372,h:174,label:'VÁRIOS EVENTOS · CAR[−1,+1] · 30 BANCOS',tw:308,s:5,n:5,hot:[5]});
    const hx = lo=>50+(lo+6)*30, hb = 528, hk = 10;
    g += ln(44,hb,324,hb,5);
    BINS.forEach(b=>{ g += rc(hx(b.lo)+2,hb-b.n*hk,26,Math.max(b.n*hk,0),5,b.lo<0?HUE[4]:HUE[2],.75);
      if (b.n) g += T(hx(b.lo)+15,hb-b.n*hk-4,String(b.n),5,{size:9.5}); });
    [-6,-4,-2,0,2].forEach(lo=>{ g += T(hx(lo),hb+12,(lo>0?'+':'')+lo+'%',5,{size:9,c:'t2'}); });
    g += ln(50+(R.caa*100+6)*30,436,50+(R.caa*100+6)*30,hb,5,'#c9962c','stroke-width="2" stroke-dasharray="4 3"');
    g += T(50+(R.caa*100+6)*30-4,446,'CAAR',5,{size:9.5,c:'tmb',a:'end'});
    g += L(34,560,`CAAR ${pp(R.caa)} · σ ${pp(R.sd)} · t = ${nf(R.tx,2)}`,5,{size:10,c:'tmb'});
    g += L(34,574,`${R.neg} de ${NEV} eventos negativos · dados sintéticos`,5,{size:10});
    g += Bd(18,408,5);
    g += D.edge([[390,500],[400,500]],{s:6,n:6});
    /* ---------- 7. valor de mercado ---------- */
    g += D.plate({x:400,y:424,w:300,h:158,label:'VALOR DE MERCADO · EVENTO 1',tw:208,s:6,n:6,hot:[6]});
    g += D.box({x:414,y:458,w:90,h:36,t:nf(MCAP,0),sub:'mercado do Banco',s:6,n:6,c:'soft',badge:false,fs:13,fs2:9});
    g += D.op({x:520,y:476,r:10,t:'×',s:6,n:6,fs:14});
    g += D.box({x:536,y:458,w:76,h:36,t:pp(R.c3),sub:'CAR[−1,+1]',s:6,n:6,c:'soft',badge:false,fs:12.5,fs2:9});
    g += D.op({x:628,y:476,r:10,t:'=',s:6,n:6,fs:14});
    g += D.box({x:644,y:458,w:50,h:36,t:nf(R.dv,0),sub:'R$ mi',s:6,n:6,c:'gold',badge:false,fs:12.5,fs2:9});
    g += L(414,516,`preço pago ${nf(PRICE,0)}: o mercado cortou ${nf(-R.dv/PRICE*100,0)}% dele`,6,{size:10,c:'tmb'});
    g += L(414,531,'leitura: preço alto frente às sinergias',6,{size:10});
    g += L(414,546,'um evento não prova nada: veja o CAAR',6,{size:10});
    g += L(414,561,'perda de mercado ≠ perda contábil (CET1)',6,{size:10,c:'t2'});
    g += Bd(400,424,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:716,y:424,w:226,h:158,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="730" y="446" width="12" height="9" rx="2" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(746,454,'AR negativo',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="830" y="446" width="12" height="9" rx="2" fill="${HUE[2]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(846,454,'positivo',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="730" y="464" width="12" height="9" rx="2" fill="#c9962c" fill-opacity=".5" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(746,472,'janela do evento',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<line x1="830" y1="468" x2="852" y2="468" stroke="#6f7f90" stroke-dasharray="3 3" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(856,472,'±2σ',{c:'t2',a:'start',s:0,n:0,size:10});
    g += L(730,498,'H0: AR = 0 (sem informação nova)',0,{size:10});
    g += L(730,513,'g.l. = 120 − 2 = 118 (OLS)',0,{size:10});
    g += L(730,528,'R_m, R_i e choques: sintéticos',0,{size:10,c:'t2'});
    g += L(730,543,'α 0,02% · β 1,10 · σ 0,80% (verdadeiros)',0,{size:10,c:'t2'});
    g += L(730,558,'choques: −1 +0,4% · 0 −3,0% · +1 −0,8%',0,{size:10,c:'t2'});
    return g;
  },
  steps:[
    {t:'Evento e janelas', d:'$[-130,-11]$ e $[-5,+5]$', cap:`O <b>estudo de evento</b> (Fama, Fisher, Jensen e Roll, 1969) mede se uma notícia move o preço. O Banco anuncia, no dia 0, a compra da Alvo Financeira S.A. por R$ ${nf(PRICE,0)} mi. A <b>janela de estimação</b> (120 dias, t de −130 a −11) calibra o retorno normal; a <b>janela do evento</b> (t de −5 a +5) mede o anormal. Os retornos são sintéticos, de um PRNG com semente fixa.`,
      sym:[['t=0','dia do anúncio'],['R_{i,t}','retorno diário da ação do Banco'],['R_{m,t}','retorno diário do índice de mercado']], ex:`120\\ \\text{dias de estimação};\\;11\\ \\text{dias de evento}`},
    {t:'Modelo de mercado', d:'$R_i=\\alpha+\\beta R_m+\\varepsilon$', cap:`Na janela de estimação, uma regressão por mínimos quadrados liga o retorno do Banco ao do mercado: <b>α = ${nf(M.a*100,2)}%</b> ao dia, <b>β = ${nf(M.b,2)}</b>, R² de ${nf(M.r2,2)} e desvio dos resíduos σ = ${nf(M.s*100,2)}%. Esse é o <b>retorno normal</b>: o que a ação faria sem a notícia. O β um pouco acima de 1 diz que o Banco amplifica o mercado. Os valores verdadeiros do gerador são α 0,02%, β 1,10 e σ 0,80%.`,
      sym:[['\\alpha,\\beta','intercepto e sensibilidade ao mercado'],['\\varepsilon','resíduo idiossincrático'],['\\hat\\sigma','desvio-padrão dos resíduos']], ex:`\\hat\\beta=\\dfrac{Cov(R_i,R_m)}{Var(R_m)}=${tx(M.b,2)};\\;\\hat\\sigma=${tx(M.s*100,2)}\\%`},
    {t:'Retorno anormal', d:'$AR_t=R_t-\\hat\\alpha-\\hat\\beta R_{m,t}$', cap:`Em cada dia do evento, o <b>retorno anormal</b> é o retorno observado menos o previsto pelo modelo. No dia 0, o AR é <b>${pp(M.ar[0])}</b>, ${nf(Math.abs(M.ar[0])/M.s,1)} vezes o desvio-padrão dos resíduos: fora da faixa de ±2σ (${nf(2*M.s*100,2)}%). Nos dias −1 e +1 o AR é ${pp(M.ar[-1])} e ${pp(M.ar[1])}; os demais ficam dentro da faixa, como o acaso permite.`,
      sym:[['AR_t','retorno anormal no dia t'],['\\hat\\alpha+\\hat\\beta R_m','retorno normal previsto']], ex:`AR_0=${tx(M.ar[0]*100,2)}\\%\\;(\\approx${tx(M.ar[0]/M.s,1)}\\,\\hat\\sigma)`},
    {t:'CAR acumulado', d:'$CAR=\\sum AR_t$', cap:`O <b>retorno anormal acumulado</b> (CAR) soma os AR da janela. Em três dias, <b>CAR[−1,+1] = ${pp(R.c3)}</b>; na janela inteira, <b>CAR[−5,+5] = ${pp(R.c11)}</b>. Janelas curtas capturam o anúncio; janelas longas misturam outras notícias e ruído. Se a ação já se movia antes do dia 0 (vazamento), o CAR de dias −5 a −1 mostra.`,
      sym:[['CAR(t_1,t_2)','soma dos AR de t_1 a t_2'],['L','número de dias da janela']], ex:`CAR[-1,+1]=${tx(M.ar[-1]*100,2)}${M.ar[0]<0?'':'+'}${tx(M.ar[0]*100,2)}${M.ar[1]<0?'':'+'}${tx(M.ar[1]*100,2)}=${tx(R.c3*100,2)}\\%`, ms:5000},
    {t:'Teste de significância', d:'$t=CAR/(\\hat\\sigma\\sqrt L)$', cap:`Sob a hipótese nula (sem notícia), o CAR tem desvio σ√L. Com σ = ${pp(M.s)}: <b>t = ${nf(R.t3,2)}</b> para L = 3, significativo a 5% (|t| > ${nf(TCRIT,2)}); mas para L = 11, <b>t = ${nf(R.t11,2)}</b>, que <b>não</b> rejeita a nula. O mesmo anúncio parece forte ou fraco conforme a janela: o sinal de 3 dias se dilui em 11 dias de ruído.`,
      sym:[['\\hat\\sigma\\sqrt L','desvio do CAR sob a hipótese nula'],['t',`estatística t, ${M.n-2} graus de liberdade`],['H_0','AR = 0, sem informação nova']], ex:`t_3=\\dfrac{${tx(R.c3*100,2)}}{${tx(M.s*100,2)}\\sqrt3}=${tx(R.t3,2)};\\;t_{11}=\\dfrac{${tx(R.c11*100,2)}}{${tx(M.s*100,2)}\\sqrt{11}}=${tx(R.t11,2)}`, ms:5200},
    {t:'Vários eventos: CAAR', d:'$CAAR=\\tfrac1N\\sum CAR_i$', cap:`Um evento pode ser acaso. Com <b>30 anúncios sintéticos</b>, o <b>CAAR</b> (CAR médio) é <b>${pp(R.caa)}</b>, com desvio entre eventos de ${pp(R.sd)} e <b>t = ${nf(R.tx,2)}</b> (corte transversal): ${R.neg} dos ${NEV} CARs são negativos. A média negativa é compatível com o resultado clássico de que compradores tendem a perder no anúncio, mas aqui é uma simulação, não evidência empírica.`,
      sym:[['CAAR','média dos CAR dos N eventos'],['s','desvio-padrão dos CAR entre eventos'],['N','número de eventos (30)']], ex:`t=\\dfrac{${tx(R.caa*100,2)}}{${tx(R.sd*100,2)}/\\sqrt{30}}=${tx(R.tx,2)}`},
    {t:'Valor de mercado', d:'$\\Delta V=CAR\\cdot V$', cap:`O CAR vira dinheiro: ${pp(R.c3)} sobre o valor de mercado do Banco (R$ ${nf(MCAP,0)} mi) é uma variação de <b>R$ ${nf(R.dv,0)} mi</b> em três dias, ${nf(-R.dv/PRICE*100,0)}% do preço pago de ${nf(PRICE,0)}. O mercado diz que o negócio destrói valor para os acionistas do Banco (preço acima das sinergias esperadas). É perda de valor de mercado, não contábil: o capital regulatório (CET1) só muda pelas regras de contabilização e dedução de goodwill.`,
      sym:[['V','valor de mercado do Banco antes do anúncio'],['\\Delta V','variação de valor atribuída ao anúncio']], ex:`\\Delta V=${tp(R.c3)}\\times20\\,000=${tx(R.dv,0)}`, ms:5000}
  ],
  fm:[
    {n:0, tex:'t\\in[-130,-11]\\ \\text{(estimação)},\\qquad t\\in[-5,+5]\\ \\text{(evento)}', lbl:'janelas; t = 0 é o dia do anúncio'},
    {n:1, tex:'R_{i,t}=\\alpha+\\beta\\,R_{m,t}+\\varepsilon_t', lbl:'modelo de mercado'},
    {n:1, tex:'\\hat\\beta=\\dfrac{Cov(R_i,R_m)}{Var(R_m)},\\qquad \\hat\\alpha=\\bar R_i-\\hat\\beta\\bar R_m', lbl:'mínimos quadrados na janela de estimação'},
    {n:2, tex:'AR_t=R_{i,t}-\\hat\\alpha-\\hat\\beta\\,R_{m,t}', lbl:'retorno anormal'},
    {n:3, tex:'CAR(t_1,t_2)=\\sum_{t=t_1}^{t_2}AR_t', lbl:'retorno anormal acumulado'},
    {n:4, tex:'\\hat\\sigma^{2}=\\dfrac{1}{N-2}\\sum_t\\hat\\varepsilon_t^{2},\\qquad t=\\dfrac{CAR}{\\hat\\sigma\\sqrt L}', lbl:'estatística t sob a hipótese nula'},
    {n:5, tex:'CAAR=\\dfrac1N\\sum_{i=1}^{N}CAR_i,\\qquad t=\\dfrac{CAAR}{s/\\sqrt N}', lbl:'vários eventos: média e t de corte transversal'},
    {n:6, tex:'\\Delta V=CAR\\times V_{mercado}', lbl:'valor de mercado criado ou destruído'}
  ],
  charts:[
    {name:'AR e CAR por dia', prov:'sim', note:`<b>Dados sintéticos</b>: retornos gerados por um PRNG (mulberry32, sementes 5 e 8) com α 0,02%, β 1,10, σ 0,80% e choques de +0,4%, −3,0% e −0,8% nos dias −1, 0 e +1; não são dados de nenhum banco. As barras do diagrama mostram o mesmo AR. Aqui, a linha cheia é o AR diário (%) e a tracejada é o CAR acumulado a partir do dia −5. O AR cai a ${pp(M.ar[0])} no dia 0 e o CAR chega a ${pp(R.c11)} no dia +5. Os parâmetros do modelo de mercado foram estimados nos 120 dias anteriores (α ${nf(M.a*100,2)}%, β ${nf(M.b,2)}).`,
      fn: api => {
        const ts = []; for (let t=-5;t<=10;t++) ts.push(t);
        return DL.C.lines({series:[{name:'AR diário (%)', pts:ts.map(t=>[t,M.ar[t]*100]), col:DL.SER[1]},{name:'CAR acumulado (%)', pts:cumAR, col:DL.SER[0], dash:[5,4]}],
          xmin:-5, xmax:10, ymin:-6, ymax:2, xt:[-5,0,5,10], yt:[-6,-4,-2,0,2], xf:v=>(v>0?'+':'')+v, yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'dia relativo ao anúncio', yl:'retorno anormal',
          marks:[{x:0, label:'anúncio'}], points:[{x:0, y:M.ar[0]*100, col:DL.SER[1], label:pp(M.ar[0]), dx:8, dy:14}]})(api);
      }},
    {name:'CAR de 30 eventos', prov:'sim', note:`<b>Simulação didática</b>: CAR[−1,+1] de 30 anúncios sintéticos (o primeiro é o evento do diagrama; nos outros, o choque do dia 0 vem de N(−1,5%; 1,2%) e o do dia +1 é 25% dele, com mercado e resíduos próprios). O CAAR é ${pp(R.caa)}, o desvio entre eventos é ${pp(R.sd)} e o t de corte transversal é ${nf(R.tx,2)}; ${R.neg} de ${NEV} CARs são negativos. A média negativa é resultado da construção da simulação, não evidência sobre bancos reais.`,
      fn: api => DL.C.bars({cats:BINS.map(b=>(b.lo>0?'+':'')+b.lo+'% a '+(b.lo+1>0?'+':'')+(b.lo+1)+'%'), series:[{name:'número de eventos', vals:BINS.map(b=>b.n), colf:i=>BINS[i].lo<0?DL.SER[4]||'#c2416b':DL.SER[2]||'#13917f'}], horiz:false, min:0, max:9, fmt:v=>nf(v,0), axf:v=>nf(v,0), yl:'eventos', cb:54, tipx:()=>'CAAR '+pp(R.caa)})(api)}
  ],
  cards:{
    oque:'Método empírico que mede, com uma regressão de mercado, quanto o preço de uma ação se afasta do esperado ao redor de uma notícia. O <b>retorno anormal acumulado</b> (CAR) vira o valor que o mercado atribui ao evento.',
    intuicao:'Como medir o efeito de um remédio comparando com o que aconteceria sem ele: o modelo de mercado diz o que a ação faria; a diferença, no dia da notícia, é a reação à informação.',
    quando:'Anúncios de aquisição, aumento de provisão, resultado, rebaixamento de rating ou intervenção regulatória: medir a reação do mercado às decisões do banco e à de seus concorrentes.',
    limite:'Aqui os dados são sintéticos. Em dados reais há eventos agrupados no tempo, vazamentos antes do anúncio, volatilidade que muda com a notícia (que enviesa o teste t) e janelas escolhidas depois de olhar os dados. O modelo de mercado de um fator é simples; bancos têm fatores de juros e de crédito. Um evento isolado não prova nada.',
    custo:'Baixo: preços diários e um índice bastam; o cálculo roda em milissegundos. O esforço está em datar o anúncio corretamente, escolher as janelas antes de olhar o resultado e tratar eventos que se sobrepõem.'
  },
  refs:[
    {k:'paper', t:'Fama, E. F.; Fisher, L.; Jensen, M. C.; Roll, R. (1969). The Adjustment of Stock Prices to New Information. International Economic Review, 10(1), 1–21.', u:'https://doi.org/10.2307/2525569'},
    {k:'paper', t:'MacKinlay, A. C. (1997). Event Studies in Economics and Finance. Journal of Economic Literature, 35(1), 13–39.'}
  ],
  books:[['penman','Informação contábil e reação dos preços: o que o mercado incorpora no anúncio'],['damodaran','Valor das aquisições para o comprador e prêmio pago'],['bessis','O banco como emissor de ações e a mensuração do valor para o acionista']]
});
})();
