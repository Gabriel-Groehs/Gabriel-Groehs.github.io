/* Modelo integrado das três demonstrações — Koller, Goedhart & Wessels (2020), Valuation (7ª ed.), Wiley; projeção DRE + balanço + fluxo de caixa que fecha.
   Exemplo bancário: o Banco analisa o financiamento de R$ 400 mi de Alvo S.A. (tomador fictício). Projeção de 3 anos, R$ mi.
   Receita 1.000 / 1.100 / 1.200, margem EBITDA 20 %, depreciação 50, capex 60, capital de giro líquido 15 % da receita, imposto 30 %,
   juros 10 % sobre a dívida inicial do ano, amortização 40, dividendos 20 / 25 / 30. Covenant: DSCR >= 1,20x.
   Contas conferidas em Python: LL 77,0 / 93,8 / 110,6; caixa 42,0 / 45,8 / 61,4; DSCR 1,15 / 1,38 / 1,63; ativo = dívida + PL nos 3 anos. */
(function(){
const R = [900,1000,1100,1200], M = .20, NU = .15, DEP = 50, CAPEX = 60, TAU = .30, IR = .10, AM = 40, DV = [0,20,25,30], COV = 1.2;
const Y = [{rev:R[0], nwc:R[0]*NU, ppe:500, debt:400, pl:285, cash:50}];
for (let t=1;t<=3;t++){
  const p = Y[t-1], ebitda = R[t]*M, ebit = ebitda-DEP, jur = p.debt*IR, lair = ebit-jur, imp = lair*TAU, ll = lair-imp;
  const nwc = R[t]*NU, dn = nwc-p.nwc, cfo = ll+DEP-dn, cfi = -CAPEX, cff = -AM-DV[t], dcash = cfo+cfi+cff;
  const y = {rev:R[t], ebitda, ebit, jur, lair, imp, ll, nwc, dn, cfo, cfi, cff, dcash, cash:p.cash+dcash, ppe:p.ppe+CAPEX-DEP, debt:p.debt-AM, pl:p.pl+ll-DV[t], div:DV[t]};
  y.ativo = y.cash+y.nwc+y.ppe; y.pas = y.debt+y.pl; y.cfads = ebitda-imp-dn-CAPEX; y.ds = jur+AM; y.dscr = y.cfads/y.ds;
  Y.push(y);
}
Y[0].ativo = Y[0].cash+Y[0].nwc+Y[0].ppe; Y[0].pas = Y[0].debt+Y[0].pl;
const dscrAt = (t,m)=>{ const y = Y[t], e = R[t]*m, imp = (e-DEP-y.jur)*TAU; return (e-imp-y.dn-CAPEX)/y.ds; };
const mBE = (COV*Y[1].ds + Y[1].dn + CAPEX - TAU*(DEP+Y[1].jur))/((1-TAU)*R[1]);
const dscrStress = t => dscrAt(t, M*.9);
const f = (v,d=1)=>v.toFixed(d).replace('.',','), sg = (v,d=1)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const tx = (v,d=1)=>f(v,d).replace(',','{,}');
const tm = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'\\,');

DL.model({
  id:'tres_dem', name:'Três demonstrações integradas', full:'Modelo integrado DRE, balanço e fluxo de caixa projetado, com DSCR do financiamento', year:2020,
  authors:'Tim Koller, Marc Goedhart & David Wessels', venue:'Valuation (7ª ed.), Wiley',
  fam:'fpa', tipo:'plan', apps:['credito'],
  summary:`Projeta DRE, balanço e fluxo de caixa de um tomador por três anos, com o caixa como resultado do fluxo, e confere se o balanço fecha. Daí sai o DSCR do ano a ano contra o covenant do contrato.`,
  diaTitle:'Alvo S.A. · DRE, balanço e fluxo de caixa de 3 anos · DSCR do financiamento',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'tm',a:'end',s,n,size:10.5}, o));
    const L = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'t1',a:'start',s,n,size:10.5}, o));
    const rule = (x1,x2,y,s,n)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#9aa7b5" ${D.dat({s,n,hot:[]})}/>`;
    let g = '';
    /* ---------- A: premissas ---------- */
    { const t = T(0,0), l = L(0,0);
      g += D.plate({x:18,y:30,w:300,h:250,label:'PREMISSAS DO TOMADOR',tw:196,s:0,n:0});
      g += l(34,56,'Driver',{c:'tm'}) + t(302,56,'valor',{});
      const rows = [['Receita (R$ mi)',`${mil(R[0])} → ${mil(R[3])}`],['Margem EBITDA',`${f(M*100,0)} %`],['Depreciação',`${DEP} / ano`],['Capex',`${CAPEX} / ano`],['Cap. giro líquido',`${f(NU*100,0)} % da receita`],['Juros',`${f(IR*100,0)} % da dívida inicial`],['Imposto',`${f(TAU*100,0)} % do LAIR`],['Amortização',`${AM} / ano`],['Dividendos',DV.slice(1).join(' · ')]];
      g += `<rect x="28" y="65" width="282" height="17" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      rows.forEach((r,i)=>{ g += l(34,78+i*19,r[0]) + t(302,78+i*19,r[1],{c:i<2?'tmb':'tm',hot:i<2?[0]:[]}); });
      g += rule(34,302,250,0,0);
      g += l(34,266,`Ano 0: caixa ${Y[0].cash} · giro ${f(Y[0].nwc)} · imobilizado ${Y[0].ppe} · dívida ${Y[0].debt} · PL ${Y[0].pl}`,{c:'t2',size:10});
      g += B(18,30,0); }
    /* ---------- B: DRE ---------- */
    g += D.edge([[318,155],[338,155]],{s:1,n:1,flow:false});
    { const t = T(1,1), l = L(1,1), cx = [504,566,628];
      g += D.plate({x:338,y:30,w:310,h:250,label:'DRE PROJETADA · 3 ANOS',tw:196,s:1,n:1});
      g += l(354,56,'R$ mi',{c:'tm'}); ['Ano 1','Ano 2','Ano 3'].forEach((a,i)=>g += t(cx[i],56,a));
      const rows = [['Receita','rev'],['EBITDA','ebitda'],['(−) Depreciação','dep'],['EBIT','ebit'],['(−) Juros','jur'],['LAIR','lair'],['(−) Imposto','imp'],['Lucro líquido','ll']];
      g += `<rect x="348" y="213" width="290" height="17" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      rows.forEach((r,i)=>{ const y = 78+i*21, bold = (r[1]==='ebitda'||r[1]==='ll');
        g += l(354,y,r[0],{c:bold?'t1':'tm'});
        for (let k=1;k<=3;k++){ const v = r[1]==='dep'?DEP:Y[k][r[1]]; g += t(cx[k-1],y,r[1]==='rev'?mil(v):f(v),{c:bold?'tmb':'tm',hot:r[1]==='ll'?[1,3]:[]}); } });
      g += rule(354,632,212,1,1);
      g += l(354,250,`Juros = ${f(IR*100,0)} % × dívida do início do ano (${Y[0].debt} → ${Y[1].debt} → ${Y[2].debt})`,{c:'t2',size:10});
      g += l(354,266,`Margem líquida: ${f(Y[1].ll/Y[1].rev*100)} % · ${f(Y[2].ll/Y[2].rev*100)} % · ${f(Y[3].ll/Y[3].rev*100)} %`,{c:'t2',size:10});
      g += B(338,30,1); }
    /* ---------- C: balanço ---------- */
    g += D.edge([[648,155],[668,155]],{s:2,n:2,flow:false});
    { const t = T(2,2), l = L(2,2), cx = [802,846,890,934];
      g += D.plate({x:668,y:30,w:274,h:250,label:'BALANÇO PROJETADO',tw:156,s:2,n:2});
      g += l(684,56,'R$ mi',{c:'tm'}); ['A0','A1','A2','A3'].forEach((a,i)=>g += t(cx[i],56,a));
      const rows = [['Caixa','cash'],['Giro líq.','nwc'],['Imobilizado','ppe'],['ATIVO','ativo'],['Dívida','debt'],['Patrim. líq.','pl'],['DÍV. + PL','pas']];
      rows.forEach((r,i)=>{ const y = 78+i*22+(i>3?8:0), bold = (r[1]==='ativo'||r[1]==='pas');
        g += l(684,y,r[0],{c:bold?'t1':'tm'});
        for (let k=0;k<=3;k++) g += t(cx[k],y,f(Y[k][r[1]]),{c:bold?'tmb':'tm',hot:bold?[2,4]:[]}); });
      g += rule(684,930,132,2,2); g += rule(684,930,207,2,2);
      g += l(684,254,'Imobilizado = anterior + capex − depreciação',{c:'t2',size:10});
      g += l(684,268,'Dívida = anterior − amortização · PL + LL − dividendos',{c:'t2',size:10});
      g += B(668,30,2); }
    /* ---------- D: fluxo de caixa ---------- */
    g += D.edge([[420,280],[420,300]],{s:3,n:3,flow:false});
    { const t = T(3,3), l = L(3,3), cx = [304,372,444];
      g += D.plate({x:18,y:300,w:440,h:240,label:'FLUXO DE CAIXA (MÉTODO INDIRETO)',tw:262,s:3,n:3});
      g += l(34,326,'R$ mi',{c:'tm'}); ['Ano 1','Ano 2','Ano 3'].forEach((a,i)=>g += t(cx[i],326,a));
      const rows = [['Lucro líquido','ll',1],['(+) Depreciação','dep',1],['(−) Δ cap. giro','dn',-1],['= Caixa operacional','cfo',0],['(−) Capex (investimento)','cfi',0],['(−) Amortização e dividendos','cff',0],['= Variação do caixa','dcash',0],['Caixa final (inicial 50,0)','cash',0]];
      rows.forEach((r,i)=>{ const y = 348+i*21, bold = (r[2]===0&&(r[1]==='cfo'||r[1]==='dcash'||r[1]==='cash'));
        g += l(34,y,r[0],{c:bold?'t1':'tm'});
        for (let k=1;k<=3;k++){ const v = r[1]==='dep'?DEP:(r[1]==='dn'?-Y[k].dn:Y[k][r[1]]); g += t(cx[k-1],y,f(v),{c:bold?'tmb':'tm',hot:r[1]==='cash'?[3,4]:[]}); } });
      g += rule(34,448,400,3,3); g += rule(34,448,463,3,3);
      g += l(34,520,'Caixa final = caixa inicial + CFO + CFI + CFF (o caixa é o resultado do fluxo)',{c:'t2',size:10});
      g += B(18,300,3); }
    /* ---------- E: fechamento e covenant ---------- */
    g += D.edge([[458,420],[478,420]],{s:4,n:4,flow:false});
    g += D.edge([[805,280],[805,300]],{s:4,n:4,flow:false});
    g += D.plate({x:478,y:300,w:464,h:240,label:'FECHAMENTO · DSCR · COVENANT',tw:244,s:4,n:4});
    { const t = T(4,4), l = L(4,4);
      g += D.plate({x:494,y:330,w:432,h:96,label:'CHECK DO BALANÇO',tw:150,dash:true,s:4,n:4});
      g += l(510,358,'Ano',{c:'tm'}) + t(640,358,'Ativo') + t(750,358,'Dívida + PL') + t(860,358,'Diferença');
      for (let k=1;k<=3;k++){ const y = 374+(k-1)*15; g += l(510,y,`Ano ${k}`,{c:'t1'}) + t(640,y,f(Y[k].ativo)) + t(750,y,f(Y[k].pas)) + t(860,y,f(Y[k].ativo-Y[k].pas),{c:'tmb',hot:[4]}) + l(872,y,'fecha',{c:'t2',size:10}); }
      g += B(494,330,4); }
    { const t = T(5,5), l = L(5,5);
      g += D.plate({x:494,y:440,w:432,h:92,label:'DSCR × COVENANT',tw:136,dash:true,s:5,n:5});
      g += l(510,468,'R$ mi',{c:'tm'}) + t(664,468,'Ano 1') + t(722,468,'Ano 2') + t(780,468,'Ano 3');
      g += l(510,483,'CFADS') + t(664,483,f(Y[1].cfads)) + t(722,483,f(Y[2].cfads)) + t(780,483,f(Y[3].cfads));
      g += l(510,498,'Juros + amortização') + t(664,498,f(Y[1].ds)) + t(722,498,f(Y[2].ds)) + t(780,498,f(Y[3].ds));
      g += l(510,513,'DSCR',{c:'t1'}) + t(664,513,f(Y[1].dscr,2),{c:'tmb',hot:[5]}) + t(722,513,f(Y[2].dscr,2),{c:'tmb',hot:[5]}) + t(780,513,f(Y[3].dscr,2),{c:'tmb',hot:[5]});
      g += D.bars({x:808,y:462,w:104,h:40,vals:[Y[1].dscr,Y[2].dscr,Y[3].dscr],max:2,labels:['A1','A2','A3'],vlabels:Y.slice(1).map(y=>f(y.dscr,2)),s:5,n:5,hot:[5]});
      const yc = 462+40*(1-COV/2);
      g += `<line x1="804" y1="${yc}" x2="916" y2="${yc}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:5,n:5,hot:[]})}/>`;
      g += l(816,527,`tracejado: covenant ${f(COV,2)}x`,{c:'t2',size:9.5});
      g += B(494,440,5); }
    return g;
  },
  steps:[
    {t:'Premissas', d:'drivers e balanço de abertura', cap:`O <b>Banco</b> analisa um financiamento de <b>R$ ${Y[0].debt} mi</b> a <b>Alvo S.A.</b> (tomador fictício). O modelo parte de poucos drivers: receita de ${mil(R[1])} a ${mil(R[3])}, margem EBITDA de ${f(M*100,0)} %, capex, capital de giro como % da receita, juros e imposto. Um único conjunto de premissas alimenta as três demonstrações.`,
      sym:[['R_t','receita do ano t'],['m','margem EBITDA'],['\\nu','capital de giro líquido como % da receita'],['\\tau','alíquota de imposto'],['i','taxa de juros sobre a dívida']], ex:`EBITDA_1=m\\,R_1=${tx(M*100,0)}\\%\\times${tm(R[1])}=${tx(Y[1].ebitda)}\\;;\\;\\;NWC_0=\\nu R_0=15\\%\\times${tm(R[0])}=${tx(Y[0].nwc)}`},
    {t:'DRE projetada', d:'EBITDA → juros → lucro líquido', cap:`A DRE desce da receita ao <b>lucro líquido</b>. Os juros usam a dívida do <b>início</b> do ano (${Y[0].debt}, ${Y[1].debt}, ${Y[2].debt}) e por isso caem conforme a amortização. No ano 1: EBITDA ${f(Y[1].ebitda)}, EBIT ${f(Y[1].ebit)}, juros ${f(Y[1].jur)}, LAIR ${f(Y[1].lair)}, imposto ${f(Y[1].imp)}, lucro de <b>R$ ${f(Y[1].ll)} mi</b>.`,
      sym:[['D','depreciação'],['J_t=i\\,Debt_{t-1}','juros do ano sobre a dívida inicial'],['LAIR','lucro antes do imposto'],['LL','lucro líquido']], ex:`LL_1=(${tx(Y[1].ebitda)}-${tx(DEP)}-${tx(Y[1].jur)})(1-30\\%)=${tx(Y[1].lair)}\\times0{,}7=${tx(Y[1].ll)}`},
    {t:'Balanço', d:'ativo = dívida + PL', cap:`Cada linha do balanço evolui por uma regra: o imobilizado ganha o capex e perde a depreciação, a dívida cai a amortização, o patrimônio líquido recebe o lucro e paga dividendos, o capital de giro acompanha a receita. O <b>caixa não tem regra própria</b>: ele vem do fluxo de caixa, no passo seguinte.`,
      sym:[['PPE_t','imobilizado'],['Debt_t','dívida'],['PL_t','patrimônio líquido'],['NWC_t=\\nu R_t','capital de giro líquido']], ex:`PPE_1=500+60-50=${tx(Y[1].ppe)}\\;;\\;\\;Debt_1=400-40=${tx(Y[1].debt)}\\;;\\;\\;PL_1=285+77{,}0-20=${tx(Y[1].pl)}`},
    {t:'Fluxo de caixa', d:'CFO + CFI + CFF = Δ caixa', cap:`O fluxo de caixa indireto parte do lucro, soma a depreciação (não é saída de caixa) e subtrai o aumento do capital de giro e o capex. Depois saem amortização e dividendos. No ano 1: CFO <b>${f(Y[1].cfo)}</b>, CFI ${f(Y[1].cfi)}, CFF ${f(Y[1].cff)}, variação <b>${sg(Y[1].dcash)}</b>. O caixa passa de ${f(Y[0].cash)} para <b>${f(Y[1].cash)}</b>.`,
      sym:[['CFO','caixa operacional'],['CFI','caixa de investimento (capex)'],['CFF','caixa de financiamento'],['\\Delta NWC','aumento do capital de giro']], ex:`CFO_1=${tx(Y[1].ll)}+${tx(DEP)}-${tx(Y[1].dn)}=${tx(Y[1].cfo)}\\;;\\;\\;Caixa_1=50+${tx(Y[1].cfo)}-60-60=${tx(Y[1].cash)}`},
    {t:'Fecha o caixa', d:'conferência do balanço', cap:`O teste de integridade: <b>ativo = dívida + patrimônio líquido</b> nos três anos, com o caixa vindo do fluxo e não de um plug. Ano 1: ativo ${f(Y[1].ativo)} = ${f(Y[1].pas)}. Se a diferença não for zero, há erro de modelagem (um sinal trocado, uma linha esquecida) e o DSCR que sai dele não vale.`,
      sym:[['Ativo_t','caixa + capital de giro + imobilizado'],['Passivo_t','dívida + patrimônio líquido'],['\\varepsilon_t','diferença de fechamento, deve ser 0']], ex:`\\varepsilon_1=(${tx(Y[1].cash)}+${tx(Y[1].nwc)}+${tx(Y[1].ppe)})-(${tx(Y[1].debt)}+${tx(Y[1].pl)})=${tx(Y[1].ativo)}-${tx(Y[1].pas)}=0`},
    {t:'DSCR e covenant', d:'CFADS ÷ serviço da dívida', cap:`O <b>DSCR</b> (debt service coverage ratio) mede quantas vezes o caixa disponível paga juros mais amortização: ${f(Y[1].dscr,2)}x, ${f(Y[2].dscr,2)}x e ${f(Y[3].dscr,2)}x. O covenant de ${f(COV,2)}x é <b>violado no ano 1</b>, embora o lucro seja alto: o ano de maior dívida e capex pesa no caixa. A margem de manobra do Banco está na amortização do primeiro ano.`,
      sym:[['CFADS','caixa disponível para o serviço da dívida'],['J_t+A_t','juros mais amortização'],['DSCR_{min}','covenant do contrato']], ex:`DSCR_1=\\dfrac{${tx(Y[1].cfads)}}{${tx(Y[1].jur)}+${tx(AM)}}=${tx(Y[1].dscr,2)}<${tx(COV,2)}\\;\\Rightarrow\\;\\text{violação}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'EBITDA_t=m\\,R_t\\;,\\qquad NWC_t=\\nu\\,R_t', lbl:'resultado operacional e capital de giro a partir da receita'},
    {n:1, tex:'J_t=i\\,Debt_{t-1}\\;,\\qquad LAIR_t=EBITDA_t-D-J_t', lbl:'juros sobre a dívida inicial e lucro antes do imposto'},
    {n:1, tex:'LL_t=(1-\\tau)\\,LAIR_t', lbl:'lucro líquido', hot:[1,3]},
    {n:2, tex:'PPE_t=PPE_{t-1}+Capex-D', lbl:'imobilizado'},
    {n:2, tex:'Debt_t=Debt_{t-1}-A_t\\;,\\qquad PL_t=PL_{t-1}+LL_t-Div_t', lbl:'dívida e patrimônio líquido'},
    {n:3, tex:'CFO_t=LL_t+D-\\Delta NWC_t', lbl:'caixa operacional (método indireto)'},
    {n:3, tex:'CFI_t=-Capex\\;,\\qquad CFF_t=-A_t-Div_t', lbl:'investimento e financiamento'},
    {n:3, tex:'Caixa_t=Caixa_{t-1}+CFO_t+CFI_t+CFF_t', lbl:'o caixa é o resultado do fluxo', hot:[3,4]},
    {n:4, tex:'Caixa_t+NWC_t+PPE_t=Debt_t+PL_t', lbl:'o balanço fecha (diferença zero)'},
    {n:5, tex:'CFADS_t=EBITDA_t-Imposto_t-\\Delta NWC_t-Capex', lbl:'caixa disponível para o serviço da dívida'},
    {n:5, tex:'DSCR_t=\\dfrac{CFADS_t}{J_t+A_t}\\;\\ge\\;DSCR_{min}', lbl:'cobertura do serviço da dívida contra o covenant', hot:[3,5]}
  ],
  charts:[
    {name:'DSCR por ano × covenant', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo (Alvo S.A., tomador fictício, R$ mi). As barras claras são o caso base (${f(Y[1].dscr,2)}x, ${f(Y[2].dscr,2)}x, ${f(Y[3].dscr,2)}x); as escuras, o mesmo modelo com EBITDA 10 % menor, que derruba os três anos (${f(dscrStress(1),2)}x, ${f(dscrStress(2),2)}x, ${f(dscrStress(3),2)}x). A linha tracejada é o covenant de ${f(COV,2)}x.`,
      fn: api => DL.C.bars({cats:['Ano 1','Ano 2','Ano 3'], series:[{name:'caso base', vals:[1,2,3].map(t=>Y[t].dscr), col:DL.SER[0]},{name:'EBITDA −10 %', vals:[1,2,3].map(dscrStress), col:DL.SER[4]}], horiz:false, min:0, max:2, dec:2, unit:'x', labelAll:true, ref:{v:COV,label:''}, cb:30, catHead:'Ano', axf:v=>api.nf(v,1),
        tipx:i=>`CFADS ${f(Y[i+1].cfads)} · serviço da dívida ${f(Y[i+1].ds)} · lucro líquido ${f(Y[i+1].ll)}`})(api)},
    {name:'DSCR × margem EBITDA', prov:'calc', note:`<b>Cálculo exato</b> do DSCR de cada ano recalculando imposto e CFADS para margens EBITDA de 14 % a 26 % (demais premissas fixas, R$ mi). O ano 1 cruza o covenant de ${f(COV,2)}x em uma margem de <b>${f(mBE*100,1)} %</b>, acima dos 20 % do caso base; os anos 2 e 3 têm folga porque a dívida amortiza e a receita cresce. Passe o mouse para ler os pontos.`,
      fn: api => { const xs = []; for (let m=14;m<=26;m+=1) xs.push(m);
        return DL.C.lines({series:[1,2,3].map((t,i)=>({name:`Ano ${t}`, pts:xs.map(m=>[m, dscrAt(t,m/100)]), col:DL.SER[i]})).concat([{name:`covenant ${f(COV,2)}x`, pts:[[14,COV],[26,COV]], dash:[5,4], col:'#8a96a3'}]),
          xmin:14, xmax:26, ymin:0.4, ymax:2.4, xt:[14,16,18,20,22,24,26], yt:[0.5,1,1.5,2], xf:v=>v+' %', yf:v=>f(v,1), xl:'margem EBITDA (%)', yl:'DSCR (x)', tf:v=>f(v,2)+'x', points:[{x:20,y:Y[1].dscr,label:'base ano 1',col:DL.SER[0],dy:16}]})(api); }}
  ],
  cards:{
    oque:'Modelo financeiro <b>integrado</b>: DRE, balanço e fluxo de caixa projetados a partir dos mesmos drivers, de modo que o caixa seja o <b>resultado</b> do fluxo e o balanço feche sem plug. É a base de qualquer análise de crédito prospectiva.',
    intuicao:'Três fotografias do mesmo negócio que precisam bater entre si. Se o balanço fecha, o DSCR que sai do caixa merece confiança.',
    quando:'Análise de um financiamento com amortização e covenants, projeção de caixa de um tomador, acompanhamento de cláusulas contratuais e testes de estresse de receita e margem antes de aprovar o limite.',
    limite:'O exemplo é anual e sem sazonalidade. Capital de giro como % da receita, depreciação fixa e dívida sem refinanciamento são simplificações. Dividendos e capex são decisões da gestão e podem ser cortados. O DSCR depende da definição contratual de CFADS (aqui com capex).',
    custo:'Esforço médio: uma planilha com poucas linhas por demonstração e a conferência de fechamento. O trabalho está em obter as premissas do tomador e em manter as definições do covenant (CFADS, serviço da dívida) iguais às do contrato.'
  },
  refs:[
    {k:'read', t:'Koller, T.; Goedhart, M.; Wessels, D. (2020). Valuation: Measuring and Managing the Value of Companies (7th ed.). Wiley.'},
    {k:'read', t:'Alexander, J. (2018). Financial Planning & Analysis and Performance Management. Wiley.'}
  ],
  books:[['koller','Projeção integrada de demonstrações e fluxo de caixa'],['alexander','Planejamento financeiro e acompanhamento do desempenho'],['damodaran','Cobertura de juros e capacidade de pagamento do tomador']]
});
})();
