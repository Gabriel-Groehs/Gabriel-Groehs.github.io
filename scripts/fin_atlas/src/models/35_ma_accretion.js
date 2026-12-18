/* Accretion/dilution do LPA e impacto no CET1 — Rosenbaum & Pearl (2020).
   Exemplo: Banco Comprador (lucro 1.000, 500 mi de ações a 24,00, CET1 2.100 / RWA 14.000 = 15,0%) compra o Banco Alvo
   (lucro 120, valor de mercado 1.100, PL 800, RWA 4.000) com prêmio de 20% → preço 1.320, goodwill 520.
   Mix: 40% caixa (rende 5%), 30% dívida (9%), 30% ações. IR 34%. Mínimo regulatório com buffers: 10,0% de CET1.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões; ações em milhões) ---------- */
const P = {niB:1000, shB:500, px:24, cet1:2100, rwaB:14000, niT:120, mcapT:1100, plT:800, rwaT:4000, prem:.20, mix:[.4,.3,.3], kc:.05, kd:.09, tax:.34, req:.10};
function run(x){
  const o = Object.assign({}, P, x||{}), [wc,wd,ws] = o.mix;
  const price = o.mcapT*(1+o.prem), gw = price-o.plT, cash = wc*price, debt = wd*price, stock = ws*price;
  const newSh = stock/o.px, costC = cash*o.kc*(1-o.tax), costD = debt*o.kd*(1-o.tax), fin = costC+costD;
  const ni = o.niB+o.niT-fin, sh = o.shB+newSh, eps0 = o.niB/o.shB, eps = ni/sh, acc = eps/eps0-1;
  const cet = o.cet1+stock-gw, rwa = o.rwaB+o.rwaT, ratio = cet/rwa;
  return {o, price, gw, cash, debt, stock, newSh, costC, costD, fin, ni, sh, eps0, eps, acc, cet, rwa, ratio, ratio0:o.cet1/o.rwaB,
          pe:price/o.niT, ey:o.niT/price, kcA:o.kc*(1-o.tax), kdA:o.kd*(1-o.tax), keA:o.niB/(o.shB*o.px), slack:cet-o.req*rwa};
}
const B = run(), A = B.o;
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','§').replace(/\./g,'\\,').replace('§','{,}').replace('−','-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = (v,d=1)=>nf(v*100,d)+'%';
const SC = {stock:run({mix:[0,0,1]}), cash:run({mix:[1,0,0]}), debt:run({mix:[0,1,0]}), half:run({mix:[.5,0,.5]})};
const prems = []; for (let p=0;p<=50;p+=5) prems.push(p);
const be = mix => { let lo = 0, hi = 2; for (let i=0;i<60;i++){ const m = (lo+hi)/2; (run({mix, prem:m}).acc>0?lo=m:hi=m); } return lo; };   /* prêmio de equilíbrio */
const BE = {stock:be([0,0,1]), mix:be(A.mix), cash:be([1,0,0])};

DL.model({
  id:'accretion', name:'Accretion', full:'Accretion/dilution do LPA na compra de um banco menor e o impacto no CET1 do comprador', year:2020,
  authors:'Rosenbaum & Pearl', venue:'Investment Banking: Valuation, LBOs, M&A, and IPOs',
  fam:'ma', tipo:'val', apps:['banco','transacao'],
  summary:`O Banco Comprador paga ${nf(B.price,0)} por um alvo de lucro 120: o LPA sobe ${pc(B.acc)} com o mix 40/30/30, mas o goodwill de ${nf(B.gw,0)} é deduzido do capital e o CET1 cai de ${pc(B.ratio0)} para ${pc(B.ratio,2)}.`,
  diaTitle:'Compra de banco · preço, fontes, LPA pro forma, regra, goodwill e CET1',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. preço ---------- */
    g += D.plate({x:18,y:18,w:300,h:252,label:'O NEGÓCIO · PREÇO E GOODWILL',tw:236,s:0,n:0,hot:[0]});
    ['','Comprador','Alvo'].forEach((h,i)=>{ if (h) g += T([0,160,262][i],50,h,0,{c:'tmb'}); });
    [['Lucro líquido',nf(A.niB,0),nf(A.niT,0)],['Valor de mercado',nf(A.shB*A.px,0),nf(A.mcapT,0)],['PL contábil','—',nf(A.plT,0)],['RWA',nf(A.rwaB,0),nf(A.rwaT,0)],['CET1 (% RWA)',`${nf(A.cet1,0)} (${pc(B.ratio0)})`,'—']].forEach((r,i)=>{ const y = 70+i*18;
      g += L(30,y,r[0],0,{c:'t1',size:10.5}) + T(160,y,r[1],0) + T(262,y,r[2],0); });
    g += ln(30,150,306,150,0);
    g += L(30,168,`${nf(A.mcapT,0)} × (1 + ${nf(A.prem*100,0)}% de prêmio)`,0);
    g += D.box({x:30,y:178,w:128,h:42,t:'Preço '+nf(B.price,0),sub:`P/L pago ${nf(B.pe,1)}× · P/VP ${nf(B.price/A.plT,2)}×`,s:0,n:0,c:'dark',badge:false,fs:15,fs2:9.5});
    g += D.op({x:172,y:199,r:10,t:'−',s:0,n:0,fs:14});
    g += D.box({x:188,y:178,w:118,h:42,t:'Goodwill '+nf(B.gw,0),sub:`${nf(B.price,0)} − PL ${nf(A.plT,0)}`,s:0,n:0,c:'gold',badge:false,fs:13.5,fs2:9.5});
    g += T(168,242,'goodwill = preço − valor justo do PL (sem PPA)',0,{c:'t2',size:10}) + T(168,258,'o ágio é pago ao alvo e vira dedução de capital',0,{c:'t2',size:10});
    g += Bd(18,18,0);
    g += D.edge([[318,150],[330,150]],{s:1,n:1});
    /* ---------- 2. fontes e custo ---------- */
    g += D.plate({x:330,y:18,w:300,h:252,label:'FONTES · CUSTO APÓS IR',tw:176,s:1,n:1,hot:[1]});
    const wb = 276; let bx = 342;
    [['caixa',B.cash,HUE[1]],['dívida',B.debt,HUE[0]],['ações',B.stock,HUE[3]]].forEach(([t,v,c])=>{ const w = v/B.price*wb; g += rc(bx,44,w-2,22,1,c,.85); g += T(bx+w/2-1,59,nf(v/B.price*100,0)+'%',1,{c:'t1',size:10.5}); bx += w; });
    ['fonte','R$ mi','custo a.t.'].forEach((h,i)=>{ g += T([372,468,562][i],90,h,1,{c:'tmb'}); });
    [['Caixa (rende 5,0%)',B.cash,B.kcA,HUE[1]],['Dívida (9,0%)',B.debt,B.kdA,HUE[0]],['Ações (1 ÷ P/L 12×)',B.stock,B.keA,HUE[3]]].forEach(([t,v,c,col],i)=>{ const y = 112+i*22;
      g += `<circle cx="346" cy="${y-3}" r="4" fill="${col}" ${D.dat({s:1,n:1,hot:[1]})}/>` + L(354,y,t.replace(/ \(.*/,''),1,{c:'t1'}) + T(468,y,nf(v),1) + T(562,y,pc(c,2),2,{c:'tmb'}); });
    g += L(342,172,'custo a.t. = taxa × (1 − 34%); ações: rendimento do lucro',2,{c:'t2',size:9.5});
    g += D.plate({x:342,y:194,w:276,h:68,label:'AÇÕES NOVAS',tw:100,dash:true,s:1,n:1,hot:[1]});
    g += L(354,224,`${nf(B.stock)} ÷ R$ ${nf(A.px,2)} = ${nf(B.newSh)} mi de ações`,1,{c:'t1'});
    g += L(354,240,`+${nf(B.newSh/A.shB*100)}% sobre ${nf(A.shB,0)} mi · só ações diluem`,1,{c:'t2',size:10});
    g += L(354,254,'caixa e dívida custam juros',1,{c:'t2',size:10});
    g += Bd(330,18,1);
    g += D.edge([[630,150],[642,150]],{s:3,n:3});
    /* ---------- 3. LPA pro forma ---------- */
    g += D.plate({x:642,y:18,w:300,h:252,label:'LPA PRO FORMA',tw:112,s:3,n:3,hot:[3]});
    [['Lucro do comprador',nf(A.niB),'t1'],['+ lucro do alvo',nf(A.niT),'t1'],[`− custo a.t. (caixa ${nf(B.costC)} · dívida ${nf(B.costD)})`,'−'+nf(B.fin),'t1'],['= lucro pro forma',nf(B.ni),'tmb']].forEach(([t,v,c],i)=>{ const y = 54+i*19;
      g += L(654,y,t,3,{c,size:10}) + T(928,y,v,3,{c:i===3?'tmb':'tm',a:'end'}); });
    g += ln(654,126,930,126,3);
    g += L(654,142,`÷ ações: ${nf(A.shB,0)} + ${nf(B.newSh)} = ${nf(B.sh)} mi`,3);
    const eb = 232, ec = v=>(v-1.6)*70;
    g += rc(664,eb-ec(B.eps0),80,ec(B.eps0),3,'#6f7f90',.85) + T(704,eb-ec(B.eps0)-5,nf(B.eps0,2),3,{c:'tmb'}) + T(704,eb+14,'LPA antes',3,{c:'t2',size:10});
    g += rc(764,eb-ec(B.eps),80,ec(B.eps),3,HUE[3],.9) + T(804,eb-ec(B.eps)-5,nf(B.eps,3),3,{c:'tmb'}) + T(804,eb+14,'pro forma',3,{c:'t2',size:10});
    g += D.box({x:864,y:182,w:66,h:48,t:'+'+nf(B.acc*100)+'%',sub:'accretion',s:3,n:3,c:'gold',badge:false,fs:15,fs2:10});
    g += ln(660,eb,846,eb,3);
    g += T(790,262,'eixo cortado em 1,60',3,{c:'t2',size:10});
    g += Bd(642,18,3);
    /* ---------- 4. accretion × prêmio ---------- */
    g += D.plate({x:18,y:282,w:470,h:300,label:'ACCRETION DO LPA × PRÊMIO PAGO',tw:262,s:6,n:6,hot:[6]});
    const px = p=>62+p*8, py = v=>540-(v+4)*15;
    [-4,0,4,8].forEach(v=>{ g += ln(px(0),py(v),px(50),py(v),6,v===0?null:null,v===0?'#6f7f90':'#d9e0e7') + D.txt(px(0)-6,py(v)+3.5,(v>0?'+':'')+nf(v,0)+'%',{c:'t2',a:'end',s:6,n:6,size:10}); });
    [0,10,20,30,40,50].forEach(p=>{ g += D.txt(px(p),556,p+'%',{c:'t2',s:6,n:6,size:10}); });
    const cv = (mix,col,w)=>D.curve('M'+prems.map(p=>`${px(p)} ${py(run({mix,prem:p/100}).acc*100).toFixed(1)}`).join(' L'),{s:6,n:6,hot:[6],col,w:w||2});
    g += cv([0,0,1],DL.SER[0]) + cv([1,0,0],DL.SER[1]) + cv(A.mix,DL.SER[2],2.8);
    g += ln(px(20),py(10),px(20),py(-4),6,'3 3','#8a96a3') + D.txt(px(20)+4,py(10)+6,'prêmio 20%',{c:'t2',a:'start',s:6,n:6,size:10});
    g += `<circle cx="${px(20)}" cy="${py(B.acc*100).toFixed(1)}" r="5.5" fill="${HUE[4]}" stroke="#fff" stroke-width="1.5" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    g += D.txt(px(21),py(6.0),`mix 40/30/30: +${nf(B.acc*100)}%`,{c:'tmb',a:'start',s:6,n:6,size:10.5});
    g += D.txt(px(50)-2,py(run({mix:[1,0,0],prem:.5}).acc*100)-7,'só caixa',{c:'t2',a:'end',s:6,n:6,size:10});
    g += D.txt(px(50)-2,py(run({mix:[0,0,1],prem:.5}).acc*100)+13,'só ações',{c:'t2',a:'end',s:6,n:6,size:10});
    g += D.txt(px(BE.stock*100)+6,py(0)-8,`só ações dilui acima de ${nf(BE.stock*100,0)}%`,{c:'tmb',a:'start',s:6,n:6,hot:[6],size:10});
    g += D.txt(30,574,'dilui quando o rendimento do preço pago cai abaixo do custo da fonte',{c:'tm',a:'start',s:6,n:6,size:10});
    g += Bd(18,282,6);
    /* ---------- 5. CET1 ---------- */
    g += D.plate({x:500,y:282,w:442,h:196,label:'CET1 · GOODWILL SAI DO CAPITAL',tw:236,s:5,n:5,hot:[5]});
    const base = 436, b0 = 1500, sc = .11, wy = v=>base-(v-b0)*sc;
    const wf = [['CET1 antes',0,A.cet1,'#6f7f90'],['+ ações',A.cet1,A.cet1+B.stock,HUE[3]],['− goodwill',A.cet1+B.stock-B.gw,A.cet1+B.stock,HUE[4]],['CET1 pro forma',0,B.cet,HUE[5]]];
    wf.forEach(([nm,lo,hi,c],i)=>{ const cx = 548+i*62, top = wy(hi), bot = wy(Math.max(lo,b0));
      g += rc(cx-22,top,44,Math.max(bot-top,2),5,c,.88) + T(cx,top-5,(i===1?'+':(i===2?'−':''))+nf(hi-lo,0),5,{size:10.5,c:'tmb'}) + T(cx,base+14,nm,5,{c:'t2',size:9.5}); });
    g += ln(520,base,792,base,5);
    g += T(656,base+28,'eixo cortado em 1.500',5,{c:'t2',size:10});
    g += L(806,310,`RWA ${nf(B.rwa,0)}`,5);
    g += D.box({x:806,y:320,w:124,h:44,t:pc(B.ratio,2),sub:`${nf(B.cet,0)} ÷ ${nf(B.rwa,0)}`,s:5,n:5,c:'dark',badge:false,fs:17,fs2:10});
    g += L(806,384,`era ${pc(B.ratio0)} (−${nf((B.ratio0-B.ratio)*100,1)} p.p.)`,5,{size:10});
    g += L(806,400,`mín. ${pc(A.req)}: folga ${nf(B.slack,0)}`,5,{size:10,c:'tmb'});
    g += L(806,416,`só ações: ${pc(SC.stock.ratio)}`,5,{size:10,c:'t2'}) + L(806,430,`só caixa: ${pc(SC.cash.ratio,2)} < ${pc(A.req,0)}`,5,{size:10,c:'tmb'});
    g += Bd(500,282,5);
    /* ---------- 6. regra do LPA ---------- */
    g += D.plate({x:500,y:488,w:264,h:94,label:'REGRA DO LPA',tw:110,s:4,n:4,hot:[4]});
    g += L(512,512,`rendimento do preço: ${nf(A.niT,0)} ÷ ${nf(B.price,0)} = ${pc(B.ey,2)}`,4,{c:'tmb',size:10});
    g += L(512,529,`custos a.t.: ações ${pc(B.keA,2)} · dívida ${pc(B.kdA,2)}`,4,{size:10});
    g += L(512,545,`· caixa ${pc(B.kcA,2)}`,4,{size:10});
    g += L(512,563,`${pc(B.ey,2)} > cada custo → accretive`,4,{c:'tmb',size:10});
    g += Bd(500,488,4);
    /* ---------- legenda ---------- */
    g += D.plate({x:776,y:488,w:166,h:94,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    [['só ações',DL.SER[0]],['só caixa',DL.SER[1]],['mix 40/30/30',DL.SER[2]]].forEach(([t,c],i)=>{ g += `<line x1="788" y1="${512+i*16}" x2="810" y2="${512+i*16}" stroke="${c}" stroke-width="2.4" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(816,515.5+i*16,t,{c:'t2',a:'start',s:0,n:0,size:10}); });
    g += `<circle cx="799" cy="562" r="4.5" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(816,565.5,'prêmio de 20%',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Preço e goodwill', d:'$P=(1+\\pi)\\,V_{mkt}$', cap:`O Banco Comprador paga um <b>prêmio de controle</b> de 20% sobre o valor de mercado de ${nf(A.mcapT,0)} do Banco Alvo: <b>preço de ${nf(B.price,0)}</b>, ${nf(B.pe,1)}× o lucro de ${nf(A.niT,0)} e ${nf(B.price/A.plT,2)}× o PL de ${nf(A.plT,0)}. O que excede o PL é <b>goodwill (${nf(B.gw,0)})</b>, simplificado aqui sem alocação do preço (PPA).`,
      sym:[['\\pi','prêmio de controle: 20%'],['V_{mkt}','valor de mercado do alvo'],['GW','goodwill = preço − PL justo']], ex:`1\\,100\\times1{,}20=${tx(B.price,0)};\\;GW=${tx(B.price,0)}-800=${tx(B.gw,0)}`},
    {t:'Fontes do preço', d:'$\\text{caixa}+\\text{dívida}+\\text{ações}$', cap:`O preço de ${nf(B.price,0)} sai de três fontes: <b>${nf(B.cash)} de caixa</b> (40%), <b>${nf(B.debt)} de dívida nova</b> (30%) e <b>${nf(B.stock)} em ações</b> (30%). Emitir ações a R$ ${nf(A.px,2)} cria <b>${nf(B.newSh)} mi de ações novas</b>, ${nf(B.newSh/A.shB*100)}% a mais sobre ${nf(A.shB,0)} mi. Caixa e dívida não aumentam o número de ações, mas custam juros ou receita perdida.`,
      sym:[['w_c,w_d,w_s','pesos de caixa, dívida e ações'],['N_{novas}','ações emitidas = ações ÷ preço da ação']], ex:`N=\\dfrac{${tx(B.stock)}}{24{,}00}=${tx(B.newSh)}\\text{ mi}`},
    {t:'Custo das fontes', d:'$k\\,(1-\\tau)$', cap:`Cada fonte tem um custo no lucro do comprador, já depois do imposto de 34%: o <b>caixa</b> rende 5,0% e perdê-lo custa <b>${pc(B.kcA,2)}</b>; a <b>dívida</b> a 9,0% custa <b>${pc(B.kdA,2)}</b>; as <b>ações</b> custam o inverso do P/L do comprador (12×), <b>${pc(B.keA,2)}</b>. Em R$: ${nf(B.costC)} de receita perdida do caixa e ${nf(B.costD)} de juros líquidos, soma de ${nf(B.fin)}.`,
      sym:[['k','taxa antes do imposto'],['\\tau','alíquota de imposto: 34%'],['1/PE','custo implícito das ações']], ex:`${tx(B.cash)}\\times5\\%\\times0{,}66+${tx(B.debt)}\\times9\\%\\times0{,}66=${tx(B.fin)}`, ms:4800},
    {t:'LPA pro forma', d:'$LPA=\\dfrac{NI_C+NI_A-C_{fin}}{N_C+N_{novas}}$', cap:`Somando os lucros e descontando o custo financeiro: ${nf(A.niB)} + ${nf(A.niT)} − ${nf(B.fin)} = <b>${nf(B.ni)}</b>, sobre ${nf(B.sh)} mi de ações. O <b>LPA pro forma é R$ ${nf(B.eps,3)}</b> contra R$ ${nf(B.eps0,2)} antes: <b>+${nf(B.acc*100)}%, accretive</b>. Não há sinergias nem amortização de intangíveis neste exemplo (veja os modelos de sinergias e de PPA).`,
      sym:[['NI_C,NI_A','lucro do comprador e do alvo'],['C_{fin}','custo financeiro após IR'],['N','ações']], ex:`LPA=\\dfrac{${tx(B.ni)}}{${tx(B.sh)}}=${tx(B.eps,3)}\\;(+${tx(B.acc*100)}\\%)`},
    {t:'Regra do LPA', d:'$\\dfrac{NI_A}{P}>k_{fonte}$', cap:`A conta se resume a uma regra: o negócio é <b>accretive</b> quando o rendimento do preço pago (lucro do alvo ÷ preço = ${pc(B.ey,2)}) supera o custo da fonte. Vale para o caixa (${pc(B.kcA,2)}), a dívida (${pc(B.kdA,2)}) e as ações (${pc(B.keA,2)}). Só em ações o negócio dilui se o prêmio passar de ${nf(BE.stock*100,0)}% (P/L pago acima de 12×); no mix 40/30/30 o limite é ${nf(BE.mix*100,0)}%.`,
      sym:[['NI_A/P','rendimento do lucro pelo preço pago'],['k_f','custo a.t. da fonte f']], ex:`\\dfrac{120}{${tx(B.price,0)}}=${tx(B.ey*100,2)}\\%>${tx(B.keA*100,2)}\\%`, ms:5200},
    {t:'Goodwill e CET1', d:'$CET1_{pf}=CET1+E_{emit}-GW$', cap:`O que importa ao supervisor: o goodwill de ${nf(B.gw,0)} é <b>deduzido do CET1</b> e a RWA do alvo entra (${nf(A.rwaB,0)} + ${nf(A.rwaT,0)}). O capital vai de ${nf(A.cet1,0)} para ${nf(A.cet1,0)} + ${nf(B.stock)} (ações) − ${nf(B.gw,0)} = <b>${nf(B.cet,0)}</b>, e o índice cai de ${pc(B.ratio0)} para <b>${pc(B.ratio,2)}</b>, com folga de ${nf(B.slack,0)} sobre o mínimo de ${pc(A.req)}. Pagar tudo em caixa ou dívida daria ${pc(SC.cash.ratio,2)}: abaixo do mínimo.`,
      sym:[['GW','goodwill (deduzido do CET1)'],['E_{emit}','capital emitido para pagar o alvo'],['RWA','ativos ponderados pelo risco']], ex:`\\dfrac{2\\,100+${tx(B.stock,0)}-${tx(B.gw,0)}}{18\\,000}=\\dfrac{${tx(B.cet,0)}}{18\\,000}=${tx(B.ratio*100,2)}\\%`, ms:5400},
    {t:'Mix e prêmio', d:'$\\text{accretion}(\\pi,\\;w)$', cap:`O quadro completo cruza duas tensões. <b>Caixa e dívida</b> maximizam o LPA (+${nf(SC.cash.acc*100)}% e +${nf(SC.debt.acc*100)}%) mas gastam capital (CET1 de ${pc(SC.cash.ratio,2)}). <b>Ações</b> preservam o CET1 (${pc(SC.stock.ratio,2)}) e rendem só +${nf(SC.stock.acc*100)}%. O mix 40/30/30 busca ${pc(B.ratio,2)} de CET1 com +${nf(B.acc*100)}% de LPA. Prêmio maior encolhe o accretion em todas as fontes e eleva o goodwill.`,
      sym:[['w','pesos das fontes'],['\\pi','prêmio'],['CET1_{min}','mínimo + buffers (10,0%)']], ex:`\\text{só ações: }${tx(SC.stock.acc*100)}\\%\\;/\\;${tx(SC.stock.ratio*100,1)}\\%;\\;\\text{só caixa: }${tx(SC.cash.acc*100)}\\%\\;/\\;${tx(SC.cash.ratio*100,1)}\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'P=(1+\\pi)\\,V_{mkt},\\qquad GW=P-PL_A', lbl:'preço com prêmio de controle e goodwill (sem PPA)'},
    {n:1, tex:'P=w_c\\,P+w_d\\,P+w_s\\,P,\\qquad N_{novas}=\\dfrac{w_s\\,P}{p_0}', lbl:'fontes do preço e ações emitidas'},
    {n:2, tex:'C_{fin}=(1-\\tau)\\,\\big(r_c\\,w_c\\,P+r_d\\,w_d\\,P\\big)', lbl:'custo financeiro após o imposto (caixa e dívida)'},
    {n:3, tex:'LPA_{pf}=\\dfrac{NI_C+NI_A-C_{fin}}{N_C+N_{novas}}', lbl:'lucro por ação pro forma'},
    {n:3, tex:'\\text{Accretion}=\\dfrac{LPA_{pf}}{LPA_C}-1', lbl:'positivo: accretive; negativo: dilutive'},
    {n:4, tex:'\\dfrac{NI_A}{P}>k_f\\;\\Longleftrightarrow\\;\\text{accretive (fonte }f\\text{)}', lbl:'regra: rendimento do preço contra o custo da fonte'},
    {n:5, tex:'CET1_{pf}=CET1_C+w_s\\,P-GW', lbl:'goodwill sai do capital; ações novas entram'},
    {n:5, tex:'\\dfrac{CET1_{pf}}{RWA_C+RWA_A}\\ge 10{,}0\\%', lbl:'a RWA do alvo entra no denominador'},
    {n:6, tex:'\\text{Accretion}(\\pi,w)>0\\;\\wedge\\;\\dfrac{CET1_{pf}(\\pi,w)}{RWA}\\ge 10{,}0\\%', lbl:'escolha do prêmio e do mix: LPA e capital ao mesmo tempo', hot:[3,5,6]}
  ],
  charts:[
    {name:'LPA × CET1 por fonte', prov:'calc', note:`<b>Cálculo exato</b> sobre o exemplo: cada ponto é uma forma de pagar os ${nf(B.price,0)} (preço com prêmio de 20%), com eixo x = CET1 pro forma e eixo y = accretion do LPA. Só caixa, só dívida e só ações são os extremos; “50% caixa, 50% ações” e o mix 40/30/30 ficam no meio. Os pontos cinza marcam o CET1 mínimo com buffers (10,0%, <b>premissa ilustrativa</b>). Caixa e dívida dão mais LPA, mas só o mix e as ações deixam o banco acima do mínimo. A taxa do caixa (5%) e da dívida (9%) são hipóteses.`,
      fn: api => {
        const pt = (r,lab)=>[r.ratio*100, r.acc*100, lab];
        return DL.C.scatter({groups:[
          {name:'fontes do preço', col:DL.SER[0], pts:[pt(SC.stock,'só ações'),pt(SC.half,'50/50 caixa-ações'),pt(SC.cash,'só caixa'),pt(SC.debt,'só dívida')]},
          {name:'mix 40/30/30', col:DL.SER[4], pts:[[B.ratio*100,B.acc*100,'mix 40/30/30',6]]},
          {name:'mínimo regulatório 10,0%', col:'#8a96a3', pts:[2,4,6,8].map(y=>[10,y,'',2.6])}],
          xmin:8, xmax:17, ymin:0, ymax:9, xt:[8,10,12,14,16], yt:[0,3,6,9], xf:v=>nf(v,0)+'%', yf:v=>nf(v,0)+'%', xl:'CET1 pro forma', yl:'accretion do LPA'})(api);
      }},
    {name:'Accretion × prêmio', prov:'calc', note:`<b>Cálculo exato</b> do accretion do LPA para prêmios de 0% a 50% sobre o valor de mercado do alvo, com três formas de pagamento (tudo em ações, tudo em caixa e o mix 40/30/30). A linha de zero é o limite entre accretive e dilutive. Só ações dilui a partir de ${nf(BE.stock*100,0)}% de prêmio (P/L pago de 12×, igual ao do comprador); o mix e o caixa permanecem accretive em toda a faixa. Premissas ilustrativas: caixa a 5%, dívida a 9%, IR 34%, sem sinergias.`,
      fn: api => {
        const f = v=>(v>0?'+':'')+nf(v,1)+'%', pts = mix=>prems.map(p=>[p, run({mix, prem:p/100}).acc*100]);
        return DL.C.lines({series:[{name:'só ações', pts:pts([0,0,1]), col:DL.SER[0]},{name:'só caixa', pts:pts([1,0,0]), col:DL.SER[1]},{name:'mix 40/30/30', pts:pts(A.mix), col:DL.SER[2]}],
          xmin:0, xmax:50, ymin:-4, ymax:10, xt:[0,10,20,30,40,50], yt:[-4,0,4,8], xf:v=>nf(v,0)+'%', yf:v=>nf(v,0)+'%', tf:f, xl:'prêmio sobre o valor de mercado', yl:'accretion do LPA',
          marks:[{x:20, label:'prêmio do exemplo'}], points:[{x:20, y:B.acc*100, col:DL.SER[2], label:'+'+nf(B.acc*100)+'%', dx:8, dy:-10}]})(api);
      }}
  ],
  cards:{
    oque:'Compara o <b>lucro por ação</b> do comprador antes e depois da compra. Se sobe, o negócio é <b>accretive</b>; se cai, <b>dilutive</b>. Em banco, a mesma conta é cruzada com o <b>CET1</b>, porque o ágio pago sai do capital regulatório.',
    intuicao:'Comprar um lucro de 9,1% de rendimento com dinheiro que custa 3 a 8% sobe o LPA, mas gasta capital. O banco só ganha de verdade se o <b>índice de capital</b> aguentar o ágio.',
    quando:'Antes de anunciar uma compra: dimensionar o prêmio e a mistura de caixa, dívida e ações, e checar o capital mínimo. O credor e o supervisor usam a mesma tabela para olhar o impacto no CET1 e na alavancagem do comprador.',
    limite:'Ignora sinergias, custos de integração, PPA e amortização de intangíveis, e supõe lucros constantes. LPA accretive não cria valor por si: dá para acelerar o LPA comprando algo caro e arriscado. O CET1 simplificado só considera o goodwill e as ações emitidas, sem ajustes de valor justo.',
    custo:'Baixo: uma planilha de duas dezenas de linhas. O trabalho está em obter os lucros do alvo, o PL a valor justo e as taxas de cada fonte; sinergias e PPA, que mudam o resultado, entram em outros modelos.'
  },
  refs:[
    {k:'read', t:'Rosenbaum, J.; Pearl, J. (2020). Investment Banking: Valuation, LBOs, M&A, and IPOs (3rd ed.). Wiley.'}
  ],
  books:[['rosenbaum','Análise de accretion/dilution em fusões e aquisições'],['koller','Valor criado em aquisições: LPA não é valor'],['damodaran','Prêmio de controle, sinergias e retorno das aquisições']]
});
})();
