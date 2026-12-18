/* Razão de alavancagem — BCBS (2014), Basel III Leverage Ratio Framework and Disclosure Requirements (bcbs270).
   Razão = capital de Nível I / medida de exposição total (sem ponderação por risco) ≥ 3%. O piso de 3% e a definição (Nível I sobre exposição) seguem o padrão.
   As linhas não usadas são compromissos de crédito (as mesmas do LCR, saída 10%, e do NSFR, RSF 5%): no bcbs270 entram pelo CCF do método padronizado, 20% para prazo ≤ 1 ano (piso de 10%; só as canceláveis sem condição ficam em 10%).
   Exemplo: o Banco do LCR/NSFR (R$ mi): ativo 2.810; linhas não usadas 400; sem derivativos nem compromissadas na base; Nível I = CET1 = 260 (sem AT1).
   RWA de 2.000 (crédito 1.600 + mercado 50 + operacional 350, como no modelo de Capital do atlas); mínimo de CET1 de 7,0% (4,5% + 2,5% de conservação).
   Banco B: o mesmo Nível I e o mesmo RWA, com +6.150 de títulos públicos (ponderação 0%) financiados por compromissadas, que entram na exposição.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const T1 = 260, AT1 = 0, ON = 2810, LIN = 400, CCF = .20, RWA = 2000, MINLR = .03, MINCET1 = .07, XB = 6150;
function run(o) {
  o = Object.assign({x:0}, o || {});
  const off = LIN * CCF, exp = ON + off + o.x, lr = T1 / exp, cet1 = (T1 - AT1) / RWA, dens = RWA / exp;
  const capRisk = MINCET1 * RWA, capLev = MINLR * exp, bind = capLev > capRisk ? 'alavancagem' : 'risco', need = Math.max(capRisk, capLev), slack = T1 - need;
  return {off, exp, lr, cet1, dens, capRisk, capLev, bind, need, slack, cap:T1 / MINLR};
}
const A = run(), Bk = run({x:XB});
const XSTAR = A.cap - A.exp, SH = XSTAR + A.exp;
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const sg = (v, d = 1) => (v > 0 ? '+' : '') + nf(v, d);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'leverage', name:'Alavancagem', full:'Razão de alavancagem: Nível I sobre a exposição total sem ponderação, o backstop do capital baseado em risco', year:2014,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Basel III Leverage Ratio Framework and Disclosure Requirements (bcbs270)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`Com Nível I de R$ ${nf(T1,0)} mi e exposição de ${nf(A.exp,0)}, a alavancagem do Banco é ${pc(A.lr,2)} (piso de 3%). Um banco B, com o mesmo CET1 de ${pc(A.cet1)}, mas ${nf(Bk.exp,0)} de exposição em ativos sem risco, falha: ${pc(Bk.lr,2)}.`,
  diaTitle:'Nível I ÷ exposição total sem ponderação ≥ 3% → comparado ao CET1 sobre RWA → banco de baixo risco → restrição ativa',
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
    /* ---------- 1. Nível I ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'CAPITAL DE NÍVEL I',tw:tw('CAPITAL DE NÍVEL I'),s:0,n:0,hot:[0]});
    g += L(34,52,'CET1 (capital social e reservas)',0,{c:'t1'}) + Rr(306,52,nf(T1-AT1,1),0);
    g += L(34,70,'capital adicional (AT1)',0,{c:'t1'}) + Rr(306,70,nf(AT1,1),0);
    g += L(34,88,'deduções (goodwill, intangíveis)',0,{c:'t1'}) + Rr(306,88,nf(0,1),0,{c:'t2'});
    g += ln(30,96,306,96,0);
    g += L(34,112,'Nível I',0,{c:'tmb'}) + Rr(306,112,nf(T1,1),0,{c:'tmb'});
    g += rc(34,124,T1*.9,14,0,HUE[0],.85) + T(34+T1*.9/2,135,nf(T1,0),0,{size:10,c:'tmb'});
    g += L(34,160,'só capital que absorve perda em operação:',0,{c:'t2',size:9.5}) + L(34,174,'o Nível I do Banco é todo CET1',0,{c:'t2',size:9.5});
    g += L(34,200,'Nível I ilustrativo = PL do Banco do LCR',0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. exposição ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'EXPOSIÇÃO TOTAL · SEM PESO',tw:tw('EXPOSIÇÃO TOTAL · SEM PESO'),s:1,n:1,hot:[1]});
    g += L(346,50,'item',1,{c:'tmb'}) + ['valor','CCF','exposição'].map((h,i)=>Rr([490,540,618][i],50,h,1,{c:'tmb'})).join('');
    g += ln(342,56,618,56,1);
    [['Ativos do balanço',ON,1],['Linhas não usadas',LIN,CCF],['Derivativos e repos',0,1]].forEach(([nm,v,c],i)=>{ const y = 76 + i * 20;
      g += L(346,y,nm,1,{c:'t1',size:10.5}) + Rr(490,y,nf(v,0),1) + Rr(540,y,nf(c*100,0)+'%',1,{c:'t2'}) + Rr(618,y,nf(v*c,1),1); });
    g += ln(342,128,618,128,1);
    g += L(346,144,'exposição total',1,{c:'tmb'}) + Rr(618,144,nf(A.exp,1),1,{c:'tmb'});
    g += rc(346,154,ON*.095,10,1,HUE[1],.85) + rc(346+ON*.095,154,A.off*.095,10,1,HUE[3],.9);
    g += L(346,184,'sem ponderar por risco: R$ 1 de título público',1,{c:'t1'}) + L(346,198,'pesa o mesmo que R$ 1 de crédito',1,{c:'t1'});
    g += L(346,212,'CCF de 20%: compromisso de crédito ≤ 1 ano',1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. razão ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'RAZÃO DE ALAVANCAGEM',tw:tw('RAZÃO DE ALAVANCAGEM'),s:2,n:2,hot:[2]});
    g += L(660,54,'Nível I',2,{c:'t1'}) + Rr(928,54,nf(T1,1),2) + L(660,72,'exposição total',2,{c:'t1'}) + Rr(928,72,nf(A.exp,1),2);
    g += ln(656,80,934,80,2);
    g += L(660,96,'razão = Nível I / exposição',2,{c:'tmb'}) + Rr(928,96,pc(A.lr,2),2,{c:'tmb'});
    const kx = 250 / 0.10;
    g += rc(664,112,A.lr*kx,10,2,HUE[2],.9) + ln(664+MINLR*kx,106,664+MINLR*kx,128,2,'3 3','#c2416b');
    g += T(664+MINLR*kx,139,'piso 3%',2,{c:'t2',size:9}) + T(664+A.lr*kx,139,pc(A.lr,1),2,{c:'tmb',size:9});
    g += L(660,160,`exposição máxima com o Nível I: ${nf(T1,0)} / 3% = ${nf(A.cap,0)}`,2,{c:'t1'});
    g += L(660,176,`folga de ${nf(XSTAR,0)} em ativos (de ${nf(A.exp,0)} até ${nf(A.cap,0)})`,2,{c:'t1'});
    g += L(660,196,'o piso vale para todos: não depende do risco do ativo',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. capital pelo risco ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'CAPITAL PONDERADO AO RISCO',tw:tw('CAPITAL PONDERADO AO RISCO'),s:3,n:3,hot:[3]});
    g += L(34,268,'RWA (modelo de Capital)',3,{c:'t1'}) + Rr(302,268,nf(RWA,0),3) + L(34,286,'CET1 = 260 / RWA',3,{c:'tmb'}) + Rr(302,286,pc(A.cet1),3,{c:'tmb'});
    g += L(34,304,'RWA / exposição (densidade)',3,{c:'t1'}) + Rr(302,304,pc(A.dens),3);
    g += ln(30,312,306,312,3);
    g += L(34,328,`mínimo ${pc(MINCET1)} (4,5% + 2,5% de conservação)`,3,{c:'t1'});
    g += L(34,344,'capital exigido pelo risco',3,{c:'t1'}) + Rr(302,344,nf(A.capRisk,1),3);
    g += L(34,360,'folga sobre o Nível I',3,{c:'t1'}) + Rr(302,360,sg(T1-A.capRisk,1),3);
    g += D.box({x:34,y:372,w:268,h:48,t:'CET1 '+pc(A.cet1),sub:`densidade de RWA alta: ${pc(A.dens)} da exposição`,s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. banco B ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'BANCO B · ATIVOS DE BAIXO RISCO',tw:tw('BANCO B · ATIVOS DE BAIXO RISCO'),s:4,n:4,hot:[4]});
    g += L(346,266,'mesmo Nível I e mesmo RWA; títulos públicos',4,{c:'t1'}) + L(346,280,`(peso 0%) de ${nf(XB,0)} financiados por repos`,4,{c:'t1'});
    const bx = .02;
    g += L(346,304,'Banco',4,{c:'t1'}) + rc(396,295,A.exp*bx,10,4,HUE[1],.85) + L(396+A.exp*bx+5,304,nf(A.exp,0),4);
    g += L(346,322,'Banco B',4,{c:'t1'}) + rc(396,313,Bk.exp*bx,10,4,HUE[1],.85) + L(396+Bk.exp*bx+5,322,nf(Bk.exp,0),4);
    g += L(346,342,'RWA igual nos dois',4,{c:'t2',size:9.5}) + ln(396+RWA*bx,290,396+RWA*bx,328,4,'3 3','#444');
    g += L(346,358,`CET1 ${pc(Bk.cet1)} nos dois; densidade B ${pc(Bk.dens)}`,4,{c:'t1'});
    g += D.box({x:346,y:372,w:268,h:48,t:'alavancagem B '+pc(Bk.lr,2),sub:`abaixo de 3%, com CET1 de ${pc(Bk.cet1)}`,s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. restrição ativa ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'QUAL RESTRIÇÃO PESA',tw:tw('QUAL RESTRIÇÃO PESA'),s:5,n:5,hot:[5]});
    g += L(660,264,'capital exigido (R$ mi)',5,{c:'tmb'}) + Rr(850,264,'Banco',5,{c:'tmb'}) + Rr(928,264,'Banco B',5,{c:'tmb'});
    g += ln(656,270,934,270,5);
    [['risco (7% · RWA)',A.capRisk,Bk.capRisk],['alavancagem (3% · exp.)',A.capLev,Bk.capLev],['Nível I disponível',T1,T1]].forEach(([nm,a,b],i)=>{ const y = 286 + i * 16;
      g += L(660,y,nm,5,{c:'t1'}) + Rr(850,y,nf(a,1),5) + Rr(928,y,nf(b,1),5); });
    g += ln(656,334,934,334,5);
    g += L(660,350,'restrição ativa',5,{c:'tmb'}) + Rr(850,350,A.bind,5,{c:'tmb'}) + Rr(928,350,Bk.bind,5,{c:'tmb'});
    g += D.box({x:660,y:372,w:268,h:48,t:`folga ${sg(A.slack,0)} · B ${sg(Bk.slack,0)}`,sub:'Nível I − maior exigência: B precisa de mais capital',s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. crescimento até o piso ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'CRESCIMENTO ATÉ O PISO',tw:tw('CRESCIMENTO ATÉ O PISO'),s:6,n:6,hot:[6]});
    const sx = x => 70 + x / 7000 * 300, sy = v => 570 - v * 6.2;
    g += ln(64,570,376,570,6) + ln(64,sy(MINLR*100),376,sy(MINLR*100),6,'3 3','#c2416b') + ln(64,484,64,570,6);
    g += Rr(58,sy(3)+3,'3%',6,{c:'t2',size:9}) + Rr(58,sy(13)+3,'13%',6,{c:'t2',size:9});
    [0,2000,4000,6000].forEach(x=>{ g += T(sx(x),582,nf(x,0),6,{c:'t2',size:9}); });
    g += ln(64,sy(A.cet1*100),376,sy(A.cet1*100),6,null,HUE[3]) + L(300,sy(A.cet1*100)-4,'CET1',6,{c:'t2',size:9.5});
    const pts = []; for (let x = 0; x <= 7000; x += 250) pts.push(`${sx(x).toFixed(1)},${sy(run({x}).lr*100).toFixed(1)}`);
    g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${HUE[2]}" stroke-width="2.2" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += `<circle cx="${sx(0)}" cy="${sy(A.lr*100)}" r="4" fill="${HUE[5]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(0)+7,sy(A.lr*100)+24,pc(A.lr,1),6,{c:'tmb',size:9.5});
    g += `<circle cx="${sx(XSTAR)}" cy="${sy(MINLR*100)}" r="4" fill="${HUE[4]}" ${D.dat({s:6,n:6,hot:[6]})}/>` + L(sx(XSTAR)-6,sy(MINLR*100)-8,`+${nf(XSTAR,0)}`,6,{c:'tmb',size:9.5,a:'end'});
    g += L(392,478,'ativo extra sem peso (repos + títulos)',6,{c:'tmb'});
    g += L(392,498,`CET1 fica em ${pc(A.cet1)}: RWA não muda`,6,{c:'t1'});
    g += L(392,514,`alavancagem cai até 3% em +${nf(XSTAR,0)}`,6,{c:'t1'});
    g += L(392,530,`exposição de ${nf(SH,0)} = ${nf(SH/ON,1)}× o ativo`,6,{c:'t1'});
    g += L(392,550,`Banco B (+${nf(XB,0)}): ${pc(Bk.lr,2)}`,6,{c:'tmb'});
    g += L(392,570,'X* = Nível I / 3% − exposição atual',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'Nível I  CET1 + capital adicional (AT1)',0,{c:'t2'}) + L(660,494,'CCF  fator de conversão de crédito (fora do balanço)',0,{c:'t2'}) + L(660,510,'RWA  ativos ponderados pelo risco',0,{c:'t2'}) + L(660,526,'repo  compromissada: entra na exposição',0,{c:'t2'});
    g += L(660,545,'Exposições ilustrativas; CCF do bcbs270.',0,{c:'t2',size:10}) + L(660,570,'Banco do LCR/NSFR; R$ milhões.',0,{c:'t2',size:10}) + L(660,583,'Banco B: o mesmo Nível I e RWA, mais exposição.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Capital de Nível I', d:'$T_1=CET1+AT1$', cap:`A razão de alavancagem usa o capital de <b>Nível I</b>: CET1 mais capital adicional (AT1), menos as deduções (goodwill, intangíveis). O Banco tem <b>R$ ${nf(T1,0)} mi</b>, todo CET1 (o PL do Banco do LCR), sem AT1 e sem deduções, por simplificação.`,
      sym:[['T_1','capital de Nível I'],['CET1','capital principal'],['AT1','capital adicional de Nível I']], ex:`T_1=${tx(T1-AT1,0)}+${tx(AT1,0)}=${tx(T1,0)}`},
    {t:'Exposição total', d:'$EXP=\\sum_i V_i\\,c_i$', cap:`A medida de exposição soma <b>sem ponderar por risco</b>: ativos no balanço (${nf(ON,0)}) mais itens fora do balanço pelo fator de conversão. As linhas não usadas de ${nf(LIN,0)} entram a ${pc(CCF,0)} (compromisso ≤ 1 ano), ${nf(A.off,0)}; derivativos e repos são zero na base. <b>Exposição: R$ ${nf(A.exp,0)} mi.</b>`,
      sym:[['V_i','valor do item i'],['c_i','fator de conversão (balanço: 100%)']], ex:`EXP=${tx(ON,0)}+0{,}10\\times${tx(LIN,0)}=${tx(A.exp,0)}`},
    {t:'Razão de alavancagem', d:'$LR=T_1/EXP\\ge3\\%$', cap:`LR = ${nf(T1,0)} ÷ ${nf(A.exp,0)} = <b>${pc(A.lr,2)}</b>, bem acima do piso de 3%. Com Nível I de ${nf(T1,0)}, o Banco poderia ter até ${nf(A.cap,0)} de exposição: <b>R$ ${nf(XSTAR,0)} mi</b> de folga. O índice é simples e não discrimina o risco do ativo: um título público conta como um crédito.`,
      sym:[['LR','razão de alavancagem (leverage ratio)'],['3\\%','piso do BCBS']], ex:`LR=\\dfrac{${tx(T1,0)}}{${tx(A.exp,0)}}=${tx(A.lr*100,2)}\\%`},
    {t:'Capital pelo risco', d:'$CET1/RWA\\ge7\\%$', cap:`O capital baseado em risco usa o RWA: com RWA de ${nf(RWA,0)}, o CET1 é ${nf(T1,0)} ÷ ${nf(RWA,0)} = <b>${pc(A.cet1)}</b>, contra o mínimo ilustrativo de ${pc(MINCET1)} (4,5% + 2,5% de conservação): exigência de ${nf(A.capRisk,0)}. O RWA do Banco é ${pc(A.dens)} da exposição: carteira de crédito de ponderação alta.`,
      sym:[['RWA','ativos ponderados pelo risco'],['7\\%','4,5% de CET1 mínimo + 2,5% de conservação']], ex:`\\dfrac{${tx(T1,0)}}{${tx(RWA,0)}}=${tx(A.cet1*100,1)}\\%`},
    {t:'Banco de baixo risco', d:'$LR_B=T_1/EXP_B$', cap:`O Banco B tem o mesmo Nível I e o mesmo RWA, mas ${nf(XB,0)} de títulos públicos (peso 0%) financiados por compromissadas, que entram na exposição: <b>${nf(Bk.exp,0)}</b>. O CET1 continua ${pc(Bk.cet1)}, mas a alavancagem é <b>${pc(Bk.lr,2)}</b>, abaixo de 3%. A razão de alavancagem faz o papel de backstop.`,
      sym:[['EXP_B','exposição do Banco B (com repos)']], ex:`LR_B=\\dfrac{${tx(T1,0)}}{${tx(A.exp,0)}+${tx(XB,0)}}=${tx(Bk.lr*100,2)}\\%`, ms:5200},
    {t:'Restrição ativa', d:'$K=\\max(K_{risco},K_{alav})$', cap:`Qual regra exige mais capital? No Banco, o risco: ${nf(A.capRisk,0)} contra ${nf(A.capLev,1)} da alavancagem, com folga de ${nf(A.slack,0)}. No Banco B, a <b>alavancagem</b>: ${nf(Bk.capLev,0)} contra ${nf(Bk.capRisk,0)} do risco, e faltam ${nf(-Bk.slack,0)} de Nível I. A restrição ativa é a maior das duas.`,
      sym:[['K','capital exigido (a maior das duas regras)']], ex:`K_B=\\max(0{,}07\\times${tx(RWA,0)},\\,0{,}03\\times${tx(Bk.exp,0)})=${tx(Bk.need,0)}`, ms:5200},
    {t:'Crescimento até o piso', d:'$X^*=T_1/3\\%-EXP$', cap:`Quanto ativo sem peso o Banco pode somar até tocar 3%? X* = ${nf(T1,0)} ÷ 0,03 − ${nf(A.exp,0)} = <b>R$ ${nf(XSTAR,0)} mi</b>, exposição de ${nf(SH,0)} (${nf(SH/ON,1)}× o ativo). Durante todo o crescimento o RWA e o CET1 (${pc(A.cet1)}) não mudam: só a alavancagem acusa.`,
      sym:[['X^*','ativo adicional de ponderação 0% até o piso']], ex:`X^*=\\dfrac{${tx(T1,0)}}{0{,}03}-${tx(A.exp,0)}=${tx(XSTAR,0)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'T_1=CET1+AT1-\\text{deduções}', lbl:'capital de Nível I'},
    {n:1, tex:'EXP=\\sum_i V_i\\,c_i', lbl:'exposição: balanço a 100%, fora do balanço pelo CCF'},
    {n:2, tex:'LR=\\dfrac{T_1}{EXP}\\ge3\\%', lbl:'razão de alavancagem'},
    {n:3, tex:'CET1_{\\%}=\\dfrac{CET1}{RWA}\\ge7\\%', lbl:'capital baseado em risco (mínimo + conservação)'},
    {n:4, tex:'LR_B=\\dfrac{T_1}{EXP+X}', lbl:'ativo X sem peso e sem efeito no RWA'},
    {n:5, tex:'K=\\max\\,(7\\%\\cdot RWA,\\;3\\%\\cdot EXP)', lbl:'a regra que mais exige capital'},
    {n:6, tex:'X^*=\\dfrac{T_1}{3\\%}-EXP', lbl:'ativo adicional até o piso de 3%'}
  ],
  charts:[
    {name:'Alavancagem × ativo extra', prov:'calc', note:`<b>Cálculo exato</b>: alavancagem com X de ativo extra de ponderação 0% (Nível I de ${nf(T1,0)}). O CET1 sobre RWA fica em ${pc(A.cet1)}; cruza 3% em X* = ${nf(XSTAR,0)}.`,
      fn: api => { const xs = []; for (let x = 0; x <= 7000; x += 250) xs.push(x);
        return DL.C.lines({series:[{name:'alavancagem', pts:xs.map(x=>[x, run({x}).lr*100]), col:DL.SER[0], w:2.4},{name:'CET1 / RWA', pts:[[0,A.cet1*100],[7000,A.cet1*100]], col:DL.SER[3], w:1.8},{name:'piso 3%', pts:[[0,3],[7000,3]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:0, xmax:7000, ymin:0, ymax:14, xt:[0,1000,2000,3000,4000,5000,6000,7000], yt:[0,3,6,9,13], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'ativo extra de ponderação 0% (R$ mi)', yl:'%',
          points:[{x:0, y:A.lr*100, col:DL.SER[0], label:pc(A.lr,1), dx:8, dy:34},{x:XSTAR, y:3, col:DL.SER[4], label:'X* = '+nf(XSTAR,0), dx:-8, dy:-10, align:'right'},{x:XB, y:Bk.lr*100, col:DL.SER[1], label:'Banco B '+pc(Bk.lr,2), dx:-8, dy:18, align:'right'}]})(api); }},
    {name:'Capital exigido', prov:'calc', note:`<b>Cálculo exato</b>: capital exigido pelo risco (7% do RWA) e pela alavancagem (3% da exposição) contra o Nível I de ${nf(T1,0)}. No Banco B, a alavancagem (${nf(Bk.capLev,0)}) supera o Nível I.`,
      fn: api => DL.C.bars({cats:['Banco','Banco B'], series:[{name:'risco (7% · RWA)', vals:[A.capRisk,Bk.capRisk], col:DL.SER[0]},{name:'alavancagem (3% · exposição)', vals:[A.capLev,Bk.capLev], col:DL.SER[4]},{name:'Nível I disponível', vals:[T1,T1], col:'#b9c3ce'}], horiz:false, dec:0, catHead:'Banco', labelAll:true, thick:30, yl:'R$ milhões', max:320})(api)}
  ],
  cards:{
    oque:'Razão simples entre o capital de Nível I e a exposição total, sem ponderação por risco, com piso de 3%. É uma rede de segurança (backstop) para o capital baseado em risco, que pode ser reduzido por modelos internos e ativos de baixo peso.',
    intuicao:'É a balança sem truques: cada real de ativo pesa igual, crédito ou título público. Quem enche o balanço de ativos seguros vai bem no RWA, mas tem pouco capital por ativo.',
    quando:'Banco com carteira de baixo risco ponderado (tesouraria grande, repos, imobiliário de baixo peso) ou que cresce o balanço rápido: o limite de 3% costuma ser a restrição ativa, e o Nível I vira o recurso escasso.',
    limite:'O RWA e o mínimo de 7% são ilustrativos; o CCF de 20% supõe linhas de até 1 ano; faltam derivativos, ajustes de repos, deduções do Nível I e a regra local (no Brasil, o BCB tem norma própria). O exemplo mostra o mecanismo, não o cálculo regulatório completo.',
    custo:'Baixo: uma divisão com a exposição consolidada. O trabalho está em reunir a medida de exposição completa (derivativos, repos, itens fora do balanço) e em planejar o Nível I para as metas de crescimento.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2014). Basel III Leverage Ratio Framework and Disclosure Requirements. bcbs270. Bank for International Settlements.'}
  ],
  books:[['bessis','Capital, alavancagem e solvência do banco'],['choudhry','Gestão do balanço, capital e alavancagem']]
});
})();
