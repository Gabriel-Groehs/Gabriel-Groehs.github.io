/* Alocação do preço de compra (PPA) — IASB (2008), IFRS 3 Business Combinations (revised); teste de impairment (IAS 36).
   Exemplo: o Banco compra a Alvo Financeira S.A. por 1.200,0 (à vista). PL contábil 800,0 (inclui 20,0 de intangível legado).
   Valor justo: crédito −100,0, imóveis +40,0, depósitos a prazo −20,0 (passivo maior), intangíveis novos 130,0 (CDI 60 + clientes 40 + marca 30).
   IR diferido 34% sobre +50,0 = 17,0; ativos líquidos a valor justo 813,0; goodwill 387,0. CET1 do Banco 2.100,0, RWA 15.000 (+4.000 do alvo).
   Dedução do CET1 = goodwill + intangíveis líquidos do IR diferido. Todas as contas saem de run(); conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {price:1200, pl:800, leg:20, adjCred:-100, adjImo:40, adjDep:-20, cdi:60, cli:40, marca:30, vcdi:8, vcli:10, vmar:15,
  tax:.34, cet1:2100, rwaB:15000, rwaA:4000, ke:.11, g:.03, lucro:100, lucroS:80, minCET1:.07, sh:0};
function run(o){
  o = Object.assign({}, P, o||{});
  const intang = o.cdi+o.cli+o.marca, adjFV = o.adjCred+o.adjImo+o.adjDep, adjTrib = adjFV+intang, dtl = o.tax*adjTrib;
  const net = o.pl-o.leg+adjTrib-dtl, gw = o.price-net, dedInt = intang*(1-o.tax), ded = gw+dedInt, rwa = o.rwaB+o.rwaA;
  const cet1Pre = o.cet1/o.rwaB, cet1Dil = o.cet1/rwa, cet1 = (o.cet1+o.sh*o.price-ded)/rwa;
  const vu = L=>L*(1+o.g)/(o.ke-o.g), vuB = vu(o.lucro), vuS = vu(o.lucroS);
  const imp = Math.min(gw, Math.max(0, o.price-vuS)), minL = o.price/(1+o.g)*(o.ke-o.g);
  const amort = o.cdi/o.vcdi+o.cli/o.vcli+o.marca/o.vmar;
  return {intang, adjFV, adjTrib, dtl, net, gw, dedInt, ded, rwa, cet1Pre, cet1Dil, cet1, vu, vuB, vuS, imp, minL, amort, pvp:o.price/o.pl, agio:o.price-o.pl};
}
const B = run();
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const sg = v=>(v>0?'+':'')+nf(v);
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const pc = v=>nf(v*100,2)+'%';
const folga = (B.cet1-P.minCET1)*100;

DL.model({
  id:'ppa', name:'PPA', full:'Alocação do preço de compra (PPA): valor justo, intangíveis, goodwill e dedução do CET1', year:2008,
  authors:'IASB', venue:'IFRS 3 Business Combinations (revised)',
  fam:'ma', tipo:'val', apps:['banco','supervisao'],
  summary:`Na compra do Alvo por ${nf(P.price)}, a PPA coloca ativos e passivos a valor justo; o que sobra é goodwill (${nf(B.gw)}). No banco, goodwill e intangíveis saem do CET1: o índice cai de ${pc(B.cet1Pre)} para ${pc(B.cet1)}.`,
  diaTitle:'Alvo Financeira S.A. · do preço ao goodwill, impairment e CET1 do Banco',
  vb:'0 0 960 600',
  legend:[],
  diagram: D => {
    const Bd = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    let g = '';
    /* ---------- 1. preço e PL ---------- */
    g += D.plate({x:18,y:18,w:312,h:300,label:'PREÇO E PL CONTÁBIL · R$ MI',tw:196,s:0,n:0,hot:[0]});
    const k = .17, y1 = 262;
    g += D.box({x:40,y:y1-P.price*k,w:100,h:P.price*k,t:nf(P.price),sub:'preço pago · à vista',s:0,n:0,c:'dark',badge:false,fs:15,fs2:10});
    g += D.op({x:158,y:160,r:11,t:'=',s:0,n:0,fs:15});
    g += D.box({x:176,y:y1-P.pl*k,w:138,h:P.pl*k,t:nf(P.pl),sub:'PL contábil do alvo',s:0,n:0,c:'soft',badge:false,fs:14,fs2:10});
    g += D.box({x:176,y:y1-P.price*k,w:138,h:B.agio*k,t:nf(B.agio),sub:'ágio sobre o PL',s:0,n:0,c:'gold',badge:false,fs:13,fs2:10});
    g += T(174,282,`P/VP pago = ${nf(P.price)} / ${nf(P.pl)} = ${nf(B.pvp,2)}×`,0,{size:10.5});
    g += T(174,297,`o PL inclui ${nf(P.leg)} de intangível legado`,0,{size:10});
    g += T(174,311,'ágio sobre o PL ≠ goodwill (falta valor justo)',0,{size:10,c:'t2'});
    g += Bd(18,18,0);
    g += D.edge([[318,150],[346,150]],{s:1,n:1});
    /* ---------- 2. valor justo ---------- */
    g += D.plate({x:346,y:18,w:596,h:232,label:'AJUSTES A VALOR JUSTO · CONTÁBIL × JUSTO',tw:300,s:1,n:1,hot:[1]});
    const CX = [608,684,760], MID = 868, ks = .4;
    ['contábil','valor justo','ajuste'].forEach((h,i)=>{ g += T(CX[i],56,h,1,{c:'tmb'}); });
    g += T(MID,56,'ajuste (barras)',1,{c:'tmb'});
    const RY = [82,106,130,154,178];
    const rows = [['Carteira de crédito (líquida)','5.000,0','4.900,0',P.adjCred,1],['Imóveis de uso','200,0','240,0',P.adjImo,1],['Depósitos a prazo (passivo)','4.000,0','4.020,0',P.adjDep,1],['Intangíveis legados (baixa)',nf(P.leg),'0,0',-P.leg,1],['Intangíveis novos (passo 3)','—',nf(B.intang),B.intang,2]];
    g += `<line x1="${MID}" y1="68" x2="${MID}" y2="190" stroke="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>`;
    rows.forEach(([nm,c,j,a,n],i)=>{
      g += L(362,RY[i]+4,nm,n,{c:'t1',size:10.5});
      g += T(CX[0],RY[i]+4,c,n) + T(CX[1],RY[i]+4,j,n) + T(CX[2],RY[i]+4,sg(a),n,{c:'tmb'});
      g += rc(a<0?MID+a*ks:MID,RY[i]-5,Math.abs(a)*ks,10,n,a<0?HUE[4]:HUE[n],.85);
    });
    g += `<line x1="354" y1="194" x2="934" y2="194" stroke="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>`;
    g += L(362,210,'Ajuste a valor justo (crédito + imóveis + depósitos)',1,{c:'tmb',size:10.5}) + T(CX[2],210,sg(B.adjFV),1,{c:'tmb'});
    g += L(362,226,'Base tributável do ajuste (inclui os intangíveis novos)',3,{c:'tmb',size:10.5}) + T(CX[2],226,sg(B.adjTrib),3,{c:'tmb'});
    g += L(362,242,'o crédito entra pelo valor justo: a perda esperada já está no preço, sem lucro futuro "grátis"',1,{c:'t2',size:9.5});
    g += Bd(346,18,1);
    g += D.edge([[500,250],[500,260]],{s:2,n:2});
    /* ---------- 3. intangíveis ---------- */
    g += D.plate({x:346,y:260,w:300,h:150,label:'INTANGÍVEIS IDENTIFICÁVEIS',tw:200,s:2,n:2,hot:[2]});
    const IX = [492,548,606];
    ['R$ mi','vida','amort./ano'].forEach((h,i)=>{ g += T(IX[i],296,h,2,{c:'tmb'}); });
    [['Core deposits (depósitos)',P.cdi,P.vcdi],['Relacionamento c/ clientes',P.cli,P.vcli],['Marca',P.marca,P.vmar]].forEach(([nm,v,vd],i)=>{
      const y = 316+i*20;
      g += rc(358,y+8,v*.8,3,2,HUE[2],.8) + L(358,y+3,nm,2,{c:'t1',size:10});
      g += T(IX[0],y+4,nf(v),2) + T(IX[1],y+4,vd+' a',2) + T(IX[2],y+4,nf(v/vd),2);
    });
    g += `<line x1="354" y1="372" x2="638" y2="372" stroke="#9aa7b5" ${D.dat({s:2,n:2,hot:[]})}/>`;
    g += L(358,386,'Total novos',2,{c:'tmb'}) + T(IX[0],386,nf(B.intang),2,{c:'tmb'}) + T(IX[2],386,nf(B.amort,2),2,{c:'tmb'});
    g += L(358,402,'critério: separável ou de direito contratual',2,{c:'t2',size:9.5});
    g += Bd(346,260,2);
    g += D.edge([[646,335],[660,335]],{s:3,n:3});
    /* ---------- 4. IR diferido ---------- */
    g += D.plate({x:660,y:260,w:282,h:150,label:'IR DIFERIDO · 34%',tw:150,s:3,n:3,hot:[3]});
    g += D.box({x:674,y:292,w:78,h:36,t:sg(B.adjTrib),sub:'base do ajuste',s:3,n:3,c:'soft',badge:false,fs:13,fs2:9.5});
    g += D.op({x:782,y:310,r:15,t:'×34%',s:3,n:3,fs:9});
    g += D.box({x:812,y:292,w:118,h:36,t:nf(B.dtl)+' · passivo',sub:'IR diferido a pagar',s:3,n:3,c:'gold',badge:false,fs:12.5,fs2:9.5});
    g += L(674,350,`${nf(P.adjCred)} ${sg(P.adjImo)} ${nf(P.adjDep)} ${sg(B.intang)} = ${sg(B.adjTrib)}`,3,{size:10});
    g += L(674,365,'base fiscal do alvo não muda;',3,{size:10});
    g += L(674,379,'o valor justo, sim: diferença temporária',3,{size:10});
    g += L(674,393,'passivo ↓ ativo líq., ↑ goodwill',3,{size:10,c:'t2'});
    g += Bd(660,260,3);
    /* ---------- 5. goodwill: cascata ---------- */
    g += D.plate({x:18,y:330,w:312,h:252,label:'DO PREÇO AO GOODWILL · CASCATA',tw:208,s:4,n:4,hot:[4]});
    const base = 538, sc = .1;
    const wf = [['PL',0,P.pl,1,0],['legado',P.pl-P.leg,P.pl,0,0],['FV',P.pl-P.leg+B.adjFV,P.pl-P.leg,0,1],['intang.',P.pl-P.leg+B.adjFV,P.pl-P.leg+B.adjTrib,0,2],['IR dif.',B.net,P.pl-P.leg+B.adjTrib,0,3],['líq. FV',0,B.net,1,4],['goodwill',B.net,P.price,0,4],['preço',0,P.price,1,0]];
    wf.forEach(([nm,lo,hi,tot,n],i)=>{ const cx = 46+i*37, top = base-hi*sc, h = (hi-lo)*sc;
      g += rc(cx-13,top,26,Math.max(h,2),n,i==6?'#c9962c':HUE[n],tot?.92:.55);
      g += T(cx,top-5,(tot?'':(i==1||i==2||i==4?'−':'+'))+nf(hi-lo,0),n,{size:9.5});
      g += T(cx,base+14,nm,n,{c:'t2',size:9});
      if (i<7) g += `<line x1="${cx+13}" y1="${base-(i==1||i==2||i==4?lo:hi)*sc}" x2="${cx+24}" y2="${base-(i==1||i==2||i==4?lo:hi)*sc}" stroke="#9aa7b5" stroke-dasharray="2 2" ${D.dat({s:n,n,hot:[]})}/>`; });
    g += `<line x1="30" y1="${base}" x2="318" y2="${base}" stroke="#9aa7b5" ${D.dat({s:4,n:4,hot:[]})}/>`;
    g += T(174,372,'ativos líquidos identificáveis a valor justo',4,{size:10});
    g += T(174,386,`= ${nf(P.pl)} − ${nf(P.leg)} ${sg(B.adjTrib).replace('+','+ ')} − ${nf(B.dtl)} = ${nf(B.net)}`,4,{size:10,c:'tmb'});
    g += T(174,568,`goodwill = ${nf(P.price)} − ${nf(B.net)} = ${nf(B.gw)}`,4,{size:10.5,c:'tmb'});
    g += Bd(18,330,4);
    g += D.edge([[500,410],[500,422]],{s:5,n:5});
    /* ---------- 6. impairment ---------- */
    g += D.plate({x:346,y:422,w:332,h:160,label:'TESTE DE IMPAIRMENT · IAS 36',tw:228,s:5,n:5,hot:[5]});
    const bars = [['valor contábil',P.price,HUE[0]],['uso · lucro '+nf(P.lucro,0),B.vuB,HUE[2]],['uso · lucro '+nf(P.lucroS,0),B.vuS,HUE[4]]];
    bars.forEach(([nm,v,c],i)=>{ const y = 456+i*26;
      g += L(358,y+10,nm,5,{c:'t1'}) + rc(446,y,v*.13,14,5,c,.85) + L(446+v*.13+6,y+11,nf(v),5,{size:10}); });
    g += `<line x1="${446+P.price*.13}" y1="450" x2="${446+P.price*.13}" y2="530" stroke="#6f7f90" stroke-dasharray="3 3" ${D.dat({s:5,n:5,hot:[]})}/>`;
    g += L(358,548,`perda = ${nf(P.price,0)} − ${nf(B.vuS,0)} = ${nf(B.imp)}; GW ${nf(B.gw,0)} → ${nf(B.gw-B.imp,0)}`,5,{size:10,c:'tmb'});
    g += L(358,563,`VU = L(1+g)/(ke−g) · sem perda se L ≥ ${nf(B.minL)}`,5,{size:10});
    g += L(358,576,'teste anual; perda de goodwill não reverte',5,{size:9.5,c:'t2'});
    g += Bd(346,422,5);
    g += D.edge([[810,410],[810,422]],{s:6,n:6});
    /* ---------- 7. CET1 ---------- */
    g += D.plate({x:694,y:422,w:248,h:112,label:'CET1 PRO FORMA',tw:128,s:6,n:6,hot:[6]});
    g += L(706,454,`antes: ${nf(P.cet1,0)} / ${nf(P.rwaB,0)} = ${pc(B.cet1Pre)}`,6);
    g += L(706,468,`RWA com o alvo ${nf(B.rwa,0)}: ${pc(B.cet1Dil)}`,6);
    g += L(706,482,`− goodwill ${nf(B.gw)} − intang. líq. ${nf(B.dedInt)}`,6);
    g += D.box({x:706,y:490,w:108,h:32,t:pc(B.cet1),sub:'CET1 pro forma',s:6,n:6,badge:false,fs:14,fs2:9.5});
    g += D.box({x:824,y:490,w:106,h:32,t:'+'+nf(folga,2)+' p.p.',sub:'folga sobre 7,0%',s:6,n:6,badge:false,fs:12.5,fs2:9.5,c:'gold'});
    g += Bd(694,422,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:694,y:542,w:248,h:40,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="704" y="563" width="12" height="9" rx="2" fill="#c9962c" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(720,571,'goodwill',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="772" y="563" width="12" height="9" rx="2" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(788,571,'reduz o ativo líq.',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Preço e PL contábil', d:'$P/VP=P/PL_c$', cap:`O Banco paga <b>R$ ${nf(P.price)} mi</b> à vista pela Alvo Financeira S.A., cujo patrimônio líquido contábil é ${nf(P.pl)}: <b>P/VP de ${nf(B.pvp,2)}×</b>. O ágio sobre o PL (${nf(B.agio)}) ainda <b>não é goodwill</b>. Antes, a PPA (purchase price allocation, alocação do preço de compra, IFRS 3) leva cada ativo e passivo identificável a valor justo; só o resíduo vira goodwill. O PL de ${nf(P.pl)} traz ${nf(P.leg)} de intangível legado, que é baixado.`,
      sym:[['P','preço pago (contraprestação)'],['PL_c','patrimônio líquido contábil do alvo'],['P/VP','preço sobre valor patrimonial']], ex:`\\dfrac{${tx(P.price,0)}}{${tx(P.pl,0)}}=${tx(B.pvp,2)}\\times`},
    {t:'Valor justo', d:'$\\Delta_i=VJ_i-VC_i$', cap:`Cada item vai do valor contábil ao valor justo. A <b>carteira de crédito</b> cai ${nf(-P.adjCred)} (a perda esperada não estava no balanço), os imóveis sobem ${nf(P.adjImo)} e os depósitos a prazo, a taxas abaixo do mercado, valem ${nf(-P.adjDep)} mais como passivo. O ajuste a valor justo soma <b>${sg(B.adjFV)}</b> e entra nos ativos líquidos antes de qualquer intangível.`,
      sym:[['VJ_i','valor justo do item i'],['VC_i','valor contábil do item i'],['\\Delta_i','ajuste (passivo maior reduz o líquido)']], ex:`${tx(P.adjCred)}${P.adjImo>0?'+':''}${tx(P.adjImo)}${tx(P.adjDep)}=${tx(B.adjFV)}`},
    {t:'Intangíveis', d:'$Int=\\sum_k VJ_k$', cap:`A PPA reconhece o que a contabilidade do alvo nunca registrou: <b>core deposits</b> (${nf(P.cdi)}), relacionamento com clientes (${nf(P.cli)}) e marca (${nf(P.marca)}), total de <b>${nf(B.intang)}</b>. Cada um precisa ser separável ou nascer de direito contratual. A amortização de ${nf(B.amort,2)} por ano reduz o lucro do Banco e o intangível a deduzir do CET1.`,
      sym:[['VJ_k','valor justo do intangível k'],['v_k','vida útil (anos)'],['A_k','amortização anual = VJ_k/v_k']], ex:`${tx(P.cdi,0)}+${tx(P.cli,0)}+${tx(P.marca,0)}=${tx(B.intang,0)};\\;A=\\dfrac{60}{8}+\\dfrac{40}{10}+\\dfrac{30}{15}=${tx(B.amort,2)}`},
    {t:'IR diferido', d:'$IRD=\\tau\\cdot\\Delta_{trib}$', cap:`O valor justo sobe a base contábil, mas a <b>base fiscal</b> do alvo continua a mesma: nasce uma diferença temporária. Sobre o ajuste líquido de ${sg(B.adjTrib)} (crédito, imóveis, depósitos e intangíveis), a alíquota de 34% gera <b>IR diferido passivo de ${nf(B.dtl)}</b>. Esse passivo reduz os ativos líquidos e, por isso, aumenta o goodwill.`,
      sym:[['\\tau','alíquota (34%)'],['\\Delta_{trib}','ajuste líquido a valor justo, sem o intangível legado']], ex:`0{,}34\\times${tx(B.adjTrib,0)}=${tx(B.dtl)}`},
    {t:'Goodwill residual', d:'$GW=P-AL$', cap:`Ativos líquidos identificáveis a valor justo: ${nf(P.pl)} − ${nf(P.leg)} ${sg(B.adjTrib)} − ${nf(B.dtl)} = <b>${nf(B.net)}</b>. O <b>goodwill</b> é o resíduo: ${nf(P.price)} − ${nf(B.net)} = <b>R$ ${nf(B.gw)} mi</b>, ${nf(B.gw/P.price*100)}% do preço. Ele não se amortiza no IFRS; fica no balanço e é testado por impairment. É o ágio que o Banco paga por sinergias e crescimento que não se identificam separadamente.`,
      sym:[['AL','ativos líquidos identificáveis a valor justo'],['GW','goodwill (resíduo)']], ex:`AL=${tx(P.pl,0)}-${tx(P.leg,0)}+${tx(B.adjTrib,0)}-${tx(B.dtl)}=${tx(B.net)};\\;GW=${tx(P.price,0)}-${tx(B.net)}=${tx(B.gw)}`, ms:5200},
    {t:'Teste de impairment', d:'$Imp=\\min(GW,\\,VC-VU)$', cap:`Todo ano a unidade geradora de caixa (UGC) é testada: se o valor contábil (${nf(P.price)}) passa do <b>valor recuperável</b>, há perda. Com lucro de ${nf(P.lucro,0)}, o valor em uso é ${nf(B.vuB)} (sem perda). Com lucro de ${nf(P.lucroS,0)}, cai a <b>${nf(B.vuS)}</b>: perda de <b>${nf(B.imp)}</b>, que baixa o goodwill de ${nf(B.gw)} para ${nf(B.gw-B.imp)}. O impairment não reverte e é sinal de que o Banco pagou caro.`,
      sym:[['VU','valor em uso (fluxo descontado, Gordon)'],['VC','valor contábil da UGC (preço de compra)'],['k_e,\\,g','custo do capital 11% e crescimento 3%']], ex:`VU=\\dfrac{80\\times1{,}03}{0{,}11-0{,}03}=${tx(B.vuS)};\\;Imp=${tx(P.price,0)}-${tx(B.vuS)}=${tx(B.imp)}`, ms:5200},
    {t:'Dedução do CET1', d:'$CET1_{pf}=\\dfrac{CET1-GW-Int_{liq}}{RWA}$', cap:`Para o supervisor, goodwill e intangíveis não absorvem perdas: <b>saem do CET1</b> (Basileia III), os intangíveis líquidos do IR diferido. Pagando à vista, o capital do Banco (${nf(P.cet1,0)}) fica, mas a dedução é ${nf(B.gw)} + ${nf(B.dedInt)} = <b>${nf(B.ded)}</b> e o RWA sobe com o alvo (${nf(B.rwa,0)}). O CET1 cai de ${pc(B.cet1Pre)} para <b>${pc(B.cet1)}</b>, folga de ${nf(folga,2)} p.p. sobre o mínimo ilustrativo de 7,0%.`,
      sym:[['Int_{liq}','intangíveis líquidos do IR diferido'],['RWA','ativos ponderados pelo risco, Banco + alvo'],['7{,}0\\%','4,5% mínimo + 2,5% de conservação']], ex:`\\dfrac{2\\,100-387{,}0-85{,}8}{19\\,000}=${tx(B.cet1*100,2)}\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'P/VP=\\dfrac{P}{PL_c},\\qquad \\text{ágio}_{PL}=P-PL_c', lbl:'o que o Banco paga acima do PL contábil'},
    {n:1, tex:'\\Delta_i=VJ_i-VC_i', lbl:'ajuste de cada ativo e passivo a valor justo'},
    {n:2, tex:'Int=\\sum_k VJ_k,\\qquad A_k=VJ_k/v_k', lbl:'intangíveis identificáveis e amortização'},
    {n:3, tex:'IRD=\\tau\\cdot\\Delta_{trib}', lbl:'IR diferido sobre o ajuste líquido'},
    {n:4, tex:'AL=PL_c-I_{leg}+\\Delta_{VJ}+Int-IRD', lbl:'ativos líquidos identificáveis a valor justo'},
    {n:4, tex:'GW=P-AL', lbl:'goodwill: o resíduo do preço'},
    {n:5, tex:'VU=\\dfrac{L\\,(1+g)}{k_e-g}', lbl:'valor em uso da UGC'},
    {n:5, tex:'Imp=\\min\\!\\big(GW,\\;\\max(0,\\,VC-VU)\\big)', lbl:'perda por impairment, primeiro contra o goodwill'},
    {n:6, tex:'CET1_{pf}=\\dfrac{CET1-GW-Int\\,(1-\\tau)}{RWA_B+RWA_A}', lbl:'CET1 pro forma, pagamento à vista'}
  ],
  charts:[
    {name:'Impairment × lucro', prov:'calc', note:`<b>Cálculo exato</b> sobre o exemplo: valor em uso da UGC, VU = L(1+g)/(ke−g) com ke de 11% e g de 3%, para o lucro anual normalizado L de 60 a 120 (a distribuição integral do lucro é uma simplificação; num banco parte dele fica retida para capital). A linha tracejada é o valor contábil de ${nf(P.price)}. Abaixo dela há perda: o ponto de equilíbrio é L = ${nf(B.minL)}. Com L = ${nf(P.lucro,0)} o VU é ${nf(B.vuB)} (folga de ${nf(B.vuB-P.price)}); com L = ${nf(P.lucroS,0)}, ${nf(B.vuS)} e perda de ${nf(B.imp)}. Passe o mouse para ver os valores.`,
      fn: api => {
        const pts = []; for (let L=60; L<=120; L+=5) pts.push([L, B.vu(L)]);
        return DL.C.lines({series:[{name:'valor em uso (VU)', pts, col:DL.SER[0]},{name:'valor contábil da UGC', pts:[[60,P.price],[120,P.price]], col:'#8a96a3', dash:[5,4]}],
          xmin:60, xmax:120, ymin:700, ymax:1600, xt:[60,70,80,90,100,110,120], yt:[800,1000,1200,1400,1600], xf:v=>String(v), yf:v=>nf(v,0), tf:v=>nf(v,1), xl:'lucro normalizado L (R$ mi)', yl:'R$ mi',
          marks:[{x:P.lucroS, label:'estresse'}], points:[{x:P.lucroS, y:B.vuS, col:DL.SER[1], label:'perda '+nf(B.imp), dx:8, dy:16},{x:P.lucro, y:B.vuB, col:DL.SER[0], label:nf(B.vuB), dx:-6, dy:-8, align:'right'}]})(api);
      }},
    {name:'CET1 × preço × pagamento', prov:'calc', note:`<b>Cálculo exato</b> do CET1 pro forma (CET1 do Banco ${nf(P.cet1,0)}, RWA ${nf(B.rwa,0)} após a compra, intangíveis novos fixos em ${nf(B.intang)}) para preços de 900 a 1.500. Cada real pago acima dos ativos líquidos de ${nf(B.net)} vira goodwill e sai do CET1. À vista, o índice cruza o mínimo ilustrativo de 7,0% perto de um preço de ${nf(P.price+(B.cet1-P.minCET1)*B.rwa)}; com metade em ações, o capital emitido compensa metade da dedução e o índice cai mais devagar. No exemplo (preço ${nf(P.price,0)}, à vista) o CET1 é ${pc(B.cet1)}.`,
      fn: api => {
        const ps = []; for (let p=900; p<=1500; p+=50) ps.push(p);
        const f = sh => ps.map(p=>[p, run({price:p, sh}).cet1*100]);
        return DL.C.lines({series:[{name:'100% à vista', pts:f(0), col:DL.SER[0]},{name:'50% em ações', pts:f(.5), col:DL.SER[2]},{name:'mínimo 7,0%', pts:[[900,7],[1500,7]], col:'#8a96a3', dash:[5,4]}],
          xmin:900, xmax:1500, ymin:5, ymax:13, xt:[900,1000,1100,1200,1300,1400,1500], yt:[6,8,10,12], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'preço pago (R$ mi)', yl:'CET1 pro forma',
          marks:[{x:P.price, label:'exemplo'}], points:[{x:P.price, y:B.cet1*100, col:DL.SER[0], label:pc(B.cet1), dx:8, dy:-8}]})(api);
      }}
  ],
  cards:{
    oque:'Método contábil de aquisição (IFRS 3): o preço pago é distribuído entre ativos e passivos identificáveis a <b>valor justo</b>, intangíveis novos e IR diferido; o resíduo é o <b>goodwill</b>, testado por impairment todo ano.',
    intuicao:'Como comprar uma casa mobiliada: o preço se divide entre as peças pelo valor de mercado. O que sobra é o <b>ágio</b>, que o regulador não conta como capital.',
    quando:'Aquisições de instituições financeiras e de carteiras: medir o goodwill, as amortizações futuras e o impacto no CET1 antes de fechar o preço; monitorar impairment e a dedução regulatória depois do fechamento.',
    limite:'Exemplo com poucos itens (crédito, imóveis, depósitos e três intangíveis) e um único IR diferido de 34%. O valor justo real da carteira de crédito exige PD, LGD e fluxo por safra; aqui entra como um ajuste. O valor em uso por Gordon, com lucro integral distribuído, é ilustrativo. O tratamento exato dos intangíveis e do IR diferido no CET1 varia por jurisdição.',
    custo:'Esforço alto na prática: laudos de valor justo da carteira, dos depósitos e dos intangíveis por avaliadores independentes e auditoria do processo. O cálculo em si é uma planilha de poucas linhas; o trabalho está em defender cada valor justo.'
  },
  refs:[
    {k:'read', t:'IASB (2008). IFRS 3 Business Combinations (revised). International Accounting Standards Board.'},
    {k:'read', t:'Koller, T.; Goedhart, M.; Wessels, D. (2020). Valuation: Measuring and Managing the Value of Companies (7th ed.). Wiley.'}
  ],
  books:[['koller','Goodwill, intangíveis e a reconciliação entre valor contábil e valor econômico'],['damodaran','Valuation de aquisições, prêmio pago e sinergias']]
});
})();
