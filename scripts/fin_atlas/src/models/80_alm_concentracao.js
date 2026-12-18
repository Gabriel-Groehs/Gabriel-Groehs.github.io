/* Concentração de funding — BCBS (2013), Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools (bcbs238),
   ferramentas de monitoramento: concentração por contraparte significante e por instrumento/produto (limiar de 1% do balanço total, bcbs238; balanço 2.810 do Banco do LCR/NSFR).
   O HHI e o limite interno de 4% por contraparte são convenções de mercado/ILUSTRATIVAS, não regras do BCBS.
   Exemplo: o Banco do LCR/NSFR (R$ mi). Passivo com terceiros 2.550 = depósitos 2.250 + letras financeiras 300 (o PL de 260 fica fora).
   Produtos: varejo estável 800, varejo menos estável 500, empresas não operacionais 600, operacionais 200, instituições financeiras 150, LF 300.
   20 maiores contrapartes (ASSUMIDAS): 120, 95, 80, 70, 62, 55, 48, 42, 38, 34, 30, 27, 25, 23, 21, 19, 18, 17, 16, 15; o resto (1.695) em 8.000 contas iguais.
   As 8 maiores são empresas não operacionais (572 dos 600). LCR do Banco: HQLA 448; saídas 570 (empresas não operacionais 600 × 40% = 240); entradas 235; saídas líquidas 335.
   Se uma contraparte maior sai por inteiro, sua saída vai de 40% a 100% do saldo. Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const TOP = [120,95,80,70,62,55,48,42,38,34,30,27,25,23,21,19,18,17,16,15];
const PROD = [{nm:'Varejo estável',v:800},{nm:'Varejo menos estável',v:500},{nm:'Empresas não operacionais',v:600},{nm:'Depósitos operacionais',v:200},{nm:'Instituições financeiras',v:150},{nm:'Letras financeiras',v:300}];
const F = PROD.reduce((s, x) => s + x.v, 0), NREST = 8000, SIG = .01, LIMI = .04, BAL = 2810;   /* balanço total do Banco (LCR/NSFR); base do limiar de significância */
const HQLA = 448, S0 = 570, ENT = 235, SL0 = S0 - ENT, RC = .4, KMAX = 8;
const top = k => TOP.slice(0, k).reduce((s, x) => s + x, 0);
const REST = F - top(20);
const hhiTop = TOP.reduce((s, x) => s + 1e4 * Math.pow(x / F, 2), 0), hhiRest = 1e4 * Math.pow(REST / F, 2) / NREST, HHI = hhiTop + hhiRest;
const PS = PROD.map(x => Object.assign({}, x, {s:x.v / F, h:1e4 * Math.pow(x.v / F, 2)})), HP = PS.reduce((s, x) => s + x.h, 0);
const NSIG = TOP.filter(x => x >= SIG * BAL).length, VSIG = TOP.filter(x => x >= SIG * BAL).reduce((s, x) => s + x, 0);
function lcr(k) { const S = S0 + (1 - RC) * top(k), E = Math.min(ENT, .75 * S), SL = S - E; return {S, E, SL, lcr:HQLA / SL, extra:(1 - RC) * top(k)}; }
const L0 = lcr(0), L1 = lcr(1), L2 = lcr(2), L3 = lcr(3);
let KB = 0; while (lcr(KB).lcr >= 1) KB++;
const ADD3 = L3.SL - HQLA;
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'concentracao', name:'Concentração', full:'Concentração de funding: maiores depositantes, HHI e o efeito da saída do maior no LCR', year:2013,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools (bcbs238)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`Os 10 maiores depositantes do Banco somam ${pc(top(10)/F)} do passivo; o HHI por contraparte é só ${nf(HHI,0)}, mas o HHI por produto chega a ${nf(HP,0)}. Se o maior sair, o LCR vai de ${pc(L0.lcr)} a ${pc(L1.lcr)}; com os dois maiores, ${pc(L2.lcr)}.`,
  diaTitle:'Maiores contrapartes → top-N → HHI por contraparte e por produto → significantes → saída dos maiores → LCR',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. maiores contrapartes ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'20 MAIORES CONTRAPARTES',tw:tw('20 MAIORES CONTRAPARTES'),s:0,n:0,hot:[0]});
    g += L(34,50,'saldo por contraparte (R$ mi)',0,{c:'tmb'});
    const by = 180, ks = .78;
    TOP.forEach((v,i)=>{ const x = 40 + i * 13, sg = v >= SIG * BAL;
      g += rc(x,by-v*ks,10,v*ks,0,sg?HUE[0]:'#b9c3ce',.9);
      if (i < 3) g += T(x+5,by-v*ks-4,nf(v,0),0,{size:9});
      if (i === 0 || (i + 1) % 5 === 0) g += T(x+5,by+12,String(i+1),0,{c:'t2',size:9}); });
    g += ln(36,by,304,by,0) + ln(36,by-SIG*BAL*ks,304,by-SIG*BAL*ks,0,'3 3','#c2416b');
    g += Rr(304,by-SIG*BAL*ks-4,`1% = ${nf(SIG*BAL,1)}`,0,{c:'t2',size:9});
    g += L(34,208,`azul: acima de 1% (${NSIG} contrapartes); cinza: abaixo`,0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. top-N ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'CONCENTRAÇÃO TOP-N',tw:tw('CONCENTRAÇÃO TOP-N'),s:1,n:1,hot:[1]});
    g += L(346,50,'grupo',1,{c:'tmb'}) + Rr(476,50,'saldo',1,{c:'tmb'}) + Rr(534,50,'% passivo',1,{c:'tmb'});
    g += ln(342,56,618,56,1);
    [['Maior',1],['5 maiores',5],['10 maiores',10],['20 maiores',20]].forEach(([nm,k],i)=>{ const y = 74 + i * 18, sh = top(k) / F;
      g += L(346,y,nm,1,{c:'t1',size:10.5}) + Rr(476,y,nf(top(k),0),1) + Rr(534,y,pc(sh),1,{c:'tmb'}) + rc(542,y-8,sh*220,9,1,HUE[1],.85); });
    g += ln(342,148,618,148,1);
    g += L(346,164,`resto: ${nf(REST,0)} em ${nf(NREST,0)} contas pequenas`,1,{c:'t1'});
    g += L(346,182,`limite interno ilustrativo: ${pc(LIMI,0)} por contraparte`,1,{c:'t1'});
    g += L(346,200,`o maior (${pc(TOP[0]/F)}) excede o limite`,1,{c:'tmb',size:10});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. HHI por contraparte ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'HHI POR CONTRAPARTE',tw:tw('HHI POR CONTRAPARTE'),s:2,n:2,hot:[2]});
    g += L(660,52,'HHI = 10⁴ · Σ sᵢ²   (sᵢ = saldo / passivo)',2,{c:'t1'});
    g += L(660,76,'20 maiores',2,{c:'t1'}) + Rr(928,76,nf(hhiTop,1),2) + L(660,94,`resto (${nf(NREST,0)} contas iguais)`,2,{c:'t1'}) + Rr(928,94,nf(hhiRest,1),2);
    g += ln(656,102,934,102,2);
    g += L(660,118,'HHI por contraparte',2,{c:'tmb'}) + Rr(928,118,nf(HHI,1),2,{c:'tmb'});
    g += L(660,136,'número efetivo = 10⁴ / HHI',2,{c:'t1'}) + Rr(928,136,nf(1e4/HHI,0)+' contrapartes',2);
    const hx = v => 664 + v / 2500 * 250;
    g += rc(664,152,250,9,2,'#e3e8ee',1) + ln(hx(1500),148,hx(1500),166,2,'2 2','#6f7f90') + rc(664,152,Math.max(2,HHI/2500*250),9,2,HUE[3],.95);
    g += T(664,177,'0',2,{c:'t2',size:9,a:'start'}) + T(hx(1500),177,'1.500',2,{c:'t2',size:9}) + T(914,177,'2.500',2,{c:'t2',size:9,a:'end'});
    g += L(660,196,'limiares de 1.500 e 2.500: convenção de mercado',2,{c:'t2',size:9.5});
    g += L(660,210,'(ilustrativa), não é regra do BCBS',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. HHI por produto ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'HHI POR PRODUTO',tw:tw('HHI POR PRODUTO'),s:3,n:3,hot:[3]});
    g += L(34,264,'produto',3,{c:'tmb'}) + Rr(212,264,'saldo',3,{c:'tmb'}) + Rr(256,264,'s',3,{c:'tmb'}) + Rr(302,264,'10⁴·s²',3,{c:'tmb'});
    g += ln(30,270,306,270,3);
    PS.forEach((x,i)=>{ const y = 285 + i * 14;
      g += L(34,y,x.nm.replace('Empresas não operacionais','Empresas não operac.').replace('Depósitos operacionais','Depósitos operac.').replace('Instituições financeiras','Inst. financeiras'),3,{c:'t1'}) + Rr(212,y,nf(x.v,0),3) + Rr(256,y,pc(x.s,0),3,{c:'t2'}) + Rr(302,y,nf(x.h,0),3); });
    g += ln(30,372,306,372,3);
    g += L(34,388,'HHI por produto',3,{c:'tmb'}) + Rr(302,388,nf(HP,0),3,{c:'tmb'});
    g += D.box({x:34,y:396,w:268,h:26,t:`HHI ${nf(HP,0)}: ${nf(HP/HHI,0)}× o das contrapartes`,s:3,n:3,badge:false,c:'gold',fs:12,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. significantes ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'CONTRAPARTES SIGNIFICANTES',tw:tw('CONTRAPARTES SIGNIFICANTES'),s:4,n:4,hot:[4]});
    g += L(346,266,`significante: saldo ≥ 1% do balanço (${nf(SIG*BAL,1)})`,4,{c:'t1'});
    TOP.forEach((v,i)=>{ const sg = v >= SIG * BAL, x = 346 + i * 13.4;
      g += `<rect x="${x}" y="276" width="11" height="11" rx="2" fill="${sg?HUE[4]:'#e3e8ee'}" fill-opacity="${sg?.85:1}" ${D.dat({s:4,n:4,hot:[4]})}/>`; });
    g += L(346,306,`contrapartes significantes: ${NSIG}`,4,{c:'tmb'}) + Rr(614,306,nf(VSIG,0),4,{c:'tmb'});
    g += L(346,322,`participação no passivo`,4,{c:'t1'}) + Rr(614,322,pc(VSIG/F),4);
    g += L(346,338,`${NSIG+1}ª maior: ${nf(TOP[NSIG],0)} = ${pc(TOP[NSIG]/BAL,2)} do balanço, abaixo`,4,{c:'t1'});
    g += L(346,354,'produtos significantes: os 6 (todos ≥ 1%)',4,{c:'t1'});
    g += D.box({x:346,y:372,w:268,h:48,t:`${NSIG} contrapartes · ${pc(VSIG/F)}`,sub:'acima de 1% do balanço: relatar ao supervisor',s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. saída do maior ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'SAÍDA DO MAIOR DEPOSITANTE',tw:tw('SAÍDA DO MAIOR DEPOSITANTE'),s:5,n:5,hot:[5]});
    g += L(660,264,'R$ mi',5,{c:'tmb'}) + Rr(826,264,'padrão',5,{c:'tmb'}) + Rr(928,264,'maior sai',5,{c:'tmb'});
    g += ln(656,270,934,270,5);
    [['saídas brutas',L0.S,L1.S],['− entradas',L0.E,L1.E],['saídas líquidas',L0.SL,L1.SL],['HQLA',HQLA,HQLA]].forEach(([nm,a,b],i)=>{ const y = 286 + i * 16;
      g += L(660,y,nm,5,{c:i===2?'tmb':'t1'}) + Rr(826,y,nf(a,1),5,{c:i===2?'tmb':'tm'}) + Rr(928,y,nf(b,1),5,{c:i===2?'tmb':'tm'}); });
    g += ln(656,346,934,346,5);
    g += L(660,360,`o maior (${nf(TOP[0],0)}): saída de ${nf(RC*100,0)}% (${nf(TOP[0]*RC,0)}) passa a 100% (${nf(TOP[0],0)})`,5,{c:'t1',size:9.5});
    g += D.box({x:660,y:372,w:268,h:48,t:`LCR ${pc(L0.lcr)} → ${pc(L1.lcr)}`,sub:`+${nf(L1.extra,0)} de saída; ainda acima de 100%`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. saída dos k maiores ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'SAÍDA DOS K MAIORES · LCR',tw:tw('SAÍDA DOS K MAIORES · LCR'),s:6,n:6,hot:[6]});
    const sx = k => 64 + k * 38, sy = v => 568 - (v - 60) * .86;
    g += ln(58,568,372,568,6) + ln(58,sy(100),372,sy(100),6,'3 3','#6f7f90') + ln(58,480,58,568,6);
    g += Rr(52,sy(100)+3,'100%',6,{c:'t2',size:9}) + Rr(52,sy(130)+3,'130%',6,{c:'t2',size:9});
    for (let k = 0; k <= 8; k += 2) g += T(sx(k),581,String(k),6,{c:'t2',size:9});
    const pts = []; for (let k = 0; k <= KMAX; k++) pts.push(`${sx(k).toFixed(1)},${sy(lcr(k).lcr * 100).toFixed(1)}`);
    g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${HUE[6]}" stroke-width="2.2" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += `<circle cx="${sx(0)}" cy="${sy(L0.lcr*100)}" r="4" fill="${HUE[5]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(0)+7,sy(L0.lcr*100)-5,pc(L0.lcr),6,{c:'tmb',size:9.5});
    g += `<circle cx="${sx(KB)}" cy="${sy(lcr(KB).lcr*100)}" r="4" fill="${HUE[4]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(KB)+7,sy(lcr(KB).lcr*100)+23,`${pc(lcr(KB).lcr)} com ${KB}`,6,{c:'tmb',size:9.5});
    g += L(392,478,'LCR com os k maiores saindo por inteiro',6,{c:'tmb'});
    [1,2,3].forEach((k,i)=>{ const y = 498 + i * 16, q = lcr(k);
      g += L(392,y,`k = ${k}: saem ${nf(top(k),0)}`,6,{c:'t1'}) + Rr(612,y,`LCR ${pc(q.lcr)}`,6,{c:q.lcr<1?'tmb':'tm'}); });
    g += L(392,552,`ruptura com k = ${KB}; para suportar k = 3,`,6,{c:'t1'}) + L(392,568,`faltam ${nf(ADD3,0)} de HQLA (${nf(L3.SL,0)} ≥ ${nf(HQLA,0)}).`,6,{c:'t1'});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'HHI  índice de Herfindahl-Hirschman (0 a 10⁴)',0,{c:'t2'}) + L(660,494,'top-N  participação dos N maiores no passivo',0,{c:'t2'}) + L(660,510,'significante  saldo ≥ 1% do balanço total',0,{c:'t2'}) + L(660,526,'k  nº de maiores que retiram todo o saldo',0,{c:'t2'});
    g += L(660,545,'Contrapartes e limites ilustrativos.',0,{c:'t2',size:10}) + L(660,570,'Banco do LCR; passivo de 2.550, em R$ milhões.',0,{c:'t2',size:10}) + L(660,583,'Os 8 maiores: empresas não operacionais.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Maiores contrapartes', d:'$s_i=V_i/F$', cap:`O passivo do Banco com terceiros é <b>R$ ${nf(F,0)} mi</b> (depósitos ${nf(F-300,0)} e letras financeiras 300). As 20 maiores contrapartes somam ${nf(top(20),0)}; a maior tem ${nf(TOP[0],0)} (${pc(TOP[0]/F)}) e as 8 maiores, todas empresas não operacionais, ${nf(top(8),0)}. Os saldos são premissas ilustrativas.`,
      sym:[['V_i','saldo da contraparte i'],['F','passivo total com terceiros'],['s_i','participação da contraparte i']], ex:`s_1=\\dfrac{${tx(TOP[0],0)}}{${tx(F,0)}}=${tx(TOP[0]/F*100,2)}\\%`},
    {t:'Top-N', d:'$C_N=\\sum_{i\\le N}s_i$', cap:`A razão de concentração mede quanto os maiores respondem: o maior, <b>${pc(TOP[0]/F)}</b>; os 5 maiores, ${pc(top(5)/F)}; os <b>10 maiores, ${pc(top(10)/F)}</b>; os 20 maiores, ${pc(top(20)/F)}. Com um limite interno ilustrativo de ${pc(LIMI,0)} por contraparte, o maior (${pc(TOP[0]/F)}) já o excede, mesmo com o conjunto pulverizado.`,
      sym:[['C_N','razão de concentração dos N maiores'],['N','10 ou 20 contrapartes']], ex:`C_{10}=\\dfrac{${tx(top(10),0)}}{${tx(F,0)}}=${tx(top(10)/F*100,1)}\\%`},
    {t:'HHI contrapartes', d:'$HHI=10^4\\sum s_i^2$', cap:`O índice de Herfindahl-Hirschman soma o quadrado das participações (escala de 0 a 10.000). Contrapartes: <b>${nf(HHI,1)}</b> (20 maiores ${nf(hhiTop,1)} mais ${nf(hhiRest,1)} do resto em ${nf(NREST,0)} contas), o equivalente a ${nf(1e4/HHI,0)} contrapartes iguais. Muito abaixo de 1.500, limiar de mercado ilustrativo: nenhum nome domina.`,
      sym:[['HHI','índice de Herfindahl-Hirschman (0 a 10.000)'],['1/HHI','número efetivo de contrapartes']], ex:`HHI=${tx(hhiTop,1)}+${tx(hhiRest,1)}=${tx(HHI,1)}`},
    {t:'HHI por produto', d:'$HHI_{prod}=10^4\\sum s_p^2$', cap:`O mesmo índice por <b>produto</b> dá ${nf(HP,0)}: varejo estável (${pc(PS[0].s,0)}), empresas não operacionais (${pc(PS[2].s,0)}) e varejo menos estável (${pc(PS[1].s,0)}) pesam muito. É ${nf(HP/HHI,0)} vezes o das contrapartes: a carteira é pulverizada em nomes, mas concentrada em poucos tipos de captação, que reagem ao mesmo choque.`,
      sym:[['s_p','participação do produto p no passivo']], ex:`HHI_{prod}=10^4\\,(0{,}314^2+0{,}196^2+\\dots)=${tx(HP,0)}`},
    {t:'Significantes', d:'$s_i\\ge1\\%$', cap:`O BCBS pede monitorar contrapartes e produtos significantes, a partir de 1% do balanço total (R$ ${nf(SIG*BAL,1)} mi de R$ ${nf(BAL,0)} mi). O Banco tem <b>${NSIG} contrapartes significantes</b>, com ${nf(VSIG,0)} (${pc(VSIG/F)} do passivo); a ${NSIG+1}ª maior, ${nf(TOP[NSIG],0)} (${pc(TOP[NSIG]/BAL,2)} do balanço), fica logo abaixo. Os 6 produtos são significantes. É o relatório de concentração ao supervisor.`,
      sym:[['1\\%','limiar de significância (monitoramento do BCBS)']], ex:`${tx(SIG*BAL,1)}\\le V_i:\\ i=1,\\dots,${NSIG};\\ \\sum=${tx(VSIG,0)}=${tx(VSIG/F*100,1)}\\%`, ms:5000},
    {t:'Saída do maior', d:'$\\Delta S=(1-r)\\,V_1$', cap:`No LCR, os depósitos de empresas saem 40%. Se o maior (${nf(TOP[0],0)}) retirar <b>tudo</b>, a saída sobe ${nf(L1.extra,0)}: saídas líquidas de ${nf(L0.SL,0)} para ${nf(L1.SL,0)} e LCR de ${pc(L0.lcr)} para <b>${pc(L1.lcr)}</b>. Ainda cumpre 100%, mas o colchão encolhe de ${nf(HQLA-L0.SL,0)} para ${nf(HQLA-L1.SL,0)}.`,
      sym:[['r','fator de saída padrão (40%)'],['V_1','saldo do maior depositante']], ex:`\\Delta S=0{,}60\\times${tx(TOP[0],0)}=${tx(L1.extra,0)};\\ LCR=\\dfrac{${tx(HQLA,0)}}{${tx(L1.SL,0)}}=${tx(L1.lcr*100,1)}\\%`, ms:5200},
    {t:'Saída dos k maiores', d:'$LCR(k)=HQLA/SL(k)$', cap:`Com os <b>2 maiores</b> saindo (${nf(top(2),0)}), as saídas líquidas vão a ${nf(L2.SL,0)} e o LCR cai a <b>${pc(L2.lcr)}</b>, abaixo de 100%. Para sobreviver aos 3 maiores (${nf(top(3),0)}), seriam necessários ${nf(L3.SL,0)} de HQLA, ${nf(ADD3,0)} a mais. Concentração vira exigência de liquidez.`,
      sym:[['k','número de maiores que saem por inteiro'],['SL_0','saídas líquidas de partida']], ex:`LCR(2)=\\dfrac{${tx(HQLA,0)}}{${tx(L0.SL,0)}+0{,}60\\times${tx(top(2),0)}}=${tx(L2.lcr*100,1)}\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'s_i=\\dfrac{V_i}{F}', lbl:'participação de cada contraparte no passivo'},
    {n:1, tex:'C_N=\\sum_{i\\le N}s_{(i)}', lbl:'razão de concentração dos N maiores'},
    {n:2, tex:'HHI=10^4\\sum_i s_i^2', lbl:'índice de Herfindahl-Hirschman por contraparte'},
    {n:3, tex:'HHI_{prod}=10^4\\sum_p s_p^2', lbl:'o mesmo índice por produto'},
    {n:4, tex:'s_i\\ge1\\%\\;\\Rightarrow\\;\\text{significante}', lbl:'limiar de monitoramento (BCBS)'},
    {n:5, tex:'\\Delta S=(1-r)\\,V_1', lbl:'saída adicional se o maior retira tudo (r = 40%)'},
    {n:6, tex:'LCR(k)=\\dfrac{HQLA}{SL_0+(1-r)\\sum_{i\\le k}V_i}', lbl:'LCR com os k maiores saindo'}
  ],
  charts:[
    {name:'Concentração acumulada', prov:'calc', note:`<b>Cálculo exato</b> sobre as 20 maiores contrapartes (saldos assumidos): participação acumulada no passivo de ${nf(F,0)}. k = 10: ${pc(top(10)/F)}; k = 20: ${pc(top(20)/F)}.`,
      fn: api => { const pts = TOP.map((_, i)=>[i + 1, top(i + 1) / F * 100]);
        return DL.C.lines({series:[{name:'participação acumulada', pts, col:DL.SER[0], w:2.4}],
          xmin:1, xmax:20, ymin:0, ymax:40, xt:[1,5,10,15,20], yt:[0,10,20,30,40], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'k maiores contrapartes', yl:'% do passivo',
          points:[{x:10, y:top(10)/F*100, col:DL.SER[0], label:pc(top(10)/F), dx:8, dy:14},{x:20, y:top(20)/F*100, col:DL.SER[4], label:pc(top(20)/F), dx:-8, dy:-8, align:'right'}]})(api); }},
    {name:'LCR × maiores que saem', prov:'calc', note:`<b>Cálculo exato</b>: LCR com os k maiores saindo por inteiro (100% no lugar de 40%), HQLA de ${nf(HQLA,0)}. Ruptura com k = ${KB}: ${pc(lcr(KB).lcr)}.`,
      fn: api => { const pts = []; for (let k = 0; k <= KMAX; k++) pts.push([k, lcr(k).lcr * 100]);
        return DL.C.lines({series:[{name:'LCR', pts, col:DL.SER[0], w:2.4},{name:'mínimo 100%', pts:[[0,100],[KMAX,100]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:0, xmax:KMAX, ymin:50, ymax:150, xt:[0,2,4,6,8], yt:[50,75,100,125,150], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'k maiores depositantes que saem por inteiro', yl:'LCR',
          points:[{x:0, y:L0.lcr*100, col:DL.SER[0], label:pc(L0.lcr), dx:8, dy:-8},{x:KB, y:lcr(KB).lcr*100, col:DL.SER[4], label:pc(lcr(KB).lcr), dx:8, dy:16}]})(api); }}
  ],
  cards:{
    oque:'Medidas de concentração do funding: participação dos maiores depositantes, índice de Herfindahl-Hirschman por contraparte e por produto, e contrapartes significantes (a partir de 1% do balanço total), que o BCBS lista como ferramentas de monitoramento.',
    intuicao:'Funding concentrado é uma ponte sobre poucos pilares: no dia comum aguenta, mas a saída de um pilar derruba o LCR. O HHI diz quantos pilares existem.',
    quando:'Monitoramento diário da tesouraria, limites por contraparte e por produto, relatório ao supervisor e decisão de diversificar a captação (varejo, LF de prazos distintos, mais investidores).',
    limite:'Contrapartes e saldos são premissas ilustrativas; o HHI e o limite de 4% são convenções, não regras do BCBS. Os grupos econômicos, a moeda, a correlação entre depositantes e a saída parcial não entram; o LCR é o do Banco, sem outros efeitos.',
    custo:'Baixo no cálculo (ordenar saldos e somar quadrados); o trabalho está em consolidar clientes por grupo econômico e em manter o cadastro de contrapartes e produtos limpo, todos os dias.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2013). Basel III: The Liquidity Coverage Ratio and Liquidity Risk Monitoring Tools. bcbs238. Bank for International Settlements.'}
  ],
  books:[['choudhry','Estrutura de funding, diversificação e risco de concentração'],['bessis','Risco de liquidez e de funding do banco']]
});
})();
