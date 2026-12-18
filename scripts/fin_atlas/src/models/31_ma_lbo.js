/* LBO pelo lado do banco credor — Jensen (AER 1986); Kaplan (JFE 1989); Kaplan & Strömberg (JEP 2009); Axelson et al. (JF 2013).
   Exemplo: Alvo S.A., EBITDA 100, compra a 8,0×, sênior 3,5× (Banco) + sub 1,5× (PIK 17%) + equity 300.
   Todas as contas saem de run(): diagrama, fórmulas, legendas e gráficos usam os mesmos números. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {E0:100, g:.06, mIn:8, mOut:8, lvS:3.5, lvB:1.5, rS:.14, rB:.17, da:25, capex:.20, nwc:.5, tax:.34, shock:.25};
const LIM = [5.5, 5.5, 5.0, 4.5, 4.25, 4.0];   /* teto do covenant de alavancagem: ano 0 (fechamento) a 5 */
const ICRMIN = 2.0;
function run(o){
  o = Object.assign({}, P, o||{});
  const EV = o.mIn*o.E0, S0 = o.lvS*o.E0, B0 = o.lvB*o.E0, EQ = EV-S0-B0;
  let s = S0, b = B0, prev = o.E0; const rows = [{t:0, e:o.E0, s:S0, b:B0, lev:(S0+B0)/o.E0}];
  for (let t=1;t<=5;t++){
    let e = o.E0*Math.pow(1+o.g,t); if (o.stress && t>=2) e *= (1-o.shock);
    const capex = o.capex*e, dnwc = o.nwc*Math.max(e-prev,0), iS = o.rS*s, iB = o.rB*b;
    const tax = Math.max(0, o.tax*(e-o.da-iS-iB));
    const fcf = e-capex-tax-iS-dnwc, rep = Math.min(fcf, s);
    s = s-rep; b = b+iB;
    rows.push({t, e, capex, dnwc, iS, iB, tax, fcf, rep, s, b, lev:(s+b)/e, icr:e/iS, head:1-((s+b)/e)/LIM[t]});
    prev = e;
  }
  const r5 = rows[5], EV5 = o.mOut*r5.e, EQ5 = EV5-r5.s-r5.b, moic = EQ5/EQ, irr = Math.pow(moic,1/5)-1;
  return {EV, S0, B0, EQ, rows, EV5, EQ5, moic, irr};
}
const BASE = run(), STR = run({stress:true});
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const R = BASE.rows, Q = STR.rows;
const minHead = R.slice(1).reduce((a,r)=>r.head<a.head?r:a);
const breach = Q.slice(1).find(r=>r.lev>LIM[r.t] || r.icr<ICRMIN);
const wtd = (R[1].iS+R[1].iB)/(BASE.S0+BASE.B0)*100;
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];

DL.model({
  id:'lbo', name:'LBO', full:'Leveraged buyout pelo lado do banco credor: estrutura, desalavancagem, retorno e covenants', year:1986,
  authors:'Michael C. Jensen', venue:'American Economic Review',
  fam:'ma', tipo:'val', apps:['transacao','credito'],
  summary:`O sponsor compra a empresa com muita dívida e o caixa dela amortiza o term loan do banco (cash sweep). Para o credor importa a desalavancagem e a folga dos covenants: um choque de −25% rompe o teto no ano ${breach.t}.`,
  diaTitle:'Alvo S.A. · fontes e usos, cronograma de dívida, FCF, retorno e covenants',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    let g = '';
    /* ---------- 1. fontes e usos ---------- */
    g += D.plate({x:18,y:18,w:312,h:300,label:'FONTES E USOS · R$ MI',tw:176,s:0,n:0,hot:[0]});
    g += T(92,58,'USOS',0,{c:'tmb'}) + T(252,58,'FONTES',0,{c:'tmb'});
    const k = .22, y1 = 244;
    g += D.box({x:40,y:y1-BASE.EV*k,w:104,h:BASE.EV*k,t:'EV 800,0',sub:'Alvo S.A. · 8,0×',s:0,n:0,c:'dark',badge:false});
    g += D.op({x:167,y:150,r:11,t:'=',s:0,n:0,fs:15});
    let yy = y1;
    [['Sênior · 350,0','3,5× · o Banco',BASE.S0,'gold'],['Sub · 150,0 · 1,5×','',BASE.B0,'soft'],['Equity · 300,0','sponsor · 37,5%',BASE.EQ,'soft']].forEach(([t,sub,v,c])=>{
      yy -= v*k; g += D.box({x:190,y:yy,w:124,h:v*k,t,sub:sub||undefined,s:0,n:0,c,badge:false,fs:t.length>16?11:12.5});
    });
    g += T(174,270,'EBITDA 100,0 × 8,0 = EV 800,0',0,{size:10.5}) + T(174,288,'dívida 5,0× EBITDA · equity 37,5%',0) + T(174,306,'sênior = 43,8% do EV (cuidado do Banco)',0);
    g += B(18,18,0);
    g += D.edge([[314,200],[337,200],[337,82],[346,82]],{s:1,n:1});
    /* ---------- 2. estrutura da dívida ---------- */
    g += D.plate({x:346,y:18,w:596,h:122,label:'ESTRUTURA DA DÍVIDA · TRANCHES',tw:240,s:1,n:1,hot:[1]});
    const CX = [530,596,660,730,820,908];
    ['R$ mi','× EBITDA','juros a.a.','juros ano 1','pagamento','prioridade'].forEach((h,i)=>{ g += T(CX[i],56,h,1,{c:'tmb'}); });
    g += rc(354,64,580,24,1,HUE[1],.14,[1]);
    g += D.txt(362,80,'Term loan sênior (Banco)',{c:'t1',a:'start',s:1,n:1,hot:[1],size:11});
    [nf(BASE.S0),'3,5×','14,0%',nf(R[1].iS),'caixa + sweep','1º a receber'].forEach((v,i)=>{ g += T(CX[i],80,v,1,{c:'t1'}); });
    g += D.txt(362,106,'Notes subordinadas',{c:'t1',a:'start',s:1,n:1,hot:[1],size:11});
    [nf(BASE.B0),'1,5×','17,0%',nf(R[1].iB)+' (PIK)','capitaliza','2º'].forEach((v,i)=>{ g += T(CX[i],106,v,1); });
    g += `<line x1="354" y1="114" x2="934" y2="114" stroke="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>`;
    g += D.txt(362,130,'Dívida total',{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11});
    [nf(BASE.S0+BASE.B0),'5,0×','média '+nf(wtd)+'%',nf(R[1].iS+R[1].iB),'',''].forEach((v,i)=>{ if (v) g += T(CX[i],130,v,1,{c:'tmb'}); });
    g += B(346,18,1);
    /* ---------- 3. cronograma de dívida ---------- */
    g += D.plate({x:346,y:150,w:596,h:232,label:'CRONOGRAMA DA DÍVIDA · 5 ANOS · CASH SWEEP',tw:336,s:2,n:2,hot:[2]});
    const YX = [518,590,662,734,806,878], RY = [206,228,250,272,294,316,338,360];
    YX.forEach((x,i)=>{ g += T(x,184,'ano '+i,2,{c:'tmb'}); });
    const lab = [['EBITDA',2],['Juros caixa (sênior)',2],['FCF pré-sweep',2],['Amortização (sweep)',2],['Sênior (Banco)',2],['Sub (PIK, capitaliza)',2],['Dív. líquida / EBITDA',3],['ICR = EBITDA / juros',3]];
    lab.forEach(([t,n],i)=>{ g += D.txt(358,RY[i]+4,t,{c:i==4?'t1':'t2',a:'start',s:n,n,hot:[n],size:10.5}); });
    g += rc(354,RY[6]-13,580,46,3,HUE[3],.10,[3]);
    YX.forEach((x,i)=>{ const r = R[i];
      g += T(x,RY[0]+4,nf(r.e),2);
      if (i){ g += T(x,RY[1]+4,nf(r.iS),2) + T(x,RY[2]+4,nf(r.fcf),2) + T(x,RY[3]+4,nf(r.rep),2,{c:'tmb'});
        g += D.edge([[x-30,RY[2]+8],[x-30,RY[3]-6]],{s:2,n:2,flow:false}); }
      else g += T(x,RY[1]+4,'—',2) + T(x,RY[2]+4,'—',2) + T(x,RY[3]+4,'—',2);
      g += rc(x-34,RY[4]-5,Math.max(2,r.s/BASE.S0*34),10,2,HUE[1],.85) + D.txt(x+4,RY[4]+4,nf(r.s),{c:'tm',a:'start',s:2,n:2,hot:[2],size:10.5});
      g += T(x,RY[5]+4,nf(r.b),2);
      g += T(x,RY[6]+4,nf(r.lev,2)+'×',3,{c:'tmb'}) + T(x,RY[7]+4,i?nf(r.icr,2)+'×':'—',3);
    });
    g += B(346,150,2);
    /* ---------- 4. FCF do ano 1 (cascata) ---------- */
    g += D.plate({x:18,y:330,w:312,h:252,label:'FCF DO ANO 1 · CASCATA',tw:176,s:2,n:2,hot:[2]});
    g += T(174,372,'ano 1 · R$ mi · 100% do FCF amortiza o sênior',2,{size:10});
    const w1 = R[1], base = 538, sc = 1.2;
    const wf = [['EBITDA',0,w1.e,1],['Capex',w1.e-w1.capex,w1.e,0],['Imposto',w1.e-w1.capex-w1.tax,w1.e-w1.capex,0],['Juros',w1.e-w1.capex-w1.tax-w1.iS,w1.e-w1.capex-w1.tax,0],['ΔNWC',w1.fcf,w1.fcf+w1.dnwc,0],['FCF',0,w1.fcf,1]];
    wf.forEach(([nm,lo,hi,tot],i)=>{ const cx = 54+i*50, top = base-hi*sc, h = (hi-lo)*sc;
      g += rc(cx-15,top,30,Math.max(h,2),2,HUE[2],tot?.9:.5);
      g += T(cx,top-5,(tot?'':'−')+nf(tot?hi-lo:hi-lo),2,{size:10});
      g += T(cx,base+15,nm,2,{c:'t2',size:10});
      if (i<5) g += `<line x1="${cx+15}" y1="${base-(i==0||tot?hi:lo)*sc}" x2="${cx+35}" y2="${base-(i==0||tot?hi:lo)*sc}" stroke="#9aa7b5" stroke-dasharray="2 2" ${D.dat({s:2,n:2,hot:[]})}/>`; });
    g += `<line x1="34" y1="${base}" x2="316" y2="${base}" stroke="#9aa7b5" ${D.dat({s:2,n:2,hot:[]})}/>`;
    g += T(174,base+32,'FCF = EBITDA − capex − imposto − juros − ΔNWC',2,{size:10,c:'t2'});
    g += B(18,330,2);
    /* ---------- 5. covenants ---------- */
    g += D.plate({x:346,y:396,w:332,h:186,label:'COVENANTS · BASE × ESTRESSE',tw:216,s:5,n:5,hot:[5]});
    const px = t=>384+t*50, py = v=>520-(v-3)*21;
    [3,4,5,6].forEach(v=>{ g += `<line x1="${px(0)}" y1="${py(v)}" x2="${px(5)}" y2="${py(v)}" stroke="#d9e0e7" ${D.dat({s:5,n:5,hot:[]})}/>` + D.txt(px(0)-6,py(v)+3.5,nf(v,0)+'×',{c:'t2',a:'end',s:5,n:5,size:10}); });
    [0,1,2,3,4,5].forEach(t=>{ g += D.txt(px(t),py(3)+14,String(t),{c:'t2',s:5,n:5,size:10}); });
    const pl = (rows,f)=>'M'+rows.map((r,i)=>`${px(i)} ${py(f(r,i)).toFixed(1)}`).join(' L');
    g += D.curve(pl(R,r=>r.lev),{s:5,n:5,hot:[5],col:DL.SER[0],w:2.2});
    g += D.curve(pl(Q,r=>r.lev),{s:5,n:5,hot:[5],col:DL.SER[1],w:2.2});
    g += D.curve(pl(LIM.map((v,i)=>({v})),r=>r.v),{s:5,n:5,hot:[5],col:'#6f7f90',c:'dash',w:1.6});
    g += `<circle cx="${px(breach.t)}" cy="${py(breach.lev).toFixed(1)}" r="5" fill="${HUE[4]}" stroke="#fff" stroke-width="1.5" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += D.txt(px(breach.t)+9,py(breach.lev)-5,'ruptura',{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10});
    g += D.txt(px(5)+2,py(LIM[5])-6,'teto',{c:'t2',a:'end',s:5,n:5,size:10});
    g += D.txt(358,550,'teto 5,50× → 4,00× em degraus · ICR ≥ 2,0×',{c:'tm',a:'start',s:5,n:5,hot:[5],size:10});
    g += D.txt(358,562,`base: folga mínima ${nf(minHead.head*100)}% (ano ${minHead.t})`,{c:'tm',a:'start',s:5,n:5,hot:[5],size:10});
    g += D.txt(358,574,`estresse: ano ${breach.t}, ${nf(breach.lev,2)}× > ${nf(LIM[breach.t],2)}×, ICR ${nf(breach.icr,2)}×`,{c:'tm',a:'start',s:5,n:5,hot:[5],size:10});
    g += B(346,396,5);
    g += D.edge([[620,382],[620,396]],{s:5,n:5});
    /* ---------- 6. retorno do sponsor ---------- */
    g += D.plate({x:694,y:396,w:248,h:112,label:'RETORNO DO SPONSOR · ANO 5',tw:216,s:4,n:4,hot:[4]});
    g += D.txt(706,432,`EV saída: 8,0× × ${nf(R[5].e)} = ${nf(BASE.EV5)}`,{c:'tm',a:'start',s:4,n:4,hot:[4],size:10});
    g += D.txt(706,447,`− sênior ${nf(R[5].s)} − sub ${nf(R[5].b)}`,{c:'tm',a:'start',s:4,n:4,hot:[4],size:10});
    g += D.txt(706,462,`= equity ${nf(BASE.EQ5)} (aporte ${nf(BASE.EQ)})`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10});
    g += D.box({x:706,y:470,w:108,h:30,t:nf(BASE.moic,2)+'×',sub:'MOIC',s:4,n:4,badge:false,fs:13,fs2:10});
    g += D.box({x:824,y:470,w:106,h:30,t:nf(BASE.irr*100)+'%',sub:'TIR a.a.',s:4,n:4,badge:false,fs:13,fs2:10});
    g += B(694,396,4);
    g += D.edge([[930,382],[930,396]],{s:4,n:4});
    /* ---------- legenda ---------- */
    g += D.plate({x:694,y:516,w:248,h:66,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<line x1="706" y1="545" x2="728" y2="545" stroke="${DL.SER[0]}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(734,548,'base',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<line x1="778" y1="545" x2="800" y2="545" stroke="${DL.SER[1]}" stroke-width="2.2" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(806,548,'estresse −25%',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<line x1="706" y1="562" x2="728" y2="562" stroke="#6f7f90" stroke-width="1.6" stroke-dasharray="4 3" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(734,565,'teto do covenant',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<circle cx="846" cy="562" r="4.5" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(855,565,'ruptura',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Fontes e usos', d:'$S+B+E=EV$', cap:`O <b>leveraged buyout</b> (LBO) compra a Alvo S.A. por 8,0× o EBITDA de R$ 100 mi: <b>EV de R$ 800 mi</b>. Os <b>usos</b> são o EV; as <b>fontes</b> são o term loan sênior do Banco (3,5× = 350), notes subordinadas (1,5× = 150) e o equity do patrocinador (300, 37,5%). A dívida soma 5,0× o EBITDA. O Banco é o credor sênior: financia 43,8% do preço e é o primeiro a receber.`,
      sym:[['EV','valor da empresa (enterprise value)'],['S,\\;B','dívida sênior e subordinada'],['E','equity do sponsor']], ex:`350+150+300=800=8{,}0\\times100`},
    {t:'Estrutura da dívida', d:'$J_S=r_S\\,S_{t-1}$', cap:`Duas tranches com preços e prioridades diferentes. O <b>sênior</b> paga 14% a.a. em caixa (R$ ${nf(R[1].iS)} no ano 1) e recebe o <b>cash sweep</b>. A <b>subordinada</b> paga 17% a.a. em PIK (payment-in-kind): os juros capitalizam em vez de sair do caixa (R$ ${nf(R[1].iB)} no ano 1). Custo médio ponderado: ${nf(wtd)}% a.a. Jensen (1986) vê na dívida um disciplinador do fluxo de caixa livre: o serviço da dívida tira dinheiro das mãos dos gestores.`,
      sym:[['r_S,\\;r_B','taxas do sênior e da sub'],['J_S','juros em caixa do sênior'],['B_t','sub com PIK: capitaliza']], ex:`J_S=0{,}14\\times350=${tx(R[1].iS)};\\;B_1=150\\times1{,}17=${tx(R[1].b)}`},
    {t:'FCF e cash sweep', d:'$S_t=S_{t-1}-\\min(FCF,\\,S_{t-1})$', cap:`No ano 1: EBITDA ${nf(R[1].e)} − capex ${nf(R[1].capex)} − imposto ${nf(R[1].tax)} − juros do sênior ${nf(R[1].iS)} − ΔNWC ${nf(R[1].dnwc)} = <b>FCF de R$ ${nf(R[1].fcf)} mi</b>. O <b>cash sweep</b> destina 100% do FCF à amortização do sênior, que cai de 350,0 para ${nf(R[1].s)}. Como o juro cai com o saldo, o FCF cresce: ${nf(R[1].fcf)} no ano 1 e ${nf(R[5].fcf)} no ano 5.`,
      sym:[['FCF','fluxo de caixa livre antes da amortização'],['\\tau','alíquota de imposto (34%)'],['\\Delta NWC','variação do capital de giro (50% de ΔEBITDA)']], ex:`FCF_1=${tx(R[1].e)}-${tx(R[1].capex)}-${tx(R[1].tax)}-${tx(R[1].iS)}-${tx(R[1].dnwc)}=${tx(R[1].fcf)}`, ms:5200},
    {t:'Desalavancagem', d:'$\\text{Dív. líq.}_t/EBITDA_t$', cap:`Duas forças puxam a alavancagem para baixo: o EBITDA cresce 6% a.a. e o sênior é amortizado, de 5,00× para <b>${nf(R[5].lev,2)}×</b> no ano 5. A subordinada trabalha ao contrário (PIK: ${nf(BASE.B0)} → ${nf(R[5].b)}), por isso só o sênior cai de verdade, de 3,50× para ${nf(R[5].s/R[5].e,2)}×. O <b>ICR</b> (EBITDA / juros em caixa) sobe de ${nf(R[1].icr,2)}× para ${nf(R[5].icr,2)}×. Sem caixa acumulado, dívida líquida = dívida bruta.`,
      sym:[['\\text{DL}_t','dívida líquida = S_t + B_t − caixa (caixa = 0)'],['ICR','cobertura de juros em caixa']], ex:`\\dfrac{${tx(R[5].s)}+${tx(R[5].b)}}{${tx(R[5].e)}}=${tx(R[5].lev,2)}\\times`},
    {t:'Saída: TIR e MOIC', d:'$MOIC=E_5/E_0$', cap:`No ano 5 a empresa é vendida a 8,0× o EBITDA de ${nf(R[5].e)}: EV de saída R$ ${nf(BASE.EV5)} mi. Pagas as dívidas (sênior ${nf(R[5].s)} e sub ${nf(R[5].b)}), sobra <b>equity de R$ ${nf(BASE.EQ5)} mi</b> para os 300 aportados: <b>MOIC ${nf(BASE.moic,2)}×</b> e <b>TIR ${nf(BASE.irr*100)}% a.a.</b> O retorno vem do crescimento do EBITDA e da amortização da dívida; a múltipla de saída é igual à de entrada. Para o banco, a TIR do sponsor mostra se o patrocinador tem incentivo para manter o equity.`,
      sym:[['E_5','equity na saída'],['m_s','múltipla de saída (8,0×)'],['MOIC','múltiplo do capital investido'],['TIR','taxa interna de retorno (um fluxo de entrada e um de saída)']], ex:`MOIC=\\dfrac{${tx(BASE.EQ5)}}{300}=${tx(BASE.moic,2)};\\;TIR=${tx(BASE.moic,2)}^{1/5}-1=${tx(BASE.irr*100)}\\%`, ms:5000},
    {t:'Covenants e estresse', d:'$\\text{Alav.}_t\\le L_t,\\;ICR_t\\ge2{,}0$', cap:`O contrato fixa um teto de alavancagem em degraus (5,50× → 4,00×) e um ICR mínimo de 2,0×. Na <b>base</b> todos os testes passam, com folga mínima de ${nf(minHead.head*100)}% do EBITDA no ano ${minHead.t}. Num <b>estresse</b> de −25% no EBITDA a partir do ano 2, a alavancagem vai a ${nf(breach.lev,2)}× contra o teto de ${nf(LIM[breach.t],2)}× e o ICR a ${nf(breach.icr,2)}×: <b>os dois covenants rompem no ano ${breach.t}</b>, quando o Banco ainda tem ${nf(Q[breach.t].s)} de saldo sênior e pode renegociar. Contexto: alavancagem acima de 6× é tratada como elevada por supervisores (Interagency Guidance on Leveraged Lending, EUA, 2013; Guidance on Leveraged Transactions, BCE, 2017); a estrutura de entrada, com 5,0×, fica abaixo.`,
      sym:[['L_t','teto do covenant no ano t'],['\\text{Folga}_t','1 − alavancagem / teto, em % do EBITDA'],['ICR_{min}','2,0×']], ex:`\\text{ano }${breach.t}:\\;\\dfrac{${tx(Q[breach.t].s)}+${tx(Q[breach.t].b)}}{${tx(Q[breach.t].e)}}=${tx(breach.lev,2)}\\times>${tx(LIM[breach.t],2)}\\times`, ms:5600}
  ],
  fm:[
    {n:0, tex:'EV=m_e\\cdot EBITDA_0,\\qquad S_0+B_0+E_0=EV', lbl:'fontes = usos; múltipla de entrada m_e = 8,0×', hot:[0]},
    {n:1, tex:'J^{S}_t=r_S\\,S_{t-1},\\qquad B_t=B_{t-1}\\,(1+r_B)', lbl:'juros do sênior em caixa; sub com PIK'},
    {n:2, tex:'FCF_t=EBITDA_t-Capex_t-Imp_t-J^{S}_t-\\Delta NWC_t', lbl:'fluxo de caixa livre depois do serviço do sênior'},
    {n:2, tex:'Imp_t=\\tau\\max\\!\\big(0,\\,EBITDA_t-D\\&A-J^{S}_t-J^{B}_t\\big)', lbl:'imposto sobre o lucro tributável (PIK dedutível)'},
    {n:2, tex:'S_t=S_{t-1}-\\min\\!\\big(FCF_t,\\,S_{t-1}\\big)', lbl:'cash sweep: 100% do FCF amortiza o sênior'},
    {n:3, tex:'\\text{Alav.}_t=\\dfrac{S_t+B_t-\\text{Caixa}_t}{EBITDA_t},\\qquad ICR_t=\\dfrac{EBITDA_t}{J^{S}_t}', lbl:'desalavancagem e cobertura', hot:[3,5]},
    {n:4, tex:'E_5=m_s\\cdot EBITDA_5-(S_5+B_5)', lbl:'equity na saída: EV menos a dívida remanescente'},
    {n:4, tex:'MOIC=\\dfrac{E_5}{E_0},\\qquad TIR=MOIC^{1/5}-1', lbl:'retorno do sponsor com um único fluxo de saída'},
    {n:5, tex:'\\text{Alav.}_t\\le L_t,\\quad ICR_t\\ge 2{,}0,\\quad \\text{Folga}_t=1-\\dfrac{\\text{Alav.}_t}{L_t}', lbl:'covenants de manutenção e folga'}
  ],
  charts:[
    {name:'Alavancagem × covenant', prov:'calc', note:`<b>Cálculo exato</b> sobre o exemplo da Alvo S.A. (dívida líquida / EBITDA, sênior + sub com PIK, caixa zero). Base: EBITDA +6% a.a.; estresse: EBITDA −25% sobre a base a partir do ano 2, com o resto das premissas iguais. A linha tracejada é o teto do covenant (5,50× → 4,00×). O estresse rompe no ano ${breach.t} (${nf(breach.lev,2)}× contra ${nf(LIM[breach.t],2)}×) e nunca volta ao teto; a base fica abaixo dele nos cinco anos. Passe o mouse para ver os valores.`,
      fn: api => {
        const f2 = v=>nf(v,2)+'×', pts = rows=>rows.map((r,i)=>[i,r.lev]);
        return DL.C.lines({series:[{name:'base', pts:pts(R), col:DL.SER[0]},{name:'estresse −25% EBITDA', pts:pts(Q), col:DL.SER[1]},{name:'teto do covenant', pts:LIM.map((v,i)=>[i,v]), col:'#8a96a3', dash:[5,4]}],
          xmin:0, xmax:5, ymin:3, ymax:6.5, xt:[0,1,2,3,4,5], yt:[3,4,5,6], xf:v=>String(v), yf:v=>nf(v,0)+'×', tf:f2, xl:'ano', yl:'dívida líquida / EBITDA',
          marks:[{x:breach.t, label:'ruptura no ano '+breach.t}], points:[{x:breach.t, y:breach.lev, col:DL.SER[1], label:f2(breach.lev)+' > '+f2(LIM[breach.t]), dx:8, dy:-8}]})(api);
      }},
    {name:'TIR × múltipla × alavancagem', prov:'calc', note:`<b>Cálculo exato</b>: TIR do sponsor (%) para a múltipla de saída (colunas) e a alavancagem na entrada (linhas: sênior de 2,5× a 4,5× mais 1,5× de sub). O EV de entrada é sempre 800; mais dívida significa menos equity. A célula da estrutura do exemplo (5,0× e saída a 8,0×) é ${nf(BASE.irr*100)}%. Mais alavancagem eleva a TIR quando a saída é boa e a derruba quando é ruim (6,0× de saída): o ganho do patrocinador vem do risco que o credor assume. A linha de 6,0× está no limite que supervisores tratam como elevado; os covenants não estão modelados aqui, só o retorno.`,
      fn: api => {
        const lv = [2.5,3,3.5,4,4.5], ms = [6,7,8,9,10];
        const vals = lv.map(l=>ms.map(m=>run({lvS:l, mOut:m}).irr*100));
        return DL.C.heat({rows:lv.map(l=>'dívida '+nf(l+P.lvB,1)+'×'), cols:ms.map(m=>nf(m,1)+'×'), vals, fmt:v=>nf(v,1)+'%', nums:true, vl:'TIR do sponsor', col:DL.SER[0]})(api);
      }}
  ],
  cards:{
    oque:'Compra alavancada em que o <b>sponsor</b> financia a maior parte do preço com dívida (aqui 5,0× o EBITDA) e usa o <b>fluxo de caixa livre</b> da própria alvo para amortizá-la. Para o banco, é o financiamento sênior de uma estrutura desenhada para rodar com pouca folga.',
    intuicao:'Como uma casa comprada com hipoteca alta e paga com o aluguel. Se o aluguel cai 25%, a prestação pesa e o credor confere os <b>covenants</b> antes que o buraco alcance o principal.',
    quando:'Crédito a aquisições, financiamento estruturado e análise de risco de tomadores com alavancagem alta: dimensionar o sênior, testar o cronograma de amortização, desenhar covenants e medir a folga contra um choque de EBITDA.',
    limite:'Projeção de cinco anos com premissas únicas (crescimento, margem, taxas, múltipla de saída). Não modela refinanciamento, revolver, caixa mínimo, covenants de incurrence nem a negociação após a ruptura. O estresse é um único choque de −25%, sem trajetória macro. A TIR e o MOIC usam um aporte e uma saída, sem dividendos intermediários. Alavancagem acima de 6× é vista como alta pela supervisão.',
    custo:'Esforço baixo para o modelo (uma planilha de seis linhas por ano) e alto para os dados: demonstrações auditadas, plano do sponsor, cláusulas do contrato e múltiplas de transações comparáveis. O cálculo roda em milissegundos; o trabalho está em validar o plano e acompanhar os covenants a cada trimestre.'
  },
  refs:[
    {k:'paper', t:'Jensen, M. C. (1986). Agency Costs of Free Cash Flow, Corporate Finance, and Takeovers. American Economic Review, 76(2), 323–329.'},
    {k:'paper', t:'Kaplan, S. N. (1989). The Effects of Management Buyouts on Operating Performance and Value. Journal of Financial Economics, 24(2), 217–254.', u:'https://doi.org/10.1016/0304-405X(89)90047-0'},
    {k:'paper', t:'Kaplan, S. N.; Strömberg, P. (2009). Leveraged Buyouts and Private Equity. Journal of Economic Perspectives, 23(1), 121–146.', u:'https://doi.org/10.1257/jep.23.1.121'},
    {k:'paper', t:'Axelson, U.; Jenkinson, T.; Strömberg, P.; Weisbach, M. S. (2013). Borrow Cheap, Buy High? The Determinants of Leverage and Pricing in Buyouts. Journal of Finance, 68(6), 2223–2267.', u:'https://doi.org/10.1111/jofi.12082'},
    {k:'read', t:'Rosenbaum, J.; Pearl, J. (2020). Investment Banking: Valuation, LBOs, M&A, and IPOs (3rd ed.). Wiley.'}
  ],
  books:[['rosenbaum','Modelagem de LBO: fontes e usos, cronograma de dívida, cash sweep e retornos do sponsor'],['koller','Valuation e estrutura de capital: dívida, custo de capital e fluxo de caixa livre'],['damodaran','Valuation de empresas alavancadas e o efeito da dívida sobre o valor do equity']]
});
})();
