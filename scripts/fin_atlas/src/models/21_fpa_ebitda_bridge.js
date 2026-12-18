/* Ponte de EBITDA de um tomador e triagem de add-backs — Rosenbaum & Pearl (2020), Investment Banking: Valuation, LBOs, M&A, and IPOs (3ª ed.), Wiley.
   Exemplo bancário: o Banco analisa o crédito da Alvo S.A. (dívida líquida 560,0; covenant: dívida líquida/EBITDA ≤ 4,75×).
   Ano anterior: Q 100 mi un. × (6,00 − 3,60) − despesas 140,0 = 100,0. Ano atual: 105 × (6,20 − 3,76) − 148,0 = 108,2.
   Add-backs da gestão 18,0 (reestruturação 6,0 recorrente, sinergias 8,0 não realizadas, litígio 4,0 pontual): ajustado 126,2; do banco 112,2.
   Contas conferidas em Python. Tudo sai de run(). */
(function(){
const P = {Q0:100, Q1:105, p0:6.00, p1:6.20, c0:3.60, c1:3.76, F0:140, F1:148, ND:560, LIM:4.75};
const AB = [
  {n:'Reestruturação', v:6, ok:false, why:'recorrente: 3 anos seguidos'},
  {n:'Sinergias pro forma', v:8, ok:false, why:'ainda não realizadas'},
  {n:'Provisão de litígio', v:4, ok:true, why:'evento único, com laudo'}
];
function run(){
  const E0 = P.Q0*(P.p0-P.c0)-P.F0, E1 = P.Q1*(P.p1-P.c1)-P.F1;
  const vol = (P.Q1-P.Q0)*(P.p0-P.c0), pre = P.Q1*(P.p1-P.p0), cus = -P.Q1*(P.c1-P.c0), dep = -(P.F1-P.F0);
  const abT = AB.reduce((a,b)=>a+b.v,0), abOK = AB.filter(x=>x.ok).reduce((a,b)=>a+b.v,0), abNO = abT-abOK;
  const Eg = E1+abT, Eb = E1+abOK;
  const lev = {g:P.ND/Eg, b:P.ND/Eb, o:P.ND/E1};
  return {E0, E1, vol, pre, cus, dep, abT, abOK, abNO, Eg, Eb, lev, Emin:P.ND/P.LIM, head:{g:1-lev.g/P.LIM, b:1-lev.b/P.LIM, o:1-lev.o/P.LIM},
    rec0:P.Q0*P.p0, rec1:P.Q1*P.p1, cv0:P.Q0*P.c0, cv1:P.Q1*P.c1, cm0:P.Q0*(P.p0-P.c0), cm1:P.Q1*(P.p1-P.c1)};
}
const X = run();
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const sg = (v,d=1)=>(v<0?'−':'+')+nf(Math.abs(v),d);
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const sx = (v,d=1)=>(v<0?'-':'+')+tx(Math.abs(v),d);
const lv = v=>nf(v,2)+'×';
const SEQ = [['Ano ant.','',0,X.E0,'tot'],['Volume','',X.E0,X.E0+X.vol,1],['Preço','',X.E0+X.vol,X.E0+X.vol+X.pre,1],['Custo','',X.E0+X.vol+X.pre,X.E0+X.vol+X.pre+X.cus,2],['Desp.','',X.E0+X.vol+X.pre+X.cus,X.E1,2],
  ['Operac.','',0,X.E1,'tot'],['Add-','backs',X.E1,X.Eg,3],['Ajust.','gestão',0,X.Eg,'tot'],['Expurgo','',X.Eg,X.Eb,4],['EBITDA','banco',0,X.Eb,'tot']];

DL.model({
  id:'ebitda_bridge', name:'Ponte de EBITDA', full:'Ponte de EBITDA do tomador e triagem de add-backs para o covenant de alavancagem', year:2020,
  authors:'Joshua Rosenbaum & Joshua Pearl', venue:'Investment Banking (Wiley)',
  fam:'fpa', tipo:'plan', apps:['credito'],
  summary:`Abre a variação do EBITDA em volume, preço, custo e despesas e expurga add-backs frágeis: o ajustado de ${nf(X.Eg)} cai a ${nf(X.Eb)} e a alavancagem sobe de ${lv(X.lev.g)} a ${lv(X.lev.b)}, acima do teto de ${lv(P.LIM)}.`,
  diaTitle:'Alvo S.A. · ponte de EBITDA, triagem de add-backs e alavancagem do covenant',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,s,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s,n,hot:[n],size:10.5},o||{}));
    const Tl = (x,y,t,s,n,o)=>T(x,y,t,s,n,Object.assign({a:'start'},o||{}));
    const Tr = (x,y,t,s,n,o)=>T(x,y,t,s,n,Object.assign({a:'end'},o||{}));
    const ln = (x1,y1,x2,y2,s,n,o)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${(o&&o.col)||'#9aa7b5'}"${o&&o.dash?` stroke-dasharray="${o.dash}"`:''}${o&&o.w?` stroke-width="${o.w}"`:''} ${D.dat({s,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. DRE do tomador ---------- */
    g += D.plate({x:18,y:30,w:420,h:272,label:'1 · DRE DO TOMADOR · ALVO S.A.',tw:236,s:0,n:0});
    const CX = {l:34, a:290, b:362, d:428};
    g += Tl(CX.l,60,'R$ mi, salvo indicação',0,0,{c:'t2',size:10}) + Tr(CX.a,60,'ano ant.',0,0,{c:'tmb'}) + Tr(CX.b,60,'ano atual',0,0,{c:'tmb'}) + Tr(CX.d,60,'var.',0,0,{c:'tmb'});
    const rw = [
      ['Volume Q (mi un.)','100','105','+5,0 %',1,false],
      ['Preço p (R$/un.)','6,00','6,20','+3,3 %',1,false],
      ['Custo var. c (R$/un.)','3,60','3,76','+4,4 %',2,false],
      ['Receita  Q · p',nf(X.rec0),nf(X.rec1),sg(X.rec1-X.rec0),0,false],
      ['Custo variável  Q · c',nf(X.cv0),nf(X.cv1),sg(X.cv1-X.cv0),0,false],
      ['Margem de contribuição',nf(X.cm0),nf(X.cm1),sg(X.cm1-X.cm0),0,true],
      ['Despesas fixas',nf(P.F0),nf(P.F1),sg(P.F1-P.F0),2,false],
      ['EBITDA operacional',nf(X.E0),nf(X.E1),sg(X.E1-X.E0),0,true]
    ];
    rw.forEach(([a,b,c,d,n,bold],i)=>{
      const y = 84+i*24;
      if (i===7) g += `<rect x="26" y="${y-15}" width="404" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:0,n:0,hot:[0,2]})}/>`;
      if (i===5) g += ln(30,y-14,426,y-14,0,0);
      g += Tl(CX.l,y,a,0,n,{c:bold?'t1':'tm',size:11,hot:[n]}) + Tr(CX.a,y,b,0,n,{c:bold?'tmb':'tm',size:11}) + Tr(CX.b,y,c,0,n,{c:bold?'tmb':'tm',size:11}) + Tr(CX.d,y,d,0,n,{c:bold?'tmb':'tm',size:11});
    });
    g += Tl(34,290,'EBITDA = Q · (p − c) − despesas fixas',0,0,{c:'t2',size:10.5});
    g += B(18,30,0);
    /* ---------- 2. ponte (cascata) ---------- */
    g += D.edge([[438,166],[458,166]],{s:1,n:1,flow:false});
    g += D.plate({x:458,y:30,w:484,h:272,label:'2 · PONTE DO EBITDA · ANO ANT. → ATUAL',tw:290,s:1,n:1});
    const Y = v=>262-v*1.4, X0 = 476, PT = 45.5, BW = 34;
    g += ln(468,262,932,262,1,1);
    SEQ.forEach(([l1,l2,a,b,n],i)=>{
      const x = X0+i*PT, top = Math.max(a,b), hh = Math.abs(b-a)*1.4, tot = n==='tot';
      const s = tot ? (i===0?0:i===5?2:i===7?3:5) : n, nn = tot ? (i===0?0:i===5?2:i===7?3:5) : n;
      const fill = tot ? '#9aa7b5' : 'var(--bc)';
      g += `<rect class="gr" x="${x}" y="${Y(top).toFixed(1)}" width="${BW}" height="${Math.max(hh,1.5).toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${tot?.8:.85}" ${D.dat({s:Math.max(s,i?s:0),n:nn,hot:[nn]})}/>`;
      const val = tot ? nf(b) : sg(b-a);
      g += T(x+BW/2,(Y(top)-5).toFixed(1),val,s,nn,{c:'tmb',size:10});
      g += T(x+BW/2,276,l1,s,nn,{size:9.5}); if (l2) g += T(x+BW/2,288,l2,s,nn,{c:'t2',size:9.5});
      if (i<9){ const nx = SEQ[i+1], lvl = b; g += `<line x1="${x+BW}" y1="${Y(lvl).toFixed(1)}" x2="${x+PT}" y2="${Y(lvl).toFixed(1)}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:nx[4]==='tot'?(i+1===5?2:i+1===7?3:5):nx[4],n:0,hot:[]})}/>`; }
    });
    g += Tl(476,52,`ajustado ${nf(X.Eg)} (gestão)  →  banco ${nf(X.Eb)}: expurgo ${sg(-X.abNO)}`,4,4,{c:'tmb',size:10.5});
    g += B(458,30,1);
    /* ---------- 3. add-backs ---------- */
    g += D.edge([[228,302],[228,322]],{s:3,n:3,dash:true,flow:false});
    g += D.plate({x:18,y:322,w:420,h:252,label:'3 · ADD-BACKS · TRIAGEM DO ANALISTA',tw:290,s:3,n:3});
    g += Tl(34,350,'ajuste da gestão',3,3,{c:'tmb'}) + Tr(222,350,'R$ mi',3,3,{c:'tmb'}) + Tl(240,350,'critério',4,4,{c:'tmb'}) + Tr(428,350,'decisão',4,4,{c:'tmb'});
    AB.forEach((a,i)=>{
      const y = 372+i*30;
      g += Tl(34,y,a.n,3,3,{c:'t1',size:11}) + Tr(222,y,nf(a.v),3,3,{c:'tm',size:11});
      g += Tl(240,y,a.why,4,4,{c:'t2',size:10});
      g += D.box({x:372,y:y-14,w:58,h:20,t:a.ok?'aceita':'expurga',s:4,n:4,c:a.ok?'gold':'soft',badge:false,fs:10.5,rx:6});
    });
    g += ln(30,446-4,426,446-4,3,3);
    g += Tl(34,452,`gestão ${nf(X.abT)}  ·  aceitos ${nf(X.abOK)}  ·  expurgados ${nf(X.abNO)}`,4,4,{c:'tmb',size:10.5});
    g += D.plate({x:30,y:466,w:396,h:96,label:'critérios de triagem',tw:136,s:4,n:4,dash:true,rx:8});
    ['não recorrente: não aparece em anos seguidos','realizado: já está no resultado, não prometido','documentado: laudo, contrato ou nota explicativa','não disfarça custo operacional normal'].forEach((t,i)=>{
      g += `<rect x="44" y="${487+i*17}" width="8" height="8" rx="2" fill="none" stroke="var(--bc)" ${D.dat({s:4,n:4,hot:[4]})}/>` + Tl(60,495+i*17,t,4,4,{size:10});
    });
    g += B(18,322,3);
    /* ---------- 4. covenant ---------- */
    g += D.edge([[438,420],[458,420]],{s:6,n:6,flow:false});
    g += D.plate({x:458,y:322,w:484,h:150,label:'4 · COVENANT · DÍV. LÍQUIDA / EBITDA',tw:290,s:6,n:6});
    const bx0 = 662, k = 46;
    g += Tl(474,350,`dívida líquida ${nf(P.ND)} · teto ${lv(P.LIM)}`,6,6,{c:'tmb',size:10.5});
    [['Gestão · EBITDA '+nf(X.Eg),X.Eg,X.lev.g,5],['Banco · EBITDA '+nf(X.Eb),X.Eb,X.lev.b,5],['Operacional · '+nf(X.E1),X.E1,X.lev.o,2]].forEach(([t,e,l,n],i)=>{
      const y = 362+i*28, w = l*k, ok = l<=P.LIM;
      g += Tl(474,y+14,t,6,6,{c:i==1?'t1':'tm',size:10.5}) + ln(bx0,y-2,bx0,y+22,6,6);
      g += `<rect class="gr" x="${bx0}" y="${y+2}" width="${w.toFixed(1)}" height="16" rx="2" fill="${ok?'#9aa7b5':'var(--bc)'}" fill-opacity="${ok?.8:.85}" ${D.dat({s:6,n:6,hot:[6]})}/>`;
      g += Tl(900,y+14,lv(l),6,6,{c:'tmb',size:10.5});
    });
    g += `<line x1="${bx0+P.LIM*k}" y1="356" x2="${bx0+P.LIM*k}" y2="446" stroke="#15202c" stroke-dasharray="4 3" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += Tl(474,462,`EBITDA mínimo para cumprir: ${nf(P.ND)} / ${nf(P.LIM,2)} = ${nf(X.Emin)}  ·  falta ${nf(X.Emin-X.Eb)}`,6,6,{c:'tmb',size:10.5});
    g += B(458,322,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:458,y:488,w:484,h:86,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="474" y="508" width="14" height="9" rx="2" fill="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(494,516,'EBITDA total (coluna cinza)',0,0,{c:'t2',size:10,hot:[]});
    g += `<rect x="676" y="508" width="14" height="9" rx="2" fill="${DL.hue(1)}" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(696,516,'efeito do passo (acima soma, abaixo subtrai)',0,0,{c:'t2',size:10,hot:[]});
    g += `<line x1="474" y1="535" x2="496" y2="535" stroke="#15202c" stroke-dasharray="4 3" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(502,539,`teto do covenant ${lv(P.LIM)}`,0,0,{c:'t2',size:10,hot:[]});
    g += Tl(676,539,'barra colorida = rompe o teto; cinza = cumpre',0,0,{c:'t2',size:10,hot:[]});
    g += Tl(474,560,'Δ EBITDA = Q₁(p₁−p₀) − Q₁(c₁−c₀) + (Q₁−Q₀)(p₀−c₀) − ΔF',0,0,{c:'t2',size:10,hot:[]});
    return g;
  },
  steps:[
    {t:'Ponte de EBITDA', d:'$\\Delta E=E_1-E_0$', cap:`O Banco financia a <b>Alvo S.A.</b> e acompanha o covenant de <b>dívida líquida / EBITDA ≤ ${nf(P.LIM,2)}×</b> (dívida líquida de R$ ${nf(P.ND)} mi). O EBITDA operacional foi de <b>R$ ${nf(X.E0)} mi</b> para <b>${nf(X.E1)}</b>, mas a gestão apresenta <b>${nf(X.Eg)}</b>, depois de add-backs. A ponte explica de onde veio a variação, peça por peça.`,
      sym:[['E_0,\\;E_1','EBITDA operacional do ano anterior e do atual'],['Q,\\;p,\\;c','volume, preço e custo variável unitário'],['F','despesas fixas']], ex:`E_0=100\\,(6{,}00-3{,}60)-140=${tx(X.E0)};\\;\\;E_1=105\\,(6{,}20-3{,}76)-148=${tx(X.E1)}`},
    {t:'Volume e preço', d:'$\\Delta V=\\Delta Q\\,(p_0-c_0)$', cap:`O volume subiu de 100 para 105 milhões de unidades. Valorado à <b>margem unitária do ano anterior</b> (6,00 − 3,60 = 2,40), vale <b>${sg(X.vol)}</b>. O preço subiu R$ 0,20 por unidade (+3,3 %) e, aplicado ao volume atual, soma <b>${sg(X.pre)}</b>. Os dois efeitos juntos explicam ${nf(X.vol+X.pre)} de aumento.`,
      sym:[['\\Delta Q','variação do volume'],['p_0-c_0','margem unitária do ano anterior'],['\\Delta p','variação do preço, aplicada a Q_1']], ex:`\\Delta V=5\\times2{,}40=${tx(X.vol)};\\;\\;\\Delta P=105\\times0{,}20=${tx(X.pre)}`},
    {t:'Custo e despesas', d:'$\\Delta C=-Q_1\\,\\Delta c$', cap:`O custo variável por unidade subiu de 3,60 para 3,76 (+4,4 %) e devolve <b>${sg(X.cus)}</b> do EBITDA, ${nf(-X.cus/X.pre*100,0)} % do ganho de preço. As despesas fixas passaram de 140 para 148 (<b>${sg(X.dep)}</b>). A soma fecha o EBITDA operacional em <b>R$ ${nf(X.E1)} mi</b>, ${sg((X.E1/X.E0-1)*100,1)} % sobre o ano anterior.`,
      sym:[['\\Delta c','variação do custo variável unitário'],['\\Delta F','variação das despesas fixas']], ex:`\\Delta C=-105\\times0{,}16=${sx(X.cus)};\\;\\;\\Delta F=-(148-140)=${sx(X.dep)}`},
    {t:'Add-backs da gestão', d:'$E^{aj}=E_1+\\sum_k a_k$', cap:`A gestão apresenta ao banco um <b>EBITDA ajustado de R$ ${nf(X.Eg)} mi</b>: o operacional mais três add-backs (reestruturação 6,0, sinergias pro forma 8,0 e provisão de litígio 4,0, total <b>${nf(X.abT)}</b>). Com ele a alavancagem é ${nf(P.ND)} / ${nf(X.Eg)} = <b>${lv(X.lev.g)}</b>, abaixo do teto de ${lv(P.LIM)}, e o covenant aparece folgado em ${nf(X.head.g*100)} %.`,
      sym:[['a_k','ajuste k que a gestão soma ao EBITDA'],['E^{aj}','EBITDA ajustado pela gestão']], ex:`E^{aj}=${tx(X.E1)}+6+8+4=${tx(X.Eg)};\\;\\;\\dfrac{${tx(P.ND,0)}}{${tx(X.Eg)}}=${tx(X.lev.g,2)}\\times`},
    {t:'Triagem dos add-backs', d:'$\\delta_k\\in\\{0,1\\}$', cap:`O analista testa cada ajuste contra critérios: não recorrente, realizado, documentado e que não esconda custo normal. A <b>reestruturação</b> aparece três anos seguidos e as <b>sinergias</b> ainda não aconteceram: ambas são <b>expurgadas</b> (${nf(X.abNO)}). A <b>provisão de litígio</b> é pontual e tem laudo: fica (${nf(X.abOK)}). Add-backs somam ${nf(X.abT/X.Eg*100)} % do EBITDA ajustado.`,
      sym:[['\\delta_k','1 se o analista aceita o ajuste k, 0 se expurga'],['a_k\\,\\delta_k','ajuste aceito']], ex:`\\sum a_k\\delta_k=6\\cdot0+8\\cdot0+4\\cdot1=${tx(X.abOK)};\\;\\;\\text{expurgo}=${tx(X.abNO)}`},
    {t:'EBITDA do banco', d:'$E^{b}=E_1+\\sum a_k\\delta_k$', cap:`O <b>EBITDA do banco</b> é o operacional mais só os add-backs aceitos: ${nf(X.E1)} + ${nf(X.abOK)} = <b>R$ ${nf(X.Eb)} mi</b>, ${nf(X.abNO)} abaixo do ajustado da gestão (${sg(-X.abNO/X.Eg*100)} %). O crescimento sobre o ano anterior cai de ${sg((X.Eg/X.E0-1)*100)} % (gestão) para <b>${sg((X.Eb/X.E0-1)*100)} %</b>: a qualidade do lucro é menor que a que o relatório sugere.`,
      sym:[['E^{b}','EBITDA que o banco usa no covenant'],['E^{aj}-E^{b}','expurgo: add-backs rejeitados']], ex:`E^{b}=${tx(X.E1)}+${tx(X.abOK)}=${tx(X.Eb)};\\;\\;\\dfrac{${tx(X.Eb)}}{${tx(X.E0)}}-1=${sx((X.Eb/X.E0-1)*100)}\\%`},
    {t:'Covenant refeito', d:'$ND/E^{b}\\le L$', cap:`Com o EBITDA do banco, a alavancagem é ${nf(P.ND)} / ${nf(X.Eb)} = <b>${lv(X.lev.b)}</b>: <b>acima do teto de ${lv(P.LIM)}</b>, onde a gestão mostrava ${lv(X.lev.g)}. Para cumprir seria preciso EBITDA de R$ ${nf(X.Emin)} mi: faltam <b>${nf(X.Emin-X.Eb)}</b>. O ponto não é rescindir o contrato: é discutir waiver, definição de EBITDA no contrato e preço do risco antes que o covenant rompa de fato.`,
      sym:[['ND','dívida líquida (R$ 560,0 mi)'],['L','teto do covenant (4,75×)'],['E_{min}=ND/L','EBITDA mínimo para cumprir']], ex:`\\dfrac{${tx(P.ND,0)}}{${tx(X.Eb)}}=${tx(X.lev.b,2)}\\times>4{,}75\\times;\\;\\;E_{min}=\\dfrac{560}{4{,}75}=${tx(X.Emin)}`}
  ],
  fm:[
    {n:0, tex:'E=Q\\,(p-c)-F', lbl:'EBITDA operacional: volume × margem unitária menos despesas fixas'},
    {n:1, tex:'\\Delta V=(Q_1-Q_0)\\,(p_0-c_0)', lbl:'efeito volume, à margem unitária do ano anterior'},
    {n:1, tex:'\\Delta P=Q_1\\,(p_1-p_0)', lbl:'efeito preço, sobre o volume atual', hot:[1]},
    {n:2, tex:'\\Delta C=-Q_1\\,(c_1-c_0),\\qquad \\Delta F=-(F_1-F_0)', lbl:'efeito custo variável e despesas fixas'},
    {n:2, tex:'E_1=E_0+\\Delta V+\\Delta P+\\Delta C+\\Delta F', lbl:'identidade exata, sem resíduo', hot:[1,2]},
    {n:3, tex:'E^{aj}=E_1+\\sum_k a_k', lbl:'EBITDA ajustado pela gestão'},
    {n:4, tex:'\\delta_k\\in\\{0,1\\}\\;\\text{(aceita ou expurga)}', lbl:'triagem: recorrência, caixa e documento'},
    {n:5, tex:'E^{b}=E_1+\\sum_k a_k\\,\\delta_k', lbl:'EBITDA do banco: só os add-backs aceitos'},
    {n:6, tex:'\\text{Alav.}=\\dfrac{ND}{E^{b}}\\le L,\\qquad E_{min}=\\dfrac{ND}{L}', lbl:'covenant refeito e EBITDA mínimo para cumprir', hot:[5,6]}
  ],
  charts:[
    {name:'Ponte de EBITDA', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo da Alvo S.A. (R$ mi, empresa fictícia). Do EBITDA operacional do ano anterior (${nf(X.E0)}), soma volume ${sg(X.vol)} e preço ${sg(X.pre)}, subtrai custo ${sg(X.cus)} e despesas ${sg(X.dep)}, e chega a ${nf(X.E1)}. A coluna laranja são os add-backs da gestão (${sg(X.abT)}) que levam ao ajustado de ${nf(X.Eg)}; o expurgo de ${nf(X.abNO)} leva ao EBITDA do banco, ${nf(X.Eb)}. Passe o mouse nas colunas.`,
      fn: api => {
        const {ctx} = api;
        const nm = ['EBITDA ano anterior','Efeito volume','Efeito preço','Efeito custo variável','Efeito despesas fixas','EBITDA operacional','Add-backs da gestão','EBITDA ajustado (gestão)','Expurgo dos add-backs frágeis','EBITDA do banco'];
        api.legend([{name:'total',col:DL.SER[0]},{name:'soma',col:DL.SER[2]},{name:'subtrai',col:DL.SER[4]},{name:'add-backs da gestão',col:DL.SER[1]}]);
        api.table(['Etapa','R$ mi','Acumulado'], SEQ.map((q,i)=>[nm[i], q[4]==='tot'?nf(q[3]):sg(q[3]-q[2]), nf(q[3])]));
        const F = api.frame({l:46, r:14, t:16, b:50, xmin:0, xmax:10, ymin:0, ymax:140, xticks:false, yt:[0,40,80,120], yf:v=>String(v), yl:'R$ mi'});
        const band = (F.x1-F.x0)/10, bw = Math.min(46, band*.66), t0 = api.now(); let hv = -1; const geo = [];
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000;
          api.clear(); F.draw(); geo.length = 0;
          SEQ.forEach(([l1,l2,a,b,n],i)=>{
            const tot = n==='tot', p = api.ease((u-i*.3)/.7), cx = F.x0+band*i+band/2, bx = cx-bw/2;
            const col = tot ? DL.SER[0] : n===3 ? DL.SER[1] : (b>=a ? DL.SER[2] : DL.SER[4]);
            const e = a+(b-a)*p, top = Math.max(a,e), bot = Math.min(a,e);
            ctx.globalAlpha = hv>=0&&hv!==i ? .45 : 1; ctx.fillStyle = col; ctx.fillRect(bx, F.Y(top), bw, Math.max(.5,F.Y(bot)-F.Y(top))); ctx.globalAlpha = 1;
            geo.push({i,x:bx,w:bw});
            if (p>.6) api.text(tot ? nf(b) : sg(b-a), cx, F.Y(Math.max(a,b))-6, {size:11, col:DL.TOK.t1, weight:700, align:'center'});
            api.text(l1, cx, F.y1+15, {size:10.5, col:DL.TOK.t1, weight:600, align:'center'});
            if (l2) api.text(l2, cx, F.y1+28, {size:10.5, col:DL.TOK.t2, align:'center'});
            if (i<9 && p>.9){ ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(bx+bw, F.Y(b)); ctx.lineTo(bx+band, F.Y(b)); ctx.stroke(); ctx.restore(); }
          });
          return u < 4.2 || hv>=0;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = -1; api.untip(); draw(); return; }
          const g = geo.find(g=>x>=g.x&&x<=g.x+g.w); hv = g?g.i:-1; draw();
          if (g){ const q = SEQ[g.i]; api.tip(`<b>${nm[g.i]}</b><br>${q[4]==='tot'?nf(q[3]):sg(q[3]-q[2])} R$ mi<br>acumulado: ${nf(q[3])}`, x, y); } else api.untip(); });
        return {};
      }},
    {name:'Alavancagem × teto', prov:'calc', note:`<b>Cálculo exato</b>: dívida líquida de ${nf(P.ND)} dividida por cada definição de EBITDA do exemplo. Só a leitura da gestão, com todos os add-backs (${nf(X.Eg)}), cumpre o teto de ${lv(P.LIM)} (${lv(X.lev.g)}); aceitando apenas o add-back documentado, o EBITDA é ${nf(X.Eb)} e a alavancagem ${lv(X.lev.b)}; sem nenhum ajuste, ${lv(X.lev.o)}. O contrato real define o que conta como EBITDA: o exemplo mostra por que essa cláusula importa para o credor.`,
      fn: api => {
        const sc = [['Gestão (todos os add-backs)',X.Eg,X.lev.g],['Banco (só os aceitos)',X.Eb,X.lev.b],['Operacional (sem add-backs)',X.E1,X.lev.o]];
        return DL.C.bars({cats:sc.map(x=>x[0]), series:[{name:'dívida líquida / EBITDA', vals:sc.map(x=>x[2]), col:DL.SER[0], colf:i=>sc[i][2]>P.LIM?DL.SER[4]:DL.SER[0]}], min:0, max:6, dec:2, unit:'×', ref:{v:P.LIM,label:`teto ${lv(P.LIM)}`}, hl:[1], xl:'dívida líquida / EBITDA (×)', catHead:'Definição de EBITDA', axf:v=>nf(v,0)+'×',
          tipx:i=>`EBITDA ${nf(sc[i][1])} · folga ${sg((1-sc[i][2]/P.LIM)*100)} % do teto`})(api);
      }}
  ],
  cards:{
    oque:'Decomposição da variação do <b>EBITDA</b> entre dois anos em volume, preço, custo variável e despesas fixas, seguida da <b>triagem dos add-backs</b> (ajustes não recorrentes) que a gestão soma ao resultado. O analista de crédito refaz a alavancagem do covenant com o EBITDA que aceita.',
    intuicao:'Como conferir o troco: a ponte mostra de onde veio o lucro e a triagem separa o que é lucro do que é promessa. Um covenant folgado no papel pode estourar na conta do credor.',
    quando:'Análise de crédito de empresas e de financiamentos estruturados, acompanhamento trimestral de covenants, negociação de waiver e redação de cláusulas de EBITDA em contratos. Também na revisão de planos de FP&A em que o ajustado se afasta do operacional.',
    limite:'Volume, preço e custo dependem da ordem de cálculo (aqui: volume à margem antiga; preço e custo ao volume novo). O exemplo tem um produto e custo unitário único; empresas multiprodutos precisam de mix. A triagem é julgamento do analista, não regra: o contrato manda no que vale como EBITDA. Dívida líquida e caixa são tomados como dados.',
    custo:'Esforço baixo para a ponte e alto para a triagem: exige demonstrações, notas explicativas, contratos de dívida e conversa com o tomador. O ganho é de qualidade do lucro e de tempo para agir antes de a ruptura aparecer no balanço.'
  },
  refs:[
    {k:'read', t:'Rosenbaum, J.; Pearl, J. (2020). Investment Banking: Valuation, LBOs, M&A, and IPOs (3rd ed.). Wiley.'}
  ],
  books:[['rosenbaum','Definição e ajustes do EBITDA, covenants e análise de crédito em transações'],['alexander','Análise de variações e ponte de resultado em FP&A'],['penman','Qualidade do lucro e análise de demonstrações financeiras']]
});
})();
