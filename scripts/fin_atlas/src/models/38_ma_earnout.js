/* Earn-out como opção sobre o EBITDA futuro — Kohers & Ang (2000), Journal of Business; Datar, Frankel & Wolfson (2001); Black & Scholes (1973).
   Exemplo: o Banco compra a Alvo Financeira S.A. por 800,0 à vista + earn-out no ano 3 = 5,0 × máx(EBITDA₃ − 100,0; 0), teto 200,0 (call spread 100/140).
   EBITDA hoje 100,0; σ 25% a.a.; r 10%; crescimento ajustado ao risco g_Q 6% (valoração) e crescimento esperado g_P 10% (planejamento de liquidez).
   Árvore binomial de 3 passos (CRR com deriva) e forma de Black (1976) sobre a forward do EBITDA. O EBITDA não é negociado: g_Q é premissa.
   Colchão de liquidez do Banco 150,0. Todas as contas saem de run(); conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {E0:100, K:100, m:5, cap:200, sig:.25, r:.10, gQ:.06, gP:.10, T:3, up:800, cush:150};
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const comb = (n,k)=>{ let c = 1; for (let i=1;i<=k;i++) c = c*(n-k+i)/i; return c; };
const erf = x=>{ const s = x<0?-1:1; x = Math.abs(x); const t = 1/(1+.3275911*x);
  return s*(1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x)); };
const N = x=>.5*(1+erf(x/Math.SQRT2));
const pay = (o,E)=>Math.min(o.m*Math.max(E-o.K,0), o.cap);
function tree(o,n,g){            /* pagamento esperado (não descontado) numa árvore de n passos com deriva g */
  const dt = o.T/n, u = Math.exp(o.sig*Math.sqrt(dt)), d = 1/u, p = (Math.exp(g*dt)-d)/(u-d); let v = 0;
  for (let j=0;j<=n;j++) v += comb(n,j)*Math.pow(p,j)*Math.pow(1-p,n-j)*pay(o,o.E0*Math.pow(u,j)*Math.pow(d,n-j));
  return v;
}
function black(o,E0,T){          /* 5·[C(K) − C(K+cap/m)] pela forma de Black sobre a forward do EBITDA */
  const F = E0*Math.exp(o.gQ*T), s = o.sig*Math.sqrt(T), K2 = o.K+o.cap/o.m;
  const c = K=>{ const d1 = (Math.log(F/K)+.5*s*s)/s, d2 = d1-s; return Math.exp(-o.r*T)*(F*N(d1)-K*N(d2)); };
  const d1 = (Math.log(F/o.K)+.5*s*s)/s;
  return {v:o.m*(c(o.K)-c(K2)), d1, d2:d1-s};
}
function run(o){
  o = Object.assign({}, P, o||{});
  const u = Math.exp(o.sig), d = 1/u, pQ = (Math.exp(o.gQ)-d)/(u-d), pP = (Math.exp(o.gP)-d)/(u-d), disc = Math.exp(-o.r*o.T);
  const nodes = [0,1,2,3].map(j=>{ const E = o.E0*Math.pow(u,j)*Math.pow(d,3-j);
    return {j, E, pay:pay(o,E), q:comb(3,j)*Math.pow(pQ,j)*Math.pow(1-pQ,3-j), pr:comb(3,j)*Math.pow(pP,j)*Math.pow(1-pP,3-j)}; });
  const eQ = nodes.reduce((a,x)=>a+x.q*x.pay,0), ePp = nodes.reduce((a,x)=>a+x.pr*x.pay,0);
  const val3 = disc*eQ, bs = black(o,o.E0,o.T), pPay = nodes.filter(x=>x.pay>0).reduce((a,x)=>a+x.pr,0);
  const worst = nodes[3], short = Math.max(0, worst.pay-o.cush), eShort = nodes.reduce((a,x)=>a+x.pr*Math.max(0,x.pay-o.cush),0);
  const e1u = o.E0*u, e1d = o.E0*d;
  return {u, d, pQ, pP, disc, nodes, eQ, ePp, val3, bs, pPay, short, eShort, price:o.up+bs.v, v1u:black(o,e1u,2).v, v1d:black(o,e1d,2).v, e1u, e1d};
}
const B = run();
const SERN = []; for (let n=1;n<=30;n++) SERN.push([n, P.r?Math.exp(-P.r*P.T)*tree(P,n,P.gQ):0]);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = (v,d=1)=>nf(v*100,d)+'%';
const nd = B.nodes;

DL.model({
  id:'earnout', name:'Earn-out', full:'Earn-out como opção sobre o EBITDA futuro: árvore binomial, Black–Scholes e liquidez do Banco', year:2000,
  authors:'Kohers & Ang', venue:'Journal of Business',
  fam:'ma', tipo:'val', apps:['transacao'],
  summary:`O earn-out paga 5× o EBITDA que passar de 100 no ano 3, com teto de ${nf(P.cap,0)}: um call spread. Vale ${nf(B.bs.v)} hoje, mas o Banco precisa de caixa para o pior caso (${nf(P.cap,0)}), que ocorre em ${pc(nd[3].pr,0)} das trajetórias.`,
  diaTitle:'Alvo Financeira S.A. · earn-out: payoff, árvore, valor, pagamento esperado e liquidez do Banco',
  vb:'0 0 960 600',
  legend:[],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,col,extra)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}" ${extra||''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. contrato ---------- */
    g += D.plate({x:18,y:18,w:300,h:150,label:'CONTRATO DE EARN-OUT · R$ MI',tw:214,s:0,n:0,hot:[0]});
    g += D.box({x:34,y:50,w:120,h:44,t:nf(P.up),sub:'à vista · fechamento',s:0,n:0,c:'dark',badge:false,fs:15,fs2:10});
    g += D.op({x:172,y:72,r:11,t:'+',s:0,n:0,fs:15});
    g += D.box({x:190,y:50,w:112,h:44,t:'≤ '+nf(P.cap),sub:'earn-out · ano 3',s:0,n:0,c:'gold',badge:false,fs:15,fs2:10});
    g += L(34,114,`pagamento = 5,0 × (EBITDA ano 3 − ${nf(P.K)})`,0);
    g += L(34,128,`mínimo 0 e teto de ${nf(P.cap)} (EBITDA ≥ ${nf(P.K+P.cap/P.m)})`,0);
    g += L(34,142,`EBITDA hoje ${nf(P.E0)} · meta ${nf(P.K)} · σ ${nf(P.sig*100,0)}% a.a.`,0);
    g += L(34,156,'o Banco paga em caixa no fim do ano 3',0,{c:'t2'});
    g += Bd(18,18,0);
    g += D.edge([[168,168],[168,178]],{s:1,n:1});
    /* ---------- 2. payoff ---------- */
    g += D.plate({x:18,y:178,w:300,h:196,label:'PAYOFF NO ANO 3 · CALL SPREAD',tw:208,s:1,n:1,hot:[1]});
    const px = E=>44+E*.95, py = v=>338-v*.55, K2 = P.K+P.cap/P.m;
    g += ln(40,py(0),310,py(0),1) + ln(44,py(0)+3,44,py(P.cap)-6,1);
    g += D.curve(`M${px(0)} ${py(0)} L${px(P.K)} ${py(0)} L${px(K2)} ${py(P.cap)} L${px(260)} ${py(P.cap)}`,{s:1,n:1,hot:[1],col:HUE[1],w:2.4});
    g += ln(px(P.K),py(0),px(P.K),py(P.cap),1,'#9aa7b5','stroke-dasharray="2 3"') + ln(px(K2),py(0),px(K2),py(P.cap),1,'#9aa7b5','stroke-dasharray="2 3"');
    g += T(30,py(P.cap)+4,nf(P.cap,0),1,{a:'end',size:9.5,c:'t2'}) + T(30,py(0)+4,'0',1,{a:'end',size:9.5,c:'t2'});
    [0,P.K,K2,200,260].forEach(E=>{ g += T(px(E),py(0)+14,nf(E,0),1,{size:9.5,c:'t2'}); });
    nd.forEach(x=>{ g += `<circle cx="${px(x.E).toFixed(1)}" cy="${py(x.pay).toFixed(1)}" r="4.2" fill="${x.pay>0?'#c9962c':HUE[0]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:1,n:1,hot:[1]})}/>`; });
    g += T(px(P.K)-6,py(0)-24,'K = 100',1,{a:'end',size:9.5,c:'tmb'}) + T(px(K2)+5,py(P.cap)+14,'140',1,{a:'start',size:9.5,c:'tmb'});
    g += T(174,200,'EBITDA do ano 3 (R$ mi) → pagamento',1,{size:10});
    g += L(30,368,'= 5 calls K 100,0 − 5 calls K 140,0 · pontos = 4 estados',1,{size:9.5,c:'t2'});
    g += Bd(18,178,1);
    g += D.edge([[318,150],[334,150]],{s:2,n:2});
    /* ---------- 3. árvore ---------- */
    g += D.plate({x:334,y:18,w:336,h:250,label:'ÁRVORE BINOMIAL DO EBITDA · 3 ANOS',tw:262,s:2,n:2,hot:[2]});
    const TX = [372,440,508,576], ty = (t,j)=>166-(2*j-t)*22;
    [0,1,2,3].forEach(t=>{ g += T(TX[t],56,'ano '+t,2,{c:'tmb',size:10}); });
    g += T(638,56,'paga',2,{c:'tmb',size:10});
    for (let t=0;t<3;t++) for (let j=0;j<=t;j++){ g += ln(TX[t]+25,ty(t,j),TX[t+1]-25,ty(t+1,j+1),2) + ln(TX[t]+25,ty(t,j),TX[t+1]-25,ty(t+1,j),2); }
    for (let t=0;t<=3;t++) for (let j=0;j<=t;j++){ const E = P.E0*Math.pow(B.u,j)*Math.pow(B.d,t-j), win = t==3&&pay(P,E)>0;
      g += D.box({x:TX[t]-25,y:ty(t,j)-10,w:50,h:20,t:nf(E),s:2,n:2,c:win?'gold':'soft',badge:false,fs:10.5,rx:5}); }
    nd.forEach(x=>{ g += T(638,ty(3,x.j)+4,nf(x.pay),2,{c:x.pay>0?'tmb':'t2',size:10.5}); });
    g += ln(604,ty(3,3),618,ty(3,3),2,'#9aa7b5','stroke-dasharray="2 2"');
    g += L(348,262,`u = e^σ = ${nf(B.u,3)} · d = 1/u = ${nf(B.d,3)} · Δt = 1 ano`,2,{size:10,c:'t2'});
    g += Bd(334,18,2);
    g += D.edge([[502,268],[502,278]],{s:3,n:3});
    /* ---------- 4. valor Q ---------- */
    g += D.plate({x:334,y:278,w:336,h:160,label:'VALOR NA ÁRVORE · MEDIDA NEUTRA AO RISCO Q',tw:300,s:3,n:3,hot:[3]});
    const CX = [372,440,508,576,640];
    ['altas','EBITDA₃','prob. Q','paga','contrib.'].forEach((h,i)=>{ g += T(CX[i],314,h,3,{c:'tmb',size:10}); });
    nd.slice().reverse().forEach((x,i)=>{ const y = 330+i*15;
      g += T(CX[0],y,x.j+' de 3',3) + T(CX[1],y,nf(x.E),3) + T(CX[2],y,pc(x.q),3) + T(CX[3],y,nf(x.pay),3) + T(CX[4],y,nf(x.q*x.pay),3,{c:x.pay>0?'tmb':'t2'}); });
    g += ln(350,386,656,386,3) + T(CX[0],398,'Σ',3,{c:'tmb'}) + T(CX[2],398,'100,0%',3) + T(CX[4],398,nf(B.eQ),3,{c:'tmb'});
    g += L(348,414,`p = (e^{0,06} − d)/(u − d) = ${nf(B.pQ,3)}`,3,{size:10});
    g += L(348,429,`valor = e^{−0,10×3} × ${nf(B.eQ)} = ${nf(B.disc,3)} × ${nf(B.eQ)} = ${nf(B.val3)}`,3,{size:10,c:'tmb'});
    g += Bd(334,278,3);
    g += D.edge([[670,150],[686,150]],{s:4,n:4});
    /* ---------- 5. Black–Scholes ---------- */
    g += D.plate({x:686,y:18,w:256,h:250,label:'BLACK–SCHOLES · n → ∞',tw:168,s:4,n:4,hot:[4]});
    const vmin = Math.min(...SERN.map(p=>p[1]),B.bs.v)-3, vmax = Math.max(...SERN.map(p=>p[1]))+3, cx = n=>716+(n-1)*7.1, cy = v=>186-(v-vmin)/(vmax-vmin)*110;
    g += ln(712,186,926,186,4) + ln(712,70,712,186,4);
    g += D.curve('M'+SERN.map(p=>`${cx(p[0]).toFixed(1)} ${cy(p[1]).toFixed(1)}`).join(' L'),{s:4,n:4,hot:[4],col:HUE[3],w:1.8});
    g += ln(712,cy(B.bs.v),926,cy(B.bs.v),4,HUE[4],'stroke-dasharray="4 3" stroke-width="1.6"');
    g += `<circle cx="${cx(3).toFixed(1)}" cy="${cy(B.val3).toFixed(1)}" r="4.4" fill="${HUE[1]}" stroke="#fff" stroke-width="1.4" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += T(cx(3)+8,cy(B.val3)-3,'n = 3',4,{a:'start',size:9.5,c:'tmb'});
    g += T(926,cy(B.bs.v)+18,'Black–Scholes '+nf(B.bs.v),4,{a:'end',size:9.5,c:'tmb'});
    g += T(716,198,'1',4,{size:9.5,c:'t2'}) + T(926,198,'30',4,{size:9.5,c:'t2',a:'end'}) + T(820,198,'passos da árvore',4,{size:9.5,c:'t2'});
    g += L(700,214,'forma de Black sobre F = E₀·e^{gT}',4,{size:10});
    g += L(700,228,`d₁ = ${nf(B.bs.d1,2)} · d₂ = ${nf(B.bs.d2,2)}`,4,{size:10});
    g += L(700,242,`5·[C(100) − C(140)] = ${nf(B.bs.v)}`,4,{size:10,c:'tmb'});
    g += L(700,256,`árvore de 3 passos: ${nf(B.val3)} (+${nf((B.val3/B.bs.v-1)*100,0)}%)`,4,{size:10,c:'t2'});
    g += Bd(686,18,4);
    g += D.edge([[814,268],[814,278]],{s:5,n:5});
    /* ---------- 6. pagamento real ---------- */
    g += D.plate({x:686,y:278,w:256,h:160,label:'PAGAMENTO · MEDIDA REAL P',tw:196,s:5,n:5,hot:[5]});
    nd.forEach((x,i)=>{ const bx = 722+i*54, h = x.pay*.3;
      g += rc(bx-16,386-h,32,Math.max(h,2),5,x.pay>0?'#c9962c':HUE[0],.85);
      g += T(bx,386-h-5,nf(x.pay,0),5,{size:10,c:x.pay>0?'tmb':'t2'}) + T(bx,399,'E₃ '+nf(x.E,0),5,{size:9.5,c:'t2'}) + T(bx,411,pc(x.pr),5,{size:9.5}); });
    g += ln(702,386,930,386,5);
    g += T(814,429,`E[pag.] ${nf(B.ePp)} · P(pagar) ${pc(B.pPay)}`,5,{size:10,c:'tmb'});
    g += Bd(686,278,5);
    g += D.edge([[168,374],[168,384]],{s:6,n:6});
    /* ---------- 7. liquidez do Banco ---------- */
    g += D.plate({x:18,y:384,w:300,h:198,label:'RESERVA DE LIQUIDEZ DO BANCO',tw:212,s:6,n:6,hot:[6]});
    const lq = [['pagamento máximo',P.cap,'#c9962c'],['colchão reservado',P.cush,HUE[0]],['esperado (medida P)',B.ePp,HUE[2]]];
    lq.forEach(([nm,v,c],i)=>{ const y = 428+i*28;
      g += L(34,y,nm,6,{size:10,c:'t1'}) + rc(34,y+4,v*.85,12,6,c,.85) + L(34+v*.85+6,y+14,nf(v),6,{size:10}); });
    g += ln(34+P.cush*.85,418,34+P.cush*.85,474,6,'#6f7f90','stroke-dasharray="3 3"');
    g += L(34,532,`pior caso: ${nf(P.cap,0)} − ${nf(P.cush,0)} = ${nf(B.short)} sem cobertura`,6,{size:10,c:'tmb'});
    g += L(34,546,`ocorre em ${pc(nd[3].pr)} das trajetórias reais`,6,{size:10});
    g += L(34,560,`déficit esperado = ${pc(nd[3].pr)} × ${nf(B.short,0)} = ${nf(B.eShort)}`,6,{size:10});
    g += L(34,574,'linha contingente de 50,0 cobre o teto',6,{size:10,c:'t2'});
    g += Bd(18,384,6);
    g += D.edge([[318,500],[334,500]],{s:6,n:6});
    /* ---------- 8. balanço ---------- */
    g += D.plate({x:334,y:448,w:336,h:134,label:'BALANÇO NA AQUISIÇÃO · IFRS 3',tw:228,s:6,n:6,hot:[6]});
    g += D.box({x:350,y:480,w:92,h:34,t:nf(P.up),sub:'à vista',s:6,n:6,c:'dark',badge:false,fs:13,fs2:9.5});
    g += D.op({x:458,y:497,r:10,t:'+',s:6,n:6,fs:14});
    g += D.box({x:474,y:480,w:100,h:34,t:nf(B.bs.v),sub:'earn-out a valor justo',s:6,n:6,c:'gold',badge:false,fs:13,fs2:9});
    g += D.op({x:590,y:497,r:10,t:'=',s:6,n:6,fs:14});
    g += D.box({x:606,y:480,w:56,h:34,t:nf(B.price),sub:'preço',s:6,n:6,badge:false,fs:12,fs2:9.5});
    g += L(350,534,'passivo contingente; remensurado todo ano no resultado',6,{size:10});
    g += L(350,550,`ano 1, EBITDA ${nf(B.e1u)}: passivo vai a ${nf(B.v1u)} (despesa)`,6,{size:10});
    g += L(350,566,`ano 1, EBITDA ${nf(B.e1d)}: passivo vai a ${nf(B.v1d)} (ganho)`,6,{size:10});
    g += Bd(334,448,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:686,y:448,w:256,h:134,label:'LEGENDA E PREMISSAS',tw:178,s:0,n:0,hot:[]});
    g += `<rect x="700" y="472" width="12" height="9" rx="2" fill="#c9962c" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(716,480,'paga',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="752" y="472" width="12" height="9" rx="2" fill="${HUE[0]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(768,480,'não paga',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<line x1="826" y1="476" x2="848" y2="476" stroke="${HUE[4]}" stroke-width="1.6" stroke-dasharray="4 3" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(852,480,'limite BS',{c:'t2',a:'start',s:0,n:0,size:10});
    g += L(700,504,'σ 25% · r 10% · T 3 anos · Δt 1 ano',0,{size:10});
    g += L(700,519,'g_Q 6% (valor) · g_P 10% (liquidez)',0,{size:10});
    g += L(700,534,'g_Q = g_P − prêmio de risco (premissa)',0,{size:10,c:'t2'});
    g += L(700,549,'EBITDA não é negociado: sem preço de mercado',0,{size:10,c:'t2'});
    g += L(700,565,'contrato e dados sintéticos, didáticos',0,{size:10,c:'t2'});
    return g;
  },
  steps:[
    {t:'Contrato do earn-out', d:'$\\min(m\\,(E_3-K)^+,\\,teto)$', cap:`O Banco compra a Alvo Financeira S.A. por <b>R$ ${nf(P.up,0)} mi à vista</b> e promete um <b>earn-out</b> (parcela do preço condicionada ao desempenho, Kohers e Ang, 2000): 5,0 vezes o EBITDA do ano 3 que exceder ${nf(P.K,0)}, com teto de ${nf(P.cap,0)}. O vendedor fica no negócio e o comprador reduz o risco de pagar demais; o EBITDA hoje é ${nf(P.E0,0)}. A quanto vale essa promessa, e de onde sai o caixa?`,
      sym:[['E_3','EBITDA do ano 3'],['K','meta de EBITDA (100,0)'],['m','múltiplo pago por real excedente (5,0)']], ex:`\\min\\big(5\\,(E_3-100)^+,\\,200\\big)`},
    {t:'Payoff = call spread', d:'$m\\,[C(K)-C(K_2)]$', cap:`O pagamento é zero até o EBITDA chegar a ${nf(P.K,0)}, sobe ${nf(P.m,0)} por 1 até ${nf(K2c(),0)} e trava em ${nf(P.cap,0)}. Isso é uma posição comprada em 5 <b>opções de compra</b> (call) com preço de exercício ${nf(P.K,0)} e vendida em 5 com ${nf(K2c(),0)}: um <b>call spread</b>. O vendedor é o comprador da opção; o Banco é o lançador. Os quatro pontos do gráfico são os EBITDAs possíveis do ano 3 na árvore.`,
      sym:[['C(K)','opção de compra com exercício K'],['K_2','K + teto/m = 140,0'],['(\\cdot)^+','parte positiva']], ex:`5\\,[C(100)-C(140)]:\\;E_3=128{,}4\\Rightarrow5\\times28{,}4=142{,}0`},
    {t:'Árvore do EBITDA', d:'$E\\,u^j d^{n-j}$', cap:`O EBITDA vai a cada ano para cima (<b>u = e^σ = ${nf(B.u,3)}</b>) ou para baixo (<b>d = 1/u = ${nf(B.d,3)}</b>), com volatilidade σ de 25% a.a. Em 3 anos há quatro EBITDAs finais: ${nd.map(x=>nf(x.E)).join(', ')}. Dois deles passam da meta de 100 e pagam ${nf(nd[2].pay,0)} e ${nf(nd[3].pay,0)}; os outros dois não pagam nada.`,
      sym:[['u,\\,d','fatores de alta e de baixa por ano'],['\\sigma','volatilidade do EBITDA (25%)'],['j','número de anos de alta']], ex:`E_3=100\\,u^2d=100\\,u=${tx(nd[2].E)};\\;100\\,u^3=${tx(nd[3].E)}`},
    {t:'Valor na árvore', d:'$e^{-rT}\\sum_j q_j\\,\\Pi_j$', cap:`Para avaliar, usa-se a <b>medida neutra ao risco</b>: a probabilidade de alta vira <b>p = ${nf(B.pQ,3)}</b>, que faz o EBITDA crescer 6% ao ano (premissa de crescimento ajustado ao risco, pois o EBITDA não é negociado). A esperança dos pagamentos é ${nf(B.eQ)}, e descontada a 10% por 3 anos vale <b>R$ ${nf(B.val3)} mi</b> na árvore de 3 passos.`,
      sym:[['p','probabilidade neutra ao risco de alta'],['\\Pi_j','pagamento no estado j'],['r','taxa livre de risco (10%)']], ex:`e^{-0{,}30}\\times${tx(B.eQ)}=${tx(B.disc,3)}\\times${tx(B.eQ)}=${tx(B.val3)}`, ms:5000},
    {t:'Black–Scholes', d:'$m\\,[C(K)-C(K_2)]$', cap:`Com passos menores a árvore converge ao valor contínuo da forma de Black (1976, variante de Black e Scholes, 1973) sobre a forward do EBITDA: <b>R$ ${nf(B.bs.v)} mi</b>. A árvore de 3 passos dá ${nf(B.val3)}, ${nf((B.val3/B.bs.v-1)*100,0)}% a mais: a discretização grossa distorce o kink do payoff. O valor justo do passivo contingente adotado é <b>${nf(B.bs.v)}</b>.`,
      sym:[['F','forward do EBITDA, E_0 e^{gT}'],['d_1,\\,d_2','argumentos da normal'],['N(\\cdot)','distribuição normal padrão']], ex:`C(K)=e^{-rT}\\,[F\\,N(d_1)-K\\,N(d_2)];\\;d_1=${tx(B.bs.d1,2)}`, ms:5200},
    {t:'Pagamento esperado', d:'$E^P[\\Pi]=\\sum_j \\pi_j\\,\\Pi_j$', cap:`Para a liquidez importa a <b>medida real</b> P, com o crescimento esperado de 10% a.a. (probabilidade de alta ${nf(B.pP,3)}). Agora a probabilidade de pagar sobe a <b>${pc(B.pPay)}</b>, o pagamento máximo de ${nf(P.cap,0)} sai em ${pc(nd[3].pr)} dos casos e o pagamento esperado é <b>${nf(B.ePp)}</b>, quase o dobro do valor justo de ${nf(B.bs.v)}: o preço na medida Q desconta tempo e risco; o caixa do dia é o que sai.`,
      sym:[['\\pi_j','probabilidade real do estado j'],['E^P[\\Pi]','pagamento esperado, sem desconto']], ex:`${tx(nd[2].pr*100)}\\%\\times142{,}0+${tx(nd[3].pr*100)}\\%\\times200{,}0=${tx(B.ePp)}`},
    {t:'Liquidez do Banco', d:'$Falta=(\\Pi_{max}-Colchão)^+$', cap:`O Banco reservou um colchão de <b>R$ ${nf(P.cush,0)} mi</b> para o ano 3. No pior caso (EBITDA ${nf(nd[3].E)}) o earn-out pede ${nf(P.cap,0)}: faltam <b>${nf(B.short,0)}</b>, com probabilidade real de ${pc(nd[3].pr)}; déficit esperado de ${nf(B.eShort)}. Uma linha contingente de ${nf(B.short,0)} cobre o teto. Na contabilidade (IFRS 3) o preço é ${nf(P.up,0)} + ${nf(B.bs.v)} = <b>${nf(B.price)}</b>, e a cada ano o passivo é remensurado no resultado: com EBITDA ${nf(B.e1u)} no ano 1 ele vai a ${nf(B.v1u)}, com ${nf(B.e1d)}, a ${nf(B.v1d)}.`,
      sym:[['\\Pi_{max}','teto do earn-out (200,0)'],['Colchão','liquidez reservada (150,0)'],['p_{max}','prob. real do pior caso']], ex:`200{,}0-150{,}0=50{,}0;\\;${tx(nd[3].pr*100)}\\%\\times50{,}0=${tx(B.eShort)}`, ms:5600}
  ],
  fm:[
    {n:0, tex:'\\Pi=\\min\\!\\big(m\\,(E_3-K)^+,\\;\\text{teto}\\big)', lbl:'pagamento do earn-out no ano 3'},
    {n:1, tex:'\\Pi=m\\,[\\,C(K)-C(K_2)\\,],\\qquad K_2=K+\\text{teto}/m', lbl:'o payoff é um call spread'},
    {n:2, tex:'u=e^{\\sigma\\sqrt{\\Delta t}},\\qquad d=1/u,\\qquad E_{3,j}=E_0\\,u^{j}d^{3-j}', lbl:'árvore binomial do EBITDA'},
    {n:3, tex:'p=\\dfrac{e^{g_Q\\Delta t}-d}{u-d},\\qquad V_0=e^{-rT}\\sum_{j}\\tbinom{3}{j}p^j(1-p)^{3-j}\\,\\Pi_j', lbl:'valor neutro ao risco na árvore'},
    {n:4, tex:'C(K)=e^{-rT}\\big[F\\,N(d_1)-K\\,N(d_2)\\big],\\quad F=E_0\\,e^{g_Q T}', lbl:'forma de Black (1976) sobre a forward do EBITDA'},
    {n:4, tex:'d_{1}=\\dfrac{\\ln(F/K)+\\tfrac12\\sigma^2T}{\\sigma\\sqrt T},\\qquad d_2=d_1-\\sigma\\sqrt T', lbl:'argumentos da normal'},
    {n:5, tex:'E^{P}[\\Pi]=\\sum_j\\pi_j\\,\\Pi_j,\\quad \\pi_j=\\tbinom{3}{j}p_P^{\\,j}(1-p_P)^{3-j}', lbl:'pagamento esperado na medida real (liquidez)'},
    {n:6, tex:'\\text{Falta}=(\\Pi_{max}-\\text{Colchão})^+,\\qquad \\text{Preço}=\\text{à vista}+V_0', lbl:'cobertura de liquidez e preço contábil'}
  ],
  charts:[
    {name:'Payoff × valor hoje', prov:'calc', note:`<b>Cálculo exato</b> sobre o contrato do exemplo. A linha tracejada é o pagamento no ano 3 em função do EBITDA daquele ano (zero até 100, sobe 5 por 1 até 140, teto de ${nf(P.cap,0)}); a linha cheia é o valor hoje pela forma de Black (σ 25%, r 10%, g_Q 6%, T 3 anos) em função do EBITDA de partida E₀. Com E₀ = ${nf(P.E0,0)} o valor é <b>${nf(B.bs.v)}</b>, abaixo do payoff esperado (${nf(B.ePp)}) por causa do desconto e do ajuste ao risco. Quanto maior o EBITDA de partida, mais o valor chega perto do teto descontado.`,
      fn: api => {
        const xs = []; for (let x=40; x<=260; x+=10) xs.push(x);
        return DL.C.lines({series:[{name:'valor hoje (Black)', pts:xs.map(x=>[x,black(P,x,P.T).v]), col:DL.SER[0]},{name:'payoff no ano 3', pts:[[40,0],[P.K,0],[P.K+P.cap/P.m,P.cap],[260,P.cap]], col:DL.SER[1], dash:[5,4]}],
          xmin:40, xmax:260, ymin:0, ymax:220, xt:[40,80,100,140,180,220,260], yt:[0,50,100,150,200], xf:v=>String(v), yf:v=>nf(v,0), tf:v=>nf(v,1), xl:'EBITDA (R$ mi): do ano 3 (payoff) ou de partida E₀ (valor)', yl:'R$ mi',
          points:[{x:P.E0, y:B.bs.v, col:DL.SER[0], label:'hoje '+nf(B.bs.v), dx:8, dy:12}]})(api);
      }},
    {name:'Pagamento e colchão', prov:'calc', note:`<b>Cálculo exato</b> da árvore de 3 passos sob a medida <b>real</b> (g_P 10% a.a., probabilidade de alta ${nf(B.pP,3)}). Cada barra é o pagamento em um dos quatro EBITDAs possíveis do ano 3; a probabilidade real aparece ao passar o mouse. A linha tracejada é o colchão de liquidez de ${nf(P.cush,0)}: só o estado de EBITDA ${nf(nd[3].E)} (probabilidade ${pc(nd[3].pr)}) ultrapassa o colchão, em ${nf(B.short,0)}. A árvore é grosseira de propósito: com 4 estados as probabilidades são discretas; o pagamento esperado é ${nf(B.ePp)}.`,
      fn: api => DL.C.bars({cats:nd.map(x=>'EBITDA '+nf(x.E,0)), series:[{name:'pagamento no ano 3', vals:nd.map(x=>x.pay), colf:i=>nd[i].pay>0?'#c9962c':DL.SER[0]}], horiz:false, max:230, min:0, ref:{v:P.cush,label:'colchão'}, fmt:v=>nf(v,1), axf:v=>nf(v,0), yl:'R$ mi', tipx:i=>'probabilidade real: '+pc(nd[i].pr)+(nd[i].pay>P.cush?'<br>acima do colchão: '+nf(nd[i].pay-P.cush):'')})(api)}
  ],
  cards:{
    oque:'Parte do preço de aquisição que só é paga se o alvo entregar uma meta (aqui, EBITDA acima de 100 no ano 3). Do ponto de vista financeiro é uma <b>opção</b>: tem valor hoje e um custo de caixa incerto amanhã.',
    intuicao:'Como pagar o corretor só se a venda sair: o comprador divide o risco com o vendedor, mas assume uma conta que pode chegar no pior momento. O banco confere se o caixa chega.',
    quando:'Aquisições com incerteza sobre o desempenho do alvo (fintechs, carteiras, gestoras): precificar o passivo contingente, planejar a liquidez do ano do pagamento e negociar o teto com a área financeira do Banco.',
    limite:'O EBITDA não é um ativo negociado: o crescimento ajustado ao risco (6%) e a volatilidade (25%) são premissas, não preços. A árvore de 3 passos é grosseira (12% acima do valor contínuo); contratos reais têm metas por ano, mecanismos de ajuste e disputas contábeis. Não modela manipulação do EBITDA pelo vendedor, que é o risco clássico de agência nos earn-outs.',
    custo:'Baixo para calcular (a árvore e a fórmula de Black rodam em milissegundos). O custo está em estimar a volatilidade do EBITDA do alvo, redigir a definição de EBITDA no contrato e reservar liquidez para o pior caso.'
  },
  refs:[
    {k:'paper', t:'Kohers, N.; Ang, J. (2000). Earnouts in Mergers: Agreeing to Disagree and Agreeing to Stay. Journal of Business, 73(3), 445–476.'},
    {k:'paper', t:'Datar, S.; Frankel, R.; Wolfson, M. (2001). Earnouts: The Effects of Adverse Selection and Agency Costs on Acquisition Techniques. Journal of Law, Economics, and Organization, 17(1), 201–238.'},
    {k:'paper', t:'Black, F.; Scholes, M. (1973). The Pricing of Options and Corporate Liabilities. Journal of Political Economy, 81(3), 637–654.', u:'https://doi.org/10.1086/260062'}
  ],
  books:[['rosenbaum','Estrutura de uma aquisição: preço à vista, pagamento contingente e retorno do comprador'],['damodaran','Avaliação de opções e do valor da flexibilidade'],['dixit','Opções sobre fluxos que não são negociados e valor da espera']]
});
function K2c(){ return P.K+P.cap/P.m; }
})();
