/* Índice de financiamento estável líquido (NSFR) — BCBS (2014), Basel III: The Net Stable Funding Ratio (d295).
   NSFR = funding estável disponível (ASF) / funding estável requerido (RSF) ≥ 100%.
   Fatores ASF: capital e passivos ≥ 1 ano 100%; varejo estável 95%; varejo menos estável 90%; empresas não financeiras e depósitos operacionais 50%;
   instituições financeiras < 6 meses 0%. Fatores RSF: caixa e reservas 0%; nível 1 5%; nível 2A 15%; nível 2B 50%; empréstimos a instituições financeiras < 6m 15%;
   demais créditos < 1 ano 50%; imobiliário ≥ 1 ano com ponderador ≤ 35% 65%; demais créditos ≥ 1 ano 85%; outros ativos 100%; linhas não usadas 5%.
   Os FATORES seguem o padrão como o autor os conhece e são tratados como ILUSTRATIVOS: confira o d295 e a norma local do BCB.
   Exemplo: o mesmo Banco de médio porte do LCR (HQLA bruto de 480; varejo 800 + 500, empresas 600, operacionais 200, financeiras 150; linhas não usadas 400; R$ mi).
   O balanço (2.610) é uma premissa ilustrativa; capital 260 e letras financeiras de 100 completam o funding. Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const FUND = [{nm:'Capital regulatório (PL)',sh:'Capital (PL)',v:260,a:1},{nm:'Letras financeiras ≥ 1 ano',sh:'LF ≥ 1 ano',v:100,a:1},
              {nm:'Varejo estável',sh:'Varejo estável',v:800,a:.95},{nm:'Varejo menos estável',sh:'Varejo menos estável',v:500,a:.90},
              {nm:'Empresas não operacionais',sh:'Empresas não operac.',v:600,a:.50},{nm:'Depósitos operacionais',sh:'Depósitos operacionais',v:200,a:.50},
              {nm:'Instituições financeiras < 6m',sh:'Inst. financeiras < 6m',v:150,a:0}];
const ATV = [{nm:'Caixa e reservas no BC',v:100,p:0},{nm:'Títulos públicos (nível 1)',v:260,p:.05},{nm:'Títulos nível 2A',v:80,p:.15},{nm:'Ativos nível 2B',v:40,p:.50},
             {nm:'Aplicações interfinanceiras < 6m',v:60,p:.15},{nm:'Crédito vencendo em < 1 ano',v:350,p:.50},{nm:'Imobiliário ≥ 1 ano (RW ≤ 35%)',v:300,p:.65},
             {nm:'Demais créditos ≥ 1 ano',v:1120,p:.85},{nm:'Imobilizado e outros ativos',v:300,p:1},{nm:'Linhas não usadas (fora do balanço)',v:400,p:.05,off:true}];
const AX = .50, PX = .85;            /* crescimento do crédito longo: financiado por captação curta de empresas (ASF 50%) ou por LF ≥ 1a (ASF 100%) */
function run(o) {
  o = Object.assign({x:0, a:AX}, o || {});
  const fu = FUND.map(x => Object.assign({}, x, {w:x.v * x.a})), av = ATV.map(x => Object.assign({}, x, {w:x.v * x.p}));
  const bal = fu.reduce((s, x) => s + x.v, 0), asf = fu.reduce((s, x) => s + x.w, 0) + o.x * o.a;
  const tot = av.filter(x => !x.off).reduce((s, x) => s + x.v, 0), rsf = av.reduce((s, x) => s + x.w, 0) + o.x * PX;
  return {fu, av, bal, tot, asf, rsf, nsfr:asf / rsf, exc:asf - rsf, offv:ATV[9].v};
}
const R = run();
const xstar = (R.asf - R.rsf) / (PX - AX), SH100 = (FUND[0].v + FUND[1].v) / R.asf;
const Rb = run({x:1000, a:AX}), Rc = run({x:1000, a:1});
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'nsfr', name:'NSFR', full:'Índice de financiamento estável líquido: funding estável disponível contra o requerido pelos ativos', year:2014,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Basel III: The Net Stable Funding Ratio (d295)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`O Banco tem R$ ${nf(R.asf,1)} mi de funding estável (ASF) para R$ ${nf(R.rsf,1)} requeridos pelos ativos (RSF): NSFR de ${pc(R.nsfr)}. Crédito longo com captação curta rompe 100% em +${nf(xstar,0)} mi; com LF de 2 anos, não.`,
  diaTitle:'ASF (captação × fator) ÷ RSF (ativo × fator) → NSFR ≥ 100% → crédito longo × funding',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,s,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s,n:s,hot:[s],size:10.5},o||{}));
    const L = (x,y,t,s,o)=>T(x,y,t,s,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,s,o)=>T(x,y,t,s,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1-2. funding e ASF ---------- */
    g += D.plate({x:18,y:18,w:464,h:262,label:'FUNDING ESTÁVEL DISPONÍVEL (ASF)',tw:tw('FUNDING ESTÁVEL DISPONÍVEL (ASF)'),s:0,n:0,hot:[0,1]});
    g += L(34,50,'captação e capital',0,{c:'tmb'}) + Rr(338,50,'saldo',0,{c:'tmb'}) + Rr(396,50,'fator',1,{c:'tmb'}) + Rr(466,50,'ASF',1,{c:'tmb'});
    g += ln(30,56,470,56,0);
    R.fu.forEach((x,i)=>{ const y = 76 + i * 24;
      g += L(34,y,x.sh,0,{c:'t1',size:10.5}) + Rr(338,y,nf(x.v,0),0) + Rr(396,y,nf(x.a*100,0)+'%',1,{c:'t2'}) + Rr(466,y,nf(x.w,1),1,{c:'tmb'});
      g += rc(34,y+5,x.v*.22,4,0,HUE[i<2?2:i<4?0:1],.8) + rc(34,y+5,x.w*.22,4,1,HUE[3],.9); });
    g += ln(30,236,470,236,1);
    g += L(34,252,'total',1,{c:'tmb'}) + Rr(338,252,nf(R.bal,0),0,{c:'tmb'}) + Rr(466,252,nf(R.asf,1),1,{c:'tmb'});
    g += L(34,272,'barra clara = saldo; escura = parte contada como estável (ASF)',1,{c:'t2',size:9.5});
    g += B(18,18,0) + D.edge([[100,280],[100,292]],{s:4,n:4,flow:false});
    /* ---------- 3-4. ativos e RSF ---------- */
    g += D.plate({x:498,y:18,w:444,h:262,label:'FUNDING ESTÁVEL REQUERIDO (RSF)',tw:tw('FUNDING ESTÁVEL REQUERIDO (RSF)'),s:2,n:2,hot:[2,3]});
    g += L(514,50,'ativo',2,{c:'tmb'}) + Rr(782,50,'saldo',2,{c:'tmb'}) + Rr(846,50,'fator',3,{c:'tmb'}) + Rr(926,50,'RSF',3,{c:'tmb'});
    g += ln(510,56,930,56,2);
    R.av.forEach((x,i)=>{ const y = 72 + i * 17.5;
      g += L(514,y,x.nm,2,{c:x.off?'t2':'t1'}) + Rr(782,y,nf(x.v,0),2) + Rr(846,y,nf(x.p*100,0)+'%',3,{c:'t2'}) + Rr(926,y,nf(x.w,1),3,{c:i>=5&&i<=7?'tmb':'tm'}); });
    g += ln(510,236,930,236,3);
    g += L(514,252,'total do balanço + fora do balanço',3,{c:'tmb'}) + Rr(782,252,nf(R.tot,0),2,{c:'tmb'}) + Rr(926,252,nf(R.rsf,1),3,{c:'tmb'});
    g += L(514,272,`balanço de ${nf(R.tot,0)} fecha com o funding; as linhas de ${nf(R.offv,0)} ficam fora`,3,{c:'t2',size:9.5});
    g += B(498,18,2) + D.edge([[560,280],[560,286],[300,286],[300,292]],{s:4,n:4,flow:false});
    /* ---------- 5. NSFR ---------- */
    g += D.plate({x:18,y:292,w:300,h:298,label:'NSFR · MÍNIMO DE 100%',tw:tw('NSFR · MÍNIMO DE 100%'),s:4,n:4,hot:[4]});
    const k = .095;
    g += L(34,334,'ASF',4,{c:'t1'}) + rc(70,325,R.asf*k,12,4,HUE[3],.9) + L(70+R.asf*k+5,334,nf(R.asf,1),4);
    g += L(34,358,'RSF',4,{c:'t1'}) + rc(70,349,R.rsf*k,12,4,HUE[4],.9) + L(70+R.rsf*k+5,358,nf(R.rsf,1),4);
    g += ln(70+R.rsf*k,318,70+R.rsf*k,368,4,'3 3','#222');
    g += L(34,392,'NSFR = ASF / RSF',4,{c:'t1'}) + Rr(302,392,pc(R.nsfr),4,{c:'tmb'});
    g += L(34,410,'excedente de funding estável',4,{c:'t1'}) + Rr(302,410,nf(R.exc,1),4,{c:'tmb'});
    g += L(34,428,`ASF com fator 100%: ${pc(SH100,0)}`,4,{c:'t1'}) + L(34,444,`RSF média: ${pc(R.rsf/R.tot)} do balanço`,4,{c:'t1'});
    g += L(34,462,'mínimo: ASF ≥ RSF (NSFR ≥ 100%)',4,{c:'t2',size:9.5});
    g += D.box({x:34,y:488,w:268,h:48,t:'NSFR '+pc(R.nsfr),sub:`cumpre o mínimo, folga de ${nf(R.exc,1)}`,s:4,n:4,badge:false,c:'gold',fs:15,fs2:10});
    g += L(34,562,'Balanço ilustrativo; Banco fictício, R$ milhões.',4,{c:'t2',size:9.5});
    g += B(18,292,4) + D.edge([[318,420],[330,420]],{s:5,n:5,flow:false});
    /* ---------- 6. crédito longo × funding ---------- */
    g += D.plate({x:330,y:292,w:612,h:210,label:'CRESCER CRÉDITO LONGO · QUAL FUNDING?',tw:tw('CRESCER CRÉDITO LONGO · QUAL FUNDING?'),s:5,n:5,hot:[5]});
    const sx = x => 408 + x * .25, sy = l => 470 - (l - .9) * 420;
    g += ln(400,470,660,470,5) + ln(400,sy(1),660,sy(1),5,'3 3','#6f7f90') + ln(400,334,400,470,5);
    [.9,1,1.1].forEach(l=>{ g += Rr(394,sy(l)+3,pc(l,0),5,{c:'t2',size:9}); });
    [0,250,500,750,1000].forEach(x=>{ g += T(sx(x),484,nf(x,0),5,{c:'t2',size:9}); });
    const pa = [], pb = []; for (let x = 0; x <= 1000; x += 50) { pa.push(`${sx(x).toFixed(1)},${sy(run({x,a:AX}).nsfr).toFixed(1)}`); pb.push(`${sx(x).toFixed(1)},${sy(run({x,a:1}).nsfr).toFixed(1)}`); }
    g += `<polyline points="${pa.join(' ')}" fill="none" stroke="${HUE[4]}" stroke-width="2.2" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += `<polyline points="${pb.join(' ')}" fill="none" stroke="${HUE[2]}" stroke-width="2.2" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += `<circle cx="${sx(0)}" cy="${sy(R.nsfr)}" r="4" fill="${HUE[3]}" ${D.dat({s:5,n:5,hot:[5]})}/>` + L(sx(0)+8,sy(R.nsfr)-7,'hoje '+pc(R.nsfr),5,{c:'tmb',size:9.5});
    g += `<circle cx="${sx(xstar)}" cy="${sy(1)}" r="4" fill="${HUE[4]}" ${D.dat({s:5,n:5,hot:[5]})}/>` + Rr(sx(xstar)-8,sy(1)+14,`100% em +${nf(xstar,0)}`,5,{c:'tmb',size:9.5});
    g += Rr(sx(1000)-2,sy(Rb.nsfr)+14,'captação curta '+pc(Rb.nsfr),5,{c:'t1',size:9.5}) + Rr(sx(1000)-2,sy(Rc.nsfr)-8,'LF 2 anos '+pc(Rc.nsfr),5,{c:'t1',size:9.5});
    g += L(408,326,'NSFR × novo crédito longo',5,{c:'t2',size:9.5}) + T(530,497,'crescimento do crédito ≥ 1 ano (R$ mi)',5,{c:'t2',size:9.5});
    g += L(676,342,'cada R$ 1 de crédito longo: RSF de 0,85',5,{c:'t1',size:10});
    g += L(676,362,'captação curta de empresas: ASF de 0,50',5,{c:'t1',size:10});
    g += L(676,382,'letra financeira de 2 anos: ASF de 1,00',5,{c:'t1',size:10});
    g += ln(676,396,930,396,5);
    g += L(676,414,`folga ${nf(R.exc,1)} ÷ 0,35 = ${nf(xstar,0)} mi`,5,{c:'tmb',size:10.5});
    g += L(676,434,'com LF de 2 anos: ASF 1,00 > RSF 0,85',5,{c:'t1',size:10});
    g += L(676,452,'e cada real novo soma 0,15 à folga',5,{c:'t1',size:10});
    g += L(676,478,'supõe funding novo e nenhum outro ativo',5,{c:'t2',size:9.5});
    g += B(330,292,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:330,y:514,w:612,h:76,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(346,544,'ASF  available stable funding: captação × fator de estabilidade',0,{c:'t2'}) + L(346,562,'RSF  required stable funding: ativo × fator de liquidez',0,{c:'t2'}) + L(346,579,'NSFR  net stable funding ratio, mínimo 100%',0,{c:'t2'});
    g += L(660,544,'Fatores do BCBS, tratados como ilustrativos.',0,{c:'t2',size:10}) + L(660,562,'Mesmo Banco do LCR; balanço e números ilustrativos.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Funding e capital', d:'$\\text{captação por prazo}$', cap:`O NSFR olha o ano à frente. O Banco financia R$ ${nf(R.bal,0)} mi com <b>capital (${nf(FUND[0].v,0)})</b>, <b>letras financeiras de mais de 1 ano (${nf(FUND[1].v,0)})</b>, depósitos de varejo (${nf(FUND[2].v+FUND[3].v,0)}) e de empresas, operacionais e instituições financeiras (${nf(FUND[4].v+FUND[5].v+FUND[6].v,0)}): os mesmos saldos do LCR.`,
      sym:[['B_j','saldo da captação ou do capital j'],['ASF','available stable funding']], ex:`\\sum B_j=${tx(FUND[0].v,0)}+${tx(FUND[1].v,0)}+${tx(FUND[2].v,0)}+${tx(FUND[3].v,0)}+${tx(FUND[4].v,0)}+${tx(FUND[5].v,0)}+${tx(FUND[6].v,0)}=${tx(R.bal,0)}`},
    {t:'Fatores ASF', d:'$ASF=\\sum B_j\\,a_j$', cap:`Cada fonte vale pela estabilidade: capital e prazos de 1 ano ou mais contam 100%; varejo estável 95%, menos estável 90%; empresas e depósitos operacionais 50%; instituições financeiras a menos de 6 meses, 0%. O <b>ASF é R$ ${nf(R.asf,1)} mi</b>, ${pc(R.asf/R.bal)} do funding.`,
      sym:[['a_j','fator ASF da fonte j (padrão BCBS, ilustrativo)']], ex:`ASF=${tx(FUND[0].w,0)}+${tx(FUND[1].w,0)}+${tx(FUND[2].w,0)}+${tx(FUND[3].w,0)}+${tx(FUND[4].w,0)}+${tx(FUND[5].w,0)}+0=${tx(R.asf,1)}`},
    {t:'Ativos do Banco', d:'$\\text{ativos por liquidez}$', cap:`Do lado do ativo, o NSFR mede quanto funding estável cada posição exige. Os R$ ${nf(R.tot,0)} mi de balanço têm ${nf(ATV[0].v+ATV[1].v+ATV[2].v+ATV[3].v,0)} de ativos líquidos do LCR, ${nf(ATV[4].v,0)} de interbancário, ${nf(ATV[5].v,0)} de crédito até 1 ano, ${nf(ATV[6].v+ATV[7].v,0)} de crédito longo e ${nf(ATV[8].v,0)} de outros ativos. Soma-se ainda o fora do balanço: ${nf(R.offv,0)} em linhas não usadas.`,
      sym:[['A_i','saldo do ativo i'],['RSF','required stable funding']], ex:`\\sum A_i=${ATV.filter(x=>!x.off).map(x=>tx(x.v,0)).join('+')}=${tx(R.tot,0)}`},
    {t:'Fatores RSF', d:'$RSF=\\sum A_i\\,p_i$', cap:`Quanto mais ilíquido o ativo, mais funding estável ele exige: caixa 0%, títulos públicos 5%, nível 2A 15%, 2B 50%, crédito até 1 ano 50%, imobiliário longo 65%, demais créditos longos 85%, outros 100% e linhas não usadas 5%. O <b>RSF é R$ ${nf(R.rsf,1)} mi</b>, o crédito longo pesa ${nf(R.av[6].w+R.av[7].w,1)}.`,
      sym:[['p_i','fator RSF do ativo i (padrão BCBS, ilustrativo)']], ex:`RSF=${R.av.map(x=>tx(x.w,1)).join('+')}=${tx(R.rsf,1)}`},
    {t:'NSFR', d:'$NSFR=ASF/RSF$', cap:`NSFR = ${nf(R.asf,1)} ÷ ${nf(R.rsf,1)} = <b>${pc(R.nsfr)}</b>, acima do mínimo de 100%. O Banco tem R$ ${nf(R.exc,1)} mi de funding estável além do requerido. Capital e letras longas, 100% estáveis, respondem por ${pc(SH100,0)} do ASF.`,
      sym:[['NSFR','net stable funding ratio (mínimo 100%)']], ex:`NSFR=\\dfrac{${tx(R.asf,1)}}{${tx(R.rsf,1)}}=${tx(R.nsfr*100,1)}\\%`, ms:5200},
    {t:'Crédito longo', d:'$NSFR(x)=\\dfrac{ASF+a\\,x}{RSF+0{,}85\\,x}$', cap:`Suponha crédito longo novo de x financiado por captação curta de empresas (a = 0,50): sobe 0,85 o RSF e só 0,50 o ASF. O NSFR chega a 100% em <b>x = ${nf(xstar,0)} mi</b>; em 1.000 cai para ${pc(Rb.nsfr)}. Financiado por LF de 2 anos (a = 1,00), sobe para ${pc(Rc.nsfr)}.`,
      sym:[['x','crédito longo novo (R$ mi)'],['a','fator ASF do funding novo: 0,50 ou 1,00']], ex:`x^*=\\dfrac{${tx(R.asf,1)}-${tx(R.rsf,1)}}{0{,}85-0{,}50}=${tx(xstar,0)}`, ms:5400}
  ],
  fm:[
    {n:1, hot:[0,1], tex:'ASF=\\sum_j B_j\\,a_j', lbl:'funding estável disponível: captação e capital × fator ASF'},
    {n:3, hot:[2,3], tex:'RSF=\\sum_i A_i\\,p_i', lbl:'funding estável requerido: ativos e fora do balanço × fator RSF'},
    {n:4, tex:'NSFR=\\dfrac{ASF}{RSF}\\ge 100\\%', lbl:'índice de financiamento estável líquido'},
    {n:5, tex:'NSFR(x)=\\dfrac{ASF+a\\,x}{RSF+0{,}85\\,x}', lbl:'crédito longo novo x com funding de fator a'},
    {n:5, tex:'x^{*}=\\dfrac{ASF-RSF}{0{,}85-a}', lbl:'crédito longo que leva o NSFR a 100% (só se a < 0,85)'}
  ],
  charts:[
    {name:'Captação: saldo × ASF', prov:'calc', note:`<b>Cálculo exato</b> do exemplo: saldo de cada fonte e o valor contado como estável (saldo × fator ASF). Os fatores (0% a 100%) seguem o padrão do BCBS e são tratados como <b>ilustrativos</b>. Instituições financeiras a menos de 6 meses somam ${nf(FUND[6].v,0)} e contribuem com 0 ao ASF.`,
      fn: api => DL.C.bars({cats:R.fu.map(x=>x.nm), series:[{name:'Saldo (R$ mi)', vals:R.fu.map(x=>x.v), col:'#b9c3ce'},{name:'ASF (R$ mi)', vals:R.fu.map(x=>x.w), col:DL.SER[3]}], dec:0, catHead:'Captação', xl:'R$ milhões', nx:4, labelAll:true, thick:11})(api)},
    {name:'NSFR × crédito longo', prov:'calc', note:`<b>Cálculo exato</b>: NSFR para crédito longo novo de 0 a 1.000 mi. Com captação curta de empresas (ASF 0,50), cruza 100% em +${nf(xstar,0)}; com LF de 2 anos (ASF 1,00), nunca cruza. Fatores <b>ilustrativos</b>; sem outros efeitos no balanço.`,
      fn: api => { const a = [], b = []; for (let x = 0; x <= 1000; x += 50) { a.push([x, run({x,a:AX}).nsfr * 100]); b.push([x, run({x,a:1}).nsfr * 100]); }
        return DL.C.lines({series:[{name:'captação curta de empresas (ASF 0,50)', pts:a, col:DL.SER[4], w:2.4},{name:'LF de 2 anos (ASF 1,00)', pts:b, col:DL.SER[2], w:2.4},{name:'mínimo 100%', pts:[[0,100],[1000,100]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:0, xmax:1000, ymin:90, ymax:120, xt:[0,250,500,750,1000], yt:[90,100,110,120], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'crédito longo novo (R$ mi)', yl:'NSFR',
          points:[{x:0, y:R.nsfr*100, col:DL.SER[3], label:'hoje '+pc(R.nsfr), dx:8, dy:-10},{x:xstar, y:100, col:DL.SER[4], label:'+'+nf(xstar,0), dx:8, dy:14}]})(api); }}
  ],
  cards:{
    oque:'Exige que o banco financie ativos e compromissos de longo prazo com fontes estáveis por pelo menos um ano. O índice compara o funding estável disponível (ASF) com o requerido (RSF) e deve ser de pelo menos 100%.',
    intuicao:'Se o crédito é longo, o dinheiro que o financia também tem de ficar. Depósito de varejo e letra de 2 anos servem; captação de curto prazo em empresas e bancos não.',
    quando:'Planejamento de funding e de crescimento da carteira, precificação de captação longa e divulgação regulatória. Mostra quanto crédito longo o banco aguenta com a captação que tem e quanto vale alongar o passivo.',
    limite:'Os fatores são administrativos e iguais para todos; o NSFR mede a estrutura do balanço em um dia, não o fluxo. No exemplo, os fatores são ilustrativos, o balanço é suposto e não há derivativos, garantias nem moedas distintas. Não substitui o LCR.',
    custo:'Alongar o funding custa spread: a letra de 2 anos paga mais que o depósito à vista. O cálculo é uma soma ponderada, mas exige classificar cada saldo por prazo residual e contraparte, o que é trabalho de dados.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2014). Basel III: The Net Stable Funding Ratio. d295. Bank for International Settlements.'}
  ],
  books:[['choudhry','Estrutura de funding, prazos e gestão de liquidez estrutural'],['bessis','Risco de liquidez e de funding do banco']]
});
})();
