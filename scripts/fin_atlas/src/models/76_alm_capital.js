/* Planejamento de capital (ICAAP) com teste de estresse — BCBS (2009), Principles for Sound Stress Testing Practices and Supervision;
   mínimos e colchões do Basel III (BCBS, 2017, Basel III: Finalising Post-Crisis Reforms, d424, e framework de 2010/11): CET1 mínimo 4,5% do RWA + colchão de conservação 2,5% = 7,0%.
   A META INTERNA de 9,0% (2,0 p.p. de colchão de gestão acima do mínimo com colchão) é premissa ILUSTRATIVA do autor, como todo o resto dos números.
   Exemplo: o Banco do NSFR (capital 260, todo CET1; EAD 2.170 = crédito 1.770 + limites não usados 400 do NSFR; R$ mi). RWA 2.000 = crédito 1.600 + mercado 50 + operacional 350 (premissa).
   Projeção de 3 anos: RWA e EAD crescem g; perda esperada = EAD × PD × LGD; PPNR = p × RWA; IR de 40% só sobre lucro; dividendos = payout × lucro positivo.
   Base: PD 3,0%, LGD 45%, g 8%, p 3,6%, payout 40%. Estresse: PD 7%, 10%, 6%; LGD 55%; g 3%; PPNR −15%; payout 40%. Ações: payout 0 e RWA parado.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const CET0 = 260, RWC = 1600, RWM = 50, RWO = 350, RWA0 = RWC + RWM + RWO, EAD0 = 2170, TAU = .40, MIN = .07, TGT = .09;
const SCN = {
  base:{nm:'Base', pd:[.03,.03,.03], lgd:.45, g:[.08,.08,.08], p:.036, pay:[.4,.4,.4]},
  st:{nm:'Estresse', pd:[.07,.10,.06], lgd:.55, g:[.03,.03,.03], p:.036 * .85, pay:[.4,.4,.4]},
  act:{nm:'Estresse com ações', pd:[.07,.10,.06], lgd:.55, g:[0,0,0], p:.036 * .85, pay:[0,0,0]}
};
function run(s, k) {
  k = k === undefined ? 1 : k; let cet = CET0, rwa = RWA0, ead = EAD0; const y = [];
  for (let t = 0; t < 3; t++) {
    rwa *= 1 + s.g[t]; ead *= 1 + s.g[t];
    const el = ead * s.pd[t] * k * s.lgd, pp = s.p * rwa, pbt = pp - el, ni = pbt > 0 ? pbt * (1 - TAU) : pbt, div = s.pay[t] * Math.max(ni, 0), c0 = cet;
    cet += ni - div; y.push({rwa, ead, el, pp, pbt, ni, div, c0, cet, r:cet / rwa, sob:cet - TGT * rwa, mn:cet - MIN * rwa});
  }
  const ix = y.reduce((b, x, i) => x.r < y[b].r ? i : b, 0);
  return {y, worst:y[ix].r, wi:ix, r:[CET0 / RWA0].concat(y.map(x => x.r))};
}
const R = {base:run(SCN.base), st:run(SCN.st), act:run(SCN.act)};
const kstar = (() => { let lo = 0, hi = 10; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (run(SCN.st, m).worst > MIN ? lo = m : hi = m); } return lo; })();
const kA = (() => { let lo = 0, hi = 10; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (run(SCN.act, m).worst > MIN ? lo = m : hi = m); } return lo; })();
const sb = SCN.base, ss = SCN.st, r0 = CET0 / RWA0, B = R.base.y, S = R.st.y, A = R.act.y;
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'capital', name:'Capital (ICAAP)', full:'Planejamento de capital em três anos: CET1 no cenário base e no estresse contra o mínimo regulatório', year:2009,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Principles for Sound Stress Testing Practices and Supervision',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`O CET1 do Banco parte de ${pc(r0)} (R$ ${nf(CET0,0)} mi sobre RWA de ${nf(RWA0,0)}). No cenário base fica em ${pc(R.base.r[3])} em três anos; no estresse cai a ${pc(R.st.worst)}, acima do mínimo de ${pc(MIN)} e abaixo da meta de ${pc(TGT,0)}.`,
  diaTitle:'CET1 e RWA de hoje → drivers → lucro → capital → estresse → mínimo, meta e ações de gestão',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const row3 = (x0,cols,y,name,vals,n,o)=>L(x0,y,name,n,{c:(o&&o.c)||'t1'}) + vals.map((v,i)=>Rr(cols[i],y,v,n,{c:(o&&o.b)?'tmb':'tm'})).join('');
    const yrs = ['ano 1','ano 2','ano 3'];
    let g = '';
    /* ---------- 1. ponto de partida ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'PONTO DE PARTIDA',tw:tw('PONTO DE PARTIDA'),s:0,n:0,hot:[0]});
    g += L(34,52,'CET1 (capital principal)',0,{c:'t1'}) + Rr(306,52,nf(CET0,0),0,{c:'tmb'});
    g += L(34,68,'RWA total',0,{c:'t1'}) + Rr(306,68,nf(RWA0,0),0,{c:'tmb'});
    const kk = 270 / RWA0; let bx = 34;
    [['crédito',RWC,HUE[0]],['mercado',RWM,HUE[1]],['oper.',RWO,HUE[3]]].forEach(([t,v,c])=>{ g += rc(bx,76,v*kk-1,12,0,c,.85); bx += v*kk; });
    g += L(34,102,`crédito ${nf(RWC,0)} · mercado ${nf(RWM,0)} · operacional ${nf(RWO,0)}`,0,{c:'t2',size:9.5});
    g += ln(30,110,306,110,0);
    g += L(34,126,'índice CET1 = CET1 / RWA',0,{c:'t1'}) + Rr(306,126,pc(r0),0,{c:'tmb'});
    g += L(34,142,'mínimo: 4,5% + conservação 2,5%',0,{c:'t1'}) + Rr(306,142,pc(MIN),0,{c:'tmb'});
    g += L(34,158,'meta interna do ICAAP (ilustrativa)',0,{c:'t1'}) + Rr(306,158,pc(TGT),0,{c:'tmb'});
    g += L(34,178,'colchão sobre o mínimo',0,{c:'t1'}) + Rr(306,178,nf(CET0-MIN*RWA0,0),0) + L(34,194,'colchão sobre a meta',0,{c:'t1'}) + Rr(306,194,nf(CET0-TGT*RWA0,0),0);
    g += L(34,210,'capital do Banco do NSFR, todo CET1',0,{c:'t2',size:9.5});
    g += Bd(18,18,0) + D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    /* ---------- 2. drivers ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'DRIVERS · BASE × ESTRESSE',tw:tw('DRIVERS · BASE × ESTRESSE'),s:1,n:1,hot:[1]});
    g += L(346,50,'driver',1,{c:'tmb'}) + Rr(472,50,'base',1,{c:'tmb'}) + ['a1','a2','a3'].map((h,i)=>Rr([532,574,616][i],50,h,1,{c:'tmb'})).join('') + L(500,38,'estresse por ano',1,{c:'t2',size:9});
    g += ln(342,56,618,56,1);
    [['PD da carteira',[pc(sb.pd[0])],ss.pd.map(v=>pc(v,0))],['LGD',[pc(sb.lgd,0)],[1,1,1].map(()=>pc(ss.lgd,0))],['crescimento do RWA',[pc(sb.g[0],0)],[1,1,1].map(()=>pc(ss.g[0],0))],['PPNR / RWA',[pc(sb.p)],[1,1,1].map(()=>pc(ss.p,2))],['payout',[pc(sb.pay[0],0)],[1,1,1].map(()=>pc(ss.pay[0],0))]].forEach((r,i)=>{ const y = 74 + i * 17;
      g += L(346,y,r[0],1,{c:'t1'}) + Rr(472,y,r[1][0],1) + r[2].map((v,j)=>Rr([532,574,616][j],y,v,1,{c:'tmb'})).join(''); });
    g += ln(342,164,618,164,1);
    g += L(346,180,'perda esperada = EAD × PD × LGD',1,{c:'tmb'});
    g += L(346,196,`EAD ${nf(EAD0,0)}: crédito + limites do NSFR, cresce com o RWA`,1,{c:'t2',size:9.5});
    g += L(346,210,'PPNR: resultado antes de provisões; IR de 40%',1,{c:'t2',size:9.5});
    g += Bd(330,18,1) + D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    /* ---------- 3. resultado base ---------- */
    const c3 = [800,866,934], c4 = [190,250,306], c5 = [502,562,618];
    g += D.plate({x:644,y:18,w:300,h:200,label:'RESULTADO · BASE',tw:tw('RESULTADO · BASE'),s:2,n:2,hot:[2]});
    yrs.forEach((h,i)=>{ g += Rr(c3[i],50,h,2,{c:'tmb'}); });
    g += ln(654,56,934,56,2);
    [['PPNR',B.map(x=>nf(x.pp,1))],['− perda esperada',B.map(x=>nf(-x.el,1))],['resultado antes do IR',B.map(x=>nf(x.pbt,1))],['lucro líquido',B.map(x=>nf(x.ni,1)),1],['− dividendos (40%)',B.map(x=>nf(-x.div,1))],['lucro retido',B.map(x=>nf(x.ni-x.div,1)),1]].forEach((r,i)=>{ g += row3(660,c3,74+i*18,r[0],r[1],2,{b:r[2]}); });
    g += ln(654,178,934,178,2);
    g += L(660,194,`ROE sobre o CET1 inicial: ${pc(B[0].ni/CET0)}`,2,{c:'t1'}) + L(660,210,'PPNR 3,6% do RWA; perda esperada de 1,4% da carteira',2,{c:'t2',size:9.5});
    g += Bd(644,18,2) + D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    /* ---------- 4. capital base ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'CAPITAL E RWA · BASE',tw:tw('CAPITAL E RWA · BASE'),s:3,n:3,hot:[3]});
    yrs.forEach((h,i)=>{ g += Rr(c4[i],266,h,3,{c:'tmb'}); });
    g += ln(30,272,306,272,3);
    [['CET1 inicial',B.map(x=>nf(x.c0,1))],['+ lucro retido',B.map(x=>nf(x.ni-x.div,1))],['CET1 final',B.map(x=>nf(x.cet,1)),1],['RWA (+8% a.a.)',B.map(x=>nf(x.rwa,0))],['índice CET1',B.map(x=>pc(x.r,2)),1],['folga sobre a meta',B.map(x=>nf(x.sob,1))]].forEach((r,i)=>{ g += row3(34,c4,290+i*18,r[0],r[1],3,{b:r[2]}); });
    g += L(34,414,'crescer RWA a 8% consome capital: o índice cai devagar',3,{c:'t2',size:9.5});
    g += Bd(18,234,3) + D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    /* ---------- 5. estresse ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'ESTRESSE · 3 ANOS',tw:tw('ESTRESSE · 3 ANOS'),s:4,n:4,hot:[4]});
    yrs.forEach((h,i)=>{ g += Rr(c5[i],266,h,4,{c:'tmb'}); });
    g += ln(342,272,618,272,4);
    [['perda esperada',S.map(x=>nf(-x.el,1))],['lucro líquido',S.map(x=>nf(x.ni,1)),1],['CET1 final',S.map(x=>nf(x.cet,1)),1],['RWA (+3% a.a.)',S.map(x=>nf(x.rwa,0))],['índice CET1',S.map(x=>pc(x.r,2)),1],['folga sobre o mínimo',S.map(x=>nf(x.mn,1))]].forEach((r,i)=>{ g += row3(346,c5,290+i*18,r[0],r[1],4,{b:r[2]}); });
    g += L(346,414,'sem IR a recuperar: prejuízo entra inteiro no CET1',4,{c:'t2',size:9.5});
    g += Bd(330,234,4) + D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    /* ---------- 6. mínimo e ações ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'MÍNIMO, META E AÇÕES',tw:tw('MÍNIMO, META E AÇÕES'),s:5,n:5,hot:[5]});
    g += L(660,268,`pior índice, estresse (ano ${R.st.wi+1})`,5,{c:'t1'}) + Rr(928,268,pc(R.st.worst,2),5,{c:'tmb'});
    g += L(660,286,'sobre o mínimo de 7,0% (R$ mi)',5,{c:'t1'}) + Rr(928,286,nf(S[R.st.wi].mn,1),5);
    g += L(660,304,'falta para a meta de 9,0% (R$ mi)',5,{c:'t1'}) + Rr(928,304,nf(-S[R.st.wi].sob,1),5);
    g += L(660,326,'com ações (payout 0, RWA parado)',5,{c:'t1'}) + Rr(928,326,pc(R.act.worst,2),5,{c:'tmb'});
    g += L(660,344,`estresse reverso: PD × ${nf(kstar,2)} leva ao mínimo`,5,{c:'t1'});
    g += L(660,360,`com ações, PD × ${nf(kA,2)}`,5,{c:'t1'}) + L(660,376,'k multiplica PD do estresse (7%, 10%, 6%)',5,{c:'t2',size:9.5});
    g += D.box({x:660,y:384,w:268,h:38,t:'pior '+pc(R.st.worst,2)+' > '+pc(MIN),sub:`mantém o mínimo, mas fica ${nf((TGT-R.st.worst)*100,1)} p.p. abaixo da meta`,s:5,n:5,badge:false,c:'gold',fs:13.5,fs2:9.5});
    g += Bd(644,234,5);
    /* ---------- 7. gráfico ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'ÍNDICE CET1 × ANO',tw:tw('ÍNDICE CET1 × ANO'),s:5,n:5,hot:[5]});
    const sx = t => 100 + t * 125, sy = p => 556 - (p * 100 - 6) * 10;
    g += ln(70,556,480,556,5) + ln(70,470,70,556,5) + ln(70,sy(MIN),480,sy(MIN),5,'3 3','#c2416b') + ln(70,sy(TGT),480,sy(TGT),5,'3 3','#8a96a3');
    [8,10,12,14].forEach(v=>{ g += Rr(64,sy(v/100)+3,v+'%',5,{c:'t2',size:9}); });
    [0,1,2,3].forEach(t=>{ g += T(sx(t),570,t?'ano '+t:'hoje',5,{c:'t2',size:9}); });
    const pl = (r,col,w)=>`<polyline points="${r.map((v,t)=>`${sx(t)},${sy(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += pl(R.base.r,HUE[2],2.4) + pl(R.st.r,HUE[4],2.4) + pl(R.act.r,HUE[1],2.2);
    [[R.base,HUE[2],'base '],[R.st,HUE[4],'estresse '],[R.act,HUE[1],'com ações ']].forEach(([r,c,t])=>{ g += `<circle cx="${sx(3)}" cy="${sy(r.r[3]).toFixed(1)}" r="3.6" fill="${c}" ${D.dat({s:5,n:5,hot:[5]})}/>` + L(sx(3)+8,sy(r.r[3])+3,t+pc(r.r[3],1),5,{c:'t1',size:9.5}); });
    g += L(76,sy(MIN)-4,'mínimo 7,0% (4,5% + 2,5%)',5,{c:'tmb',size:9.5}) + L(76,sy(TGT)-4,'meta interna 9,0%',5,{c:'t2',size:9.5});
    g += Bd(18,446,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'CET1  capital principal de nível 1',0,{c:'t2'}) + L(660,494,'RWA  ativos ponderados pelo risco',0,{c:'t2'}) + L(660,510,'PPNR  resultado antes de provisões',0,{c:'t2'}) + L(660,526,'ICAAP  avaliação interna da adequação de capital',0,{c:'t2'});
    g += L(660,545,'Cenários e meta ilustrativos; Banco fictício.',0,{c:'t2',size:10}) + L(660,563,'Mínimos de 4,5% e 2,5% conforme o Basel III.',0,{c:'t2',size:10}) + L(660,581,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Ponto de partida', d:'$\\dfrac{CET1}{RWA}$', cap:`O Banco tem <b>CET1 de R$ ${nf(CET0,0)} mi</b> sobre RWA de ${nf(RWA0,0)} (crédito ${nf(RWC,0)}, mercado ${nf(RWM,0)}, operacional ${nf(RWO,0)}): <b>${pc(r0)}</b>. O mínimo é de ${pc(MIN)} (4,5% + 2,5% de conservação); a meta interna de ${pc(TGT,0)} é ilustrativa. O colchão sobre o mínimo é de ${nf(CET0-MIN*RWA0,0)}.`,
      sym:[['CET1','capital principal de nível 1'],['RWA','ativos ponderados pelo risco']], ex:`\\dfrac{${tx(CET0,0)}}{${tx(RWA0,0)}}=${tx(r0*100,1)}\\%;\\ ${tx(CET0,0)}-7\\%\\times${tx(RWA0,0)}=${tx(CET0-MIN*RWA0,0)}`},
    {t:'Drivers', d:'$EL=EAD\\cdot PD\\cdot LGD$', cap:`O ICAAP projeta três anos com drivers por cenário. No base: PD de ${pc(sb.pd[0])}, LGD de ${pc(sb.lgd,0)}, RWA crescendo ${pc(sb.g[0],0)} e PPNR de ${pc(sb.p)} do RWA. No estresse: PD de ${pc(ss.pd[0],0)}, ${pc(ss.pd[1],0)} e ${pc(ss.pd[2],0)}, LGD de ${pc(ss.lgd,0)}, RWA em ${pc(ss.g[0],0)} e PPNR 15% menor.`,
      sym:[['EAD','exposição na inadimplência: carteira de 2.170'],['PD,\\ LGD','probabilidade de inadimplência e perda dado inadimplência']], ex:`EL_1^{base}=${tx(B[0].ead,1)}\\times3{,}0\\%\\times45\\%=${tx(B[0].el,1)}`},
    {t:'Resultado base', d:'$NI=(PPNR-EL)(1-\\tau)$', cap:`Ano 1: PPNR de ${nf(B[0].pp,1)} menos perda esperada de ${nf(B[0].el,1)} dá ${nf(B[0].pbt,1)} antes do IR; com 40% de imposto, o <b>lucro é ${nf(B[0].ni,1)}</b> (ROE de ${pc(B[0].ni/CET0)}). Paga-se 40% em dividendos e retêm-se ${nf(B[0].ni-B[0].div,1)}. Os anos 2 e 3 repetem a conta com RWA e EAD maiores.`,
      sym:[['\\tau','alíquota de IR: 40%, só sobre lucro'],['PPNR','pre-provision net revenue']], ex:`NI_1=(${tx(B[0].pp,1)}-${tx(B[0].el,1)})\\times0{,}60=${tx(B[0].ni,1)}`},
    {t:'Capital e RWA', d:'$CET1_t=CET1_{t-1}+NI_t-D_t$', cap:`O CET1 soma o lucro retido: ${nf(CET0,0)} → ${nf(B[0].cet,1)} → ${nf(B[1].cet,1)} → <b>${nf(B[2].cet,1)}</b>. Mas o RWA cresce 8% ao ano, de ${nf(RWA0,0)} a ${nf(B[2].rwa,0)}, e o índice cai de ${pc(r0)} a <b>${pc(B[2].r,2)}</b>: o banco cresce mais depressa que o capital gerado, ainda com ${nf(B[2].sob,1)} sobre a meta.`,
      sym:[['D_t','dividendos = payout × lucro positivo']], ex:`\\dfrac{${tx(B[2].cet,1)}}{${tx(B[2].rwa,0)}}=${tx(B[2].r*100,2)}\\%`, ms:4800},
    {t:'Estresse', d:'$PD\\uparrow,\\ LGD\\uparrow,\\ PPNR\\downarrow$', cap:`No estresse a perda esperada sobe a ${nf(S[0].el,1)} no ano 1 e a <b>${nf(S[1].el,1)}</b> no ano 2: com PPNR menor, o resultado é negativo (${nf(S[0].ni,1)} e ${nf(S[1].ni,1)}). Sem IR a recuperar, o prejuízo reduz o CET1 a ${nf(S[1].cet,1)}; o RWA cresce só 3% e o índice cai para ${pc(S[1].r,2)} no ano 2 e ${pc(S[2].r,2)} no ano 3.`,
      sym:[['k','multiplicador de PD no estresse reverso']], ex:`EL_2=${tx(S[1].ead,0)}\\times10\\%\\times55\\%=${tx(S[1].el,1)};\\ NI_2=${tx(S[1].ni,1)}`, ms:5200},
    {t:'Mínimo e ações', d:'$\\dfrac{CET1_t}{RWA_t}\\ge 7\\%$', cap:`O pior índice do estresse é <b>${pc(R.st.worst,2)}</b> (ano ${R.st.wi+1}): acima do mínimo de ${pc(MIN)}, com R$ ${nf(S[R.st.wi].mn,1)} mi de folga, mas ${nf(-S[R.st.wi].sob,1)} abaixo da meta de ${pc(TGT,0)}. Sem dividendos e sem crescer o RWA, chega a ${pc(R.act.worst,2)}. O estresse reverso mostra o mínimo atingido com PD de ${nf(kstar,2)}× a do cenário.`,
      sym:[['\\text{ações}','payout 0 e RWA parado']], ex:`\\dfrac{${tx(S[R.st.wi].cet,1)}}{${tx(S[R.st.wi].rwa,0)}}=${tx(R.st.worst*100,2)}\\%\\ >\\ 7{,}00\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'CET1\\%_0=\\dfrac{CET1_0}{RWA_0}\\ge 4{,}5\\%+2{,}5\\%', lbl:'índice de partida contra o mínimo com colchão de conservação'},
    {n:1, hot:[1,4], tex:'EL_t=EAD_t\\cdot PD_t\\cdot LGD', lbl:'perda esperada do ano t'},
    {n:2, tex:'NI_t=(PPNR_t-EL_t)(1-\\tau)', lbl:'lucro líquido; o prejuízo não gera imposto a recuperar'},
    {n:3, hot:[3,4], tex:'CET1_t=CET1_{t-1}+NI_t-p\\,\\max(NI_t,0)', lbl:'capital: lucro retido (p = payout)'},
    {n:3, tex:'RWA_t=RWA_{t-1}\\,(1+g_t)', lbl:'RWA e EAD crescem à taxa g do cenário'},
    {n:5, tex:'\\min_t\\dfrac{CET1_t}{RWA_t}\\ge 7{,}0\\%', lbl:'pior índice do horizonte contra o mínimo'},
    {n:5, tex:'k^*:\\ \\min_t\\dfrac{CET1_t(k\\,PD)}{RWA_t}=7{,}0\\%', lbl:'estresse reverso: multiplicador que leva ao mínimo'}
  ],
  charts:[
    {name:'Índice CET1 por cenário', prov:'calc', note:`<b>Cálculo exato</b> do exemplo: índice CET1 hoje e ao fim de cada um dos três anos no cenário base, no estresse e no estresse com ações de gestão (payout zero, RWA parado). Mínimo de ${pc(MIN)} conforme o Basel III; meta de ${pc(TGT,0)} <b>ilustrativa</b>. Cenários, PD, LGD e PPNR são premissas do autor.`,
      fn: api => { const xs = r => r.r.map((v,t)=>[t, v*100]);
        return DL.C.lines({series:[{name:'base', pts:xs(R.base), col:DL.SER[2], w:2.4},{name:'estresse', pts:xs(R.st), col:DL.SER[4], w:2.4},{name:'estresse com ações', pts:xs(R.act), col:DL.SER[1], w:2.2},{name:'meta 9,0%', pts:[[0,TGT*100],[3,TGT*100]], col:'#8a96a3', dash:[5,4], w:1.3},{name:'mínimo 7,0%', pts:[[0,MIN*100],[3,MIN*100]], col:'#c2416b', dash:[5,4], w:1.3}],
          xmin:0, xmax:3, ymin:6, ymax:14, xt:[0,1,2,3], yt:[6,8,10,12,14], xf:v=>v?'ano '+nf(v,0):'hoje', yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'horizonte do ICAAP', yl:'índice CET1',
          points:[{x:3, y:R.st.r[3]*100, col:DL.SER[4], label:pc(R.st.r[3]), dx:-8, dy:16},{x:3, y:R.act.r[3]*100, col:DL.SER[1], label:pc(R.act.r[3]), dx:-8, dy:-10},{x:3, y:R.base.r[3]*100, col:DL.SER[2], label:pc(R.base.r[3]), dx:-8, dy:-10}]})(api); }},
    {name:'Pior CET1 × PD do estresse', prov:'calc', note:`<b>Cálculo exato</b>: pior índice dos três anos quando a PD do estresse (7%, 10%, 6%) é multiplicada por k, com e sem ações de gestão. O estresse chega ao mínimo de ${pc(MIN)} com k = ${nf(kstar,2)}; com ações, com k = ${nf(kA,2)}. Premissas ilustrativas.`,
      fn: api => { const ks = []; for (let k = 0; k <= 1.6001; k += .1) ks.push(k);
        return DL.C.lines({series:[{name:'sem ações', pts:ks.map(k=>[k, run(SCN.st,k).worst*100]), col:DL.SER[4], w:2.4},{name:'com ações', pts:ks.map(k=>[k, run(SCN.act,k).worst*100]), col:DL.SER[1], w:2.4},{name:'mínimo 7,0%', pts:[[0,MIN*100],[1.6,MIN*100]], col:'#8a96a3', dash:[5,4], w:1.3},{name:'meta 9,0%', pts:[[0,TGT*100],[1.6,TGT*100]], col:'#b9c3ce', dash:[5,4], w:1.3}],
          xmin:0, xmax:1.6, ymin:2, ymax:16, xt:[0,.4,.8,1.2,1.6], yt:[4,7,9,12,16], xf:v=>nf(v,1)+'×', yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'multiplicador k da PD do estresse', yl:'pior índice CET1',
          points:[{x:kstar, y:MIN*100, col:DL.SER[4], label:'k = '+nf(kstar,2), dx:-34, dy:16},{x:kA, y:MIN*100, col:DL.SER[1], label:'k = '+nf(kA,2), dx:10, dy:-10}]})(api); }}
  ],
  cards:{
    oque:'Projeta o capital do banco por alguns anos em cenário base e em estresse, para provar que o índice de capital fica acima do mínimo regulatório mais o colchão que a administração escolhe. É o núcleo do ICAAP.',
    intuicao:'Capital é um reservatório: o lucro retido entra; perdas e crescimento do RWA o esvaziam. O teste mostra se, numa crise, ele ainda cobre o mínimo e quanto dá para distribuir.',
    quando:'Plano anual de capital: decidir dividendos, crescimento de carteira, emissão de dívida subordinada e a meta interna. O supervisor lê a mesma tabela no processo de revisão. O estresse reverso mostra a distância até o mínimo.',
    limite:'Simplificado: sem deduções de capital, sem migração de RWA nem de rating, sem receita de tarifas separada, sem risco de mercado ou de taxa de juro nos cenários, e PD, LGD e PPNR são constantes por cenário. Meta, cenários e números são ilustrativos, não parâmetros do BCBS.',
    custo:'Moderado a alto: a projeção em si é simples, mas os cenários exigem modelos de PD, LGD, RWA e receita ligados a variáveis macro, governança do estresse e validação. O exemplo reduz tudo a quatro drivers por cenário.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2009). Principles for Sound Stress Testing Practices and Supervision. Bank for International Settlements.'},
    {k:'read', t:'Basel Committee on Banking Supervision (2017). Basel III: Finalising Post-Crisis Reforms. d424. Bank for International Settlements.'}
  ],
  books:[['bessis','Capital econômico, adequação de capital e estresse'],['koller','Alocação de capital e política de dividendos']]
});
})();
