/* DCF por FCFF, WACC e perpetuidade de Gordon — Miles & Ezzell (1980), JFQA (WACC com dívida rebalanceada a cada período).
   Exemplo bancário: o Banco financia a compra da Alvo S.A. (dívida sênior 350,0 + sub 150,0) e usa o EV como cobertura: LTV = dívida / EV.
   EBITDA 100 (+6 % a.a.), D&A 25, capex 20 % do EBITDA, ΔNWC 50 % de ΔEBITDA, IR 34 %. ρ = 6,0 % + 0,90 × 6,0 % = 11,4 %; L = 40 %; Kd = 9,0 %.
   WACC = ρ − L·t·Kd·(1+ρ)/(1+Kd) = 10,15 %; g = 3,0 %. EV = 813,6; LTV sênior 43,0 %. Tudo sai de run(); contas conferidas em Python. */
(function(){
const P = {E0:100, g:.06, da:25, capex:.20, nwc:.5, tax:.34, rf:.06, bu:.90, erp:.06, kd:.09, L:.40, gt:.03, S:350, B:150, cap:.50, dW:.01, dG:.01};
function run(o){
  o = Object.assign({}, P, o||{});
  const rho = o.rf+o.bu*o.erp, wacc = o.wacc!=null ? o.wacc : rho-o.L*o.tax*o.kd*(1+rho)/(1+o.kd), shield = rho-wacc;
  const rows = []; let prev = o.E0, sumPV = 0;
  for (let t=1;t<=5;t++){
    const e = o.E0*Math.pow(1+o.g,t), ebit = e-o.da, nopat = ebit*(1-o.tax), capex = o.capex*e, dn = o.nwc*(e-prev), fcff = nopat+o.da-capex-dn, df = 1/Math.pow(1+wacc,t), pv = fcff*df;
    rows.push({t,e,ebit,nopat,capex,dn,fcff,df,pv}); sumPV += pv; prev = e;
  }
  const f6 = rows[4].fcff*(1+o.gt), tv = f6/(wacc-o.gt), dfn = rows[4].df, pvtv = tv*dfn, EV = sumPV+pvtv;
  return {rho, wacc, shield, rows, sumPV, f6, tv, dfn, pvtv, EV, mult:EV/o.E0, shTV:pvtv/EV, EQ:EV-o.S-o.B, ltvS:o.S/EV, ltvT:(o.S+o.B)/EV, cov:EV/(o.S+o.B)};
}
const X = run(), W = X.wacc, R = X.rows;
const ST = run({wacc:W+P.dW, gt:P.gt-P.dG});
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const sg = (v,d=1)=>(v<0?'−':'+')+nf(Math.abs(v),d);
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const pc = (v,d=1)=>nf(v*100,d)+' %';
const ptx = (v,d=1)=>tx(v*100,d)+'\\%';

DL.model({
  id:'dcf', name:'DCF', full:'Fluxo de caixa descontado (FCFF), WACC e perpetuidade de Gordon, com o valor como cobertura da dívida', year:1980,
  authors:'James A. Miles & John R. Ezzell', venue:'Journal of Financial and Quantitative Analysis',
  fam:'ma', tipo:'val', apps:['credito','transacao'],
  summary:`Projeta o FCFF, desconta ao WACC e soma a perpetuidade para chegar ao EV de ${nf(X.EV)}; o banco compara a dívida a esse valor: LTV sênior de ${pc(X.ltvS)}, que passa a ${pc(ST.ltvS)} se o WACC sobe 1 p.p. e g cai 1 p.p.`,
  diaTitle:'Alvo S.A. · FCFF, WACC, perpetuidade, EV e LTV do financiamento de aquisição',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,s,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s,n,hot:[n],size:10.5},o||{}));
    const Tl = (x,y,t,s,n,o)=>T(x,y,t,s,n,Object.assign({a:'start'},o||{}));
    const ln = (x1,y1,x2,y2,s,n,o)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${(o&&o.col)||'#9aa7b5'}"${o&&o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s,n,hot:(o&&o.hot)||[]})}/>`;
    const seg = (x,y,w,h,s,n,fill,op,t,tc)=>`<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="3" fill="${fill}" fill-opacity="${op}" ${D.dat({s,n,hot:[n]})}/>` + (t?T(x+w/2,y+h/2+3.6,t,s,n,{c:'tmb',size:10,fill:tc||'#fff'}):'');
    let g = '';
    /* ---------- 1. FCFF ---------- */
    g += D.plate({x:18,y:30,w:560,h:250,label:'1 · FCFF PROJETADO · R$ MI',tw:200,s:0,n:0});
    const cx = i=>316+i*58;
    for (let i=0;i<5;i++) g += T(cx(i)+20,60,'ano '+(i+1),0,0,{c:'tmb',a:'end'});
    const rl = [
      ['EBITDA (+6 % a.a.)',r=>nf(r.e),0,false],['− D&A (25)',r=>nf(P.da),0,false],['EBIT',r=>nf(r.ebit),0,false],
      ['NOPAT = EBIT × (1 − 34 %)',r=>nf(r.nopat),0,false],['+ D&A',r=>nf(P.da),0,false],['− Capex (20 % do EBITDA)',r=>nf(r.capex),0,false],
      ['− ΔNWC (50 % de ΔEBITDA)',r=>nf(r.dn),0,false],['FCFF',r=>nf(r.fcff),0,true]
    ];
    rl.forEach(([t,fn,n,bold],i)=>{
      const y = 84+i*22;
      if (i===7) g += `<rect x="26" y="${y-15}" width="544" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      if (i===3 || i===7) g += ln(30,y-15,570,y-15,0,0);
      g += Tl(34,y,t,0,n,{c:bold?'t1':'tm',size:11,hot:[0]});
      R.forEach((r,j)=>{ g += T(cx(j)+20,y,fn(r),0,n,{a:'end',c:bold?'tmb':'tm',size:11,hot:[0]}); });
    });
    g += Tl(34,268,'FCFF = EBIT (1 − t) + D&A − capex − ΔNWC  ·  fluxo livre para credores e acionistas',0,0,{c:'t2',size:10});
    g += B(18,30,0);
    /* ---------- 2. WACC ---------- */
    g += D.edge([[578,155],[598,155]],{s:1,n:1,flow:false});
    g += D.plate({x:598,y:30,w:344,h:250,label:'2 · CUSTO DE CAPITAL · WACC',tw:226,s:1,n:1});
    g += D.plate({x:612,y:50,w:316,h:90,label:'CAPM sem dívida · ρ',tw:150,s:1,n:1,dash:true,rx:8});
    g += Tl(624,78,'ρ = Rf + β sem dívida × ERP',1,1,{size:10.5}) + Tl(624,95,`ρ = 6,0 % + 0,90 × 6,0 % = ${pc(X.rho)}`,1,1,{c:'tmb',size:10.5}) + Tl(624,113,'Rf: taxa livre de risco · ERP: prêmio de mercado',1,1,{c:'t2',size:10}) + Tl(624,128,'ρ: retorno exigido se a empresa não tivesse dívida',1,1,{c:'t2',size:10});
    [['L = D/V','40 %'],['t (IR)','34 %'],['Kd','9,0 %']].forEach(([a,b],i)=>{ g += D.box({x:612+i*108,y:152,w:100,h:36,t:b,sub:a,s:1,n:1,badge:false,fs:13,fs2:10,rx:6}); });
    g += Tl(612,212,'WACC = ρ − L · t · Kd · (1+ρ) / (1+Kd)',1,1,{size:10.5}) + Tl(612,230,`= ${nf(X.rho*100,2)} % − ${nf(X.shield*100,2)} % = ${nf(W*100,2)} %`,1,1,{c:'tmb',size:11});
    g += Tl(612,250,'dívida rebalanceada a cada ano (Miles–Ezzell):',1,1,{c:'t2',size:10}) + Tl(612,264,'benefício fiscal a Kd no 1º ano e a ρ depois',1,1,{c:'t2',size:10});
    g += B(598,30,1);
    /* ---------- 3. valor presente e perpetuidade ---------- */
    g += D.edge([[300,280],[300,300]],{s:2,n:2,dash:true,flow:false});
    g += D.plate({x:18,y:300,w:560,h:200,label:'3 · VALOR PRESENTE E PERPETUIDADE',tw:290,s:2,n:2});
    const c2 = i=>150+i*54;
    for (let i=0;i<5;i++) g += T(c2(i),326,'ano '+(i+1),2,2,{c:'tmb'});
    g += Tl(34,350,`fator 1/(1+${nf(W*100,2)} %)ᵗ`,2,2,{c:'t2',size:10}) + Tl(34,372,'VP do FCFF',2,2,{c:'t1',size:10.5});
    R.forEach((r,i)=>{ g += T(c2(i),350,nf(r.df,3),2,2) + T(c2(i),372,nf(r.pv),2,2,{c:'tmb'}); });
    g += ln(30,380,382,380,2,2);
    g += Tl(34,394,`soma dos 5 anos = ${nf(X.sumPV)}`,2,2,{c:'tmb',size:10.5});
    g += D.plate({x:394,y:314,w:172,h:112,label:'perpetuidade',tw:104,s:3,n:3,dash:true,rx:8});
    [`FCFF₆ = ${nf(R[4].fcff)} × 1,03 = ${nf(X.f6)}`,'TV = FCFF₆ / (WACC − g)',`= ${nf(X.f6)} / ${nf((W-P.gt)*100,2)} % = ${nf(X.tv)}`,`fator ano 5 = ${nf(X.dfn,3)}`,`VP(TV) = ${nf(X.pvtv)}`].forEach((t,i)=>{ g += Tl(404,342+i*17,t,3,3,{c:i==4?'tmb':'tm',size:10}); });
    const bx = 34, bw = 532, wA = bw*X.sumPV/X.EV;
    g += seg(bx,436,wA,26,4,4,'#9aa7b5',.8,`VP 5 anos ${nf(X.sumPV)}`,'#15202c') + seg(bx+wA,436,bw-wA,26,4,4,'var(--bc)',.85,`VP da perpetuidade ${nf(X.pvtv)} · ${pc(X.shTV,0)} do EV`);
    g += Tl(34,484,`EV = ${nf(X.sumPV)} + ${nf(X.pvtv)} = ${nf(X.EV)}  ·  ${nf(X.mult,2)}× o EBITDA de 100`,4,4,{c:'tmb',size:10.5});
    g += B(18,300,2);
    /* ---------- 4. cobertura da dívida ---------- */
    g += D.edge([[578,400],[598,400]],{s:5,n:5,flow:false});
    g += D.plate({x:598,y:300,w:344,h:200,label:'4 · COBERTURA DA DÍVIDA · LTV',tw:226,s:5,n:5});
    const dx = 612, dw = 316, kS = dw/X.EV;
    g += seg(dx,322,P.S*kS,34,5,5,'var(--bc)',.85,'sênior 350,0') + seg(dx+P.S*kS,322,P.B*kS,34,5,5,'var(--bc)',.45,'sub 150') + seg(dx+(P.S+P.B)*kS,322,X.EQ*kS,34,5,5,'#9aa7b5',.5,`colchão ${nf(X.EQ)}`,'#15202c');
    g += T(dx+dw/2,370,`EV ${nf(X.EV)} (barra inteira)`,5,5,{c:'t2',size:10,hot:[]});
    g += Tl(612,390,`LTV sênior = 350 / ${nf(X.EV)} = ${pc(X.ltvS)}`,5,5,{c:'tmb',size:10.5}) + Tl(612,406,`LTV total = 500 / ${nf(X.EV)} = ${pc(X.ltvT)}`,5,5,{size:10.5}) + Tl(612,422,`cobertura EV / dívida total = ${nf(X.cov,2)}×`,5,5,{size:10.5});
    g += D.plate({x:612,y:436,w:316,h:56,label:'estresse',tw:76,s:6,n:6,dash:true,rx:8});
    g += Tl(622,462,`WACC +1 p.p. e g −1 p.p.: EV ${nf(ST.EV)}`,6,6,{size:10.5}) + Tl(622,480,`LTV sênior ${pc(ST.ltvS)} > teto de ${pc(P.cap,0)}`,6,6,{c:'tmb',size:10.5});
    g += B(598,300,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:18,y:514,w:924,h:62,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="40" y="532" width="14" height="9" rx="2" fill="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(60,540,'parcela de valor sem a perpetuidade / colchão de equity',0,0,{c:'t2',size:10,hot:[]});
    g += `<rect x="400" y="532" width="14" height="9" rx="2" fill="${DL.hue(4)}" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(420,540,'efeito do passo (cor = número do passo)',0,0,{c:'t2',size:10,hot:[]});
    g += Tl(40,562,'EV = Σ FCFFₜ / (1+WACC)ᵗ + [FCFF₆ / (WACC − g)] / (1+WACC)⁵      LTV = dívida / EV',0,0,{c:'t2',size:10,hot:[]});
    return g;
  },
  steps:[
    {t:'FCFF projetado', d:'$FCFF=EBIT(1-t)+D\\&A-\\ldots$', cap:`O <b>fluxo de caixa livre da firma</b> (FCFF) é o caixa disponível para <b>todos</b> os financiadores, antes de juros. Para a Alvo S.A. (EBITDA de R$ 100 mi, +6 % a.a.), do EBITDA tiram-se D&amp;A, imposto sobre o EBIT, capex e capital de giro: o FCFF vai de <b>R$ ${nf(R[0].fcff)} mi</b> no ano 1 a <b>${nf(R[4].fcff)}</b> no ano 5.`,
      sym:[['EBIT','EBITDA menos D&A'],['t','alíquota de imposto (34 %)'],['\\Delta NWC','variação do capital de giro'],['FCFF','fluxo livre antes do serviço da dívida']], ex:`FCFF_1=(106-25)(1-0{,}34)+25-21{,}2-3{,}0=${tx(R[0].fcff,2)}`},
    {t:'Custo de capital', d:'$WACC=\\rho-L\\,t\\,K_d\\tfrac{1+\\rho}{1+K_d}$', cap:`Os fluxos são descontados ao <b>WACC</b>. Miles e Ezzell (1980) mostram que, com a dívida <b>rebalanceada a cada ano</b> para manter D/V = 40 %, o benefício fiscal é descontado a Kd no primeiro ano e a ρ depois. Com ρ = ${pc(X.rho)} (CAPM sem dívida) e Kd = 9,0 %, o <b>WACC fica em ${nf(W*100,2)} %</b>: a dívida barateia o capital em ${nf(X.shield*100,2)} ponto percentual.`,
      sym:[['\\rho','custo de capital sem dívida (CAPM)'],['L','participação da dívida no valor (D/V)'],['K_d','custo da dívida antes do imposto'],['t','alíquota de imposto']], ex:`WACC=${ptx(X.rho,2)}-0{,}40\\cdot0{,}34\\cdot9{,}0\\%\\cdot\\tfrac{1{,}114}{1{,}09}=${ptx(W,2)}`},
    {t:'Valor presente', d:'$VP_t=FCFF_t/(1+WACC)^t$', cap:`Cada FCFF é trazido a valor presente pelo fator 1/(1 + ${nf(W*100,2)} %)ᵗ: de ${nf(R[0].df,3)} no ano 1 a ${nf(R[4].df,3)} no ano 5. Os cinco valores presentes somam <b>R$ ${nf(X.sumPV)} mi</b>, só <b>${pc(1-X.shTV,0)}</b> do valor final: o horizonte explícito é curto diante da vida da empresa, e o resto depende da perpetuidade.`,
      sym:[['VP_t','valor presente do FCFF do ano t'],['1/(1+WACC)^t','fator de desconto']], ex:`VP_1=\\dfrac{${tx(R[0].fcff,2)}}{${tx(1+W,4)}}=${tx(R[0].pv,2)};\\;\\;\\sum VP_t=${tx(X.sumPV)}`},
    {t:'Perpetuidade', d:'$TV=\\dfrac{FCFF_{6}}{WACC-g}$', cap:`Depois do ano 5, a empresa segue gerando caixa. O <b>valor terminal de Gordon</b> supõe FCFF crescendo a <b>g = 3,0 %</b> para sempre: TV = ${nf(X.f6)} / (${nf(W*100,2)} % − 3,0 %) = <b>R$ ${nf(X.tv)} mi</b> no ano 5, ou <b>R$ ${nf(X.pvtv)} mi</b> em valor presente. Como WACC − g é só ${nf((W-P.gt)*100,2)} pontos percentuais, o resultado é muito sensível a ambos.`,
      sym:[['g','crescimento perpétuo do FCFF (3,0 %)'],['FCFF_6','FCFF do ano 5 × (1 + g)'],['TV','valor terminal no ano 5']], ex:`TV=\\dfrac{${tx(X.f6)}}{${ptx(W-P.gt,2)}}=${tx(X.tv)};\\;\\;VP(TV)=${tx(X.tv)}\\times${tx(X.dfn,3)}=${tx(X.pvtv)}`},
    {t:'Valor da empresa', d:'$EV=\\sum VP_t+VP(TV)$', cap:`O <b>valor da empresa</b> (EV, enterprise value) é a soma: ${nf(X.sumPV)} + ${nf(X.pvtv)} = <b>R$ ${nf(X.EV)} mi</b>, ou <b>${nf(X.mult,2)}×</b> o EBITDA de 100. A perpetuidade responde por <b>${pc(X.shTV,0)}</b> do valor. Isso é normal em DCF, mas é também onde mora o risco: três quartos do EV dependem de premissas sobre depois do ano 5.`,
      sym:[['EV','valor da firma (dívida + equity)'],['VP(TV)','valor presente da perpetuidade']], ex:`EV=${tx(X.sumPV)}+${tx(X.pvtv)}=${tx(X.EV)};\\;\\;\\dfrac{VP(TV)}{EV}=${ptx(X.shTV,0)}`, ms:5000},
    {t:'Cobertura da dívida', d:'$LTV=D/EV$', cap:`O Banco financia a aquisição com <b>R$ 350 mi de dívida sênior</b>; a sub soma 150. O EV é a garantia econômica: <b>LTV sênior = 350 / ${nf(X.EV)} = ${pc(X.ltvS)}</b>, LTV total de ${pc(X.ltvT)} e cobertura de ${nf(X.cov,2)}× a dívida total. Há um colchão de equity de R$ ${nf(X.EQ)} mi que absorve a perda de valor antes de a dívida sênior ser tocada. A política do exemplo é de LTV sênior máximo de ${pc(P.cap,0)}.`,
      sym:[['LTV','loan-to-value: dívida / EV'],['S,\\;B','dívidas sênior e subordinada']], ex:`LTV_S=\\dfrac{350}{${tx(X.EV)}}=${ptx(X.ltvS)};\\;\\;\\dfrac{EV}{500}=${tx(X.cov,2)}\\times`},
    {t:'Estresse do valor', d:'$EV(WACC+1,\\;g-1)$', cap:`Com WACC <b>1 ponto percentual maior</b> (${nf((W+P.dW)*100,2)} %) e g <b>1 ponto menor</b> (2,0 %), o EV cai para <b>R$ ${nf(ST.EV)} mi</b> (${sg((ST.EV/X.EV-1)*100,0)} %) e o <b>LTV sênior vai a ${pc(ST.ltvS)}</b>, acima do teto de ${pc(P.cap,0)}. Uma mudança modesta nas premissas consome o colchão: o banco deve fixar o LTV com o EV estressado, não com o caso base.`,
      sym:[['\\Delta WACC','+1 p.p.'],['\\Delta g','−1 p.p.'],['\\text{teto}','LTV sênior máximo de 50 %']], ex:`EV^{est}=${tx(ST.EV)};\\;\\;LTV_S^{est}=\\dfrac{350}{${tx(ST.EV)}}=${ptx(ST.ltvS)}>50\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'FCFF_t=EBIT_t\\,(1-t)+D\\&A_t-Capex_t-\\Delta NWC_t', lbl:'fluxo livre da firma, antes do serviço da dívida'},
    {n:1, tex:'\\rho=r_f+\\beta_u\\,ERP', lbl:'custo de capital sem dívida (CAPM)'},
    {n:1, tex:'WACC=\\rho-L\\,t\\,K_d\\,\\dfrac{1+\\rho}{1+K_d}', lbl:'WACC com dívida rebalanceada (Miles–Ezzell)'},
    {n:2, tex:'VP_t=\\dfrac{FCFF_t}{(1+WACC)^t}', lbl:'valor presente de cada fluxo explícito'},
    {n:3, tex:'TV_5=\\dfrac{FCFF_5\\,(1+g)}{WACC-g}', lbl:'valor terminal de Gordon, no ano 5'},
    {n:3, tex:'VP(TV)=\\dfrac{TV_5}{(1+WACC)^5}', lbl:'perpetuidade em valor presente'},
    {n:4, tex:'EV=\\sum_{t=1}^{5}VP_t+VP(TV)', lbl:'valor da empresa', hot:[2,3,4]},
    {n:5, tex:'LTV=\\dfrac{D}{EV},\\qquad Cobertura=\\dfrac{EV}{D}', lbl:'cobertura da dívida pelo valor da empresa'},
    {n:6, tex:'LTV^{est}=\\dfrac{D}{EV(WACC+\\Delta W,\\;g-\\Delta g)}', lbl:'LTV com o valor estressado', hot:[5,6]}
  ],
  charts:[
    {name:'Do FCFF ao EV', prov:'calc', note:`<b>Cálculo exato</b> sobre a Alvo S.A. (R$ mi, empresa fictícia): os cinco valores presentes do FCFF a ${nf(W*100,2)} % somam ${nf(X.sumPV)} e a perpetuidade de Gordon (g = 3,0 %) soma ${nf(X.pvtv)} em valor presente, para um EV de ${nf(X.EV)}. A coluna laranja, a perpetuidade, é ${pc(X.shTV,0)} do valor. Premissas ilustrativas (crescimento, margens, ρ, Kd, estrutura de capital). Passe o mouse nas colunas.`,
      fn: api => {
        const {ctx} = api;
        const it = [...R.map((r,i)=>({l:['VP',`ano ${i+1}`],v:r.pv,nm:`VP do FCFF do ano ${i+1}`})),{l:['VP da','perpetuidade'],v:X.pvtv,nm:'VP do valor terminal (Gordon)',tv:1},{l:['EV','total'],v:X.EV,nm:'Valor da empresa (EV)',tot:1}];
        let acc = 0; it.forEach(x=>{ x.a = x.tot?0:acc; x.b = x.tot?x.v:acc+x.v; if (!x.tot) acc += x.v; });
        api.legend([{name:'VP do FCFF explícito',col:DL.SER[2]},{name:'VP da perpetuidade',col:DL.SER[1]},{name:'EV',col:DL.SER[0]}]);
        api.table(['Etapa','R$ mi','Acumulado'], it.map(x=>[x.nm, nf(x.v), nf(x.b)]));
        const F = api.frame({l:46, r:14, t:16, b:50, xmin:0, xmax:7, ymin:0, ymax:900, xticks:false, yt:[0,200,400,600,800], yf:v=>String(v), yl:'R$ mi'});
        const band = (F.x1-F.x0)/7, bw = Math.min(54, band*.64), t0 = api.now(); let hv = -1; const geo = [];
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000;
          api.clear(); F.draw(); geo.length = 0;
          it.forEach((x,i)=>{
            const p = api.ease((u-i*.35)/.8), cxp = F.x0+band*i+band/2, bx = cxp-bw/2, col = x.tot?DL.SER[0]:x.tv?DL.SER[1]:DL.SER[2];
            const e = x.a+(x.b-x.a)*p, top = Math.max(x.a,e), bot = Math.min(x.a,e);
            ctx.globalAlpha = hv>=0&&hv!==i ? .45 : 1; ctx.fillStyle = col; ctx.fillRect(bx, F.Y(top), bw, Math.max(.5,F.Y(bot)-F.Y(top))); ctx.globalAlpha = 1;
            geo.push({i,x:bx,w:bw});
            if (p>.6) api.text(nf(x.v), cxp, F.Y(x.b)-6, {size:11, col:DL.TOK.t1, weight:700, align:'center'});
            api.text(x.l[0], cxp, F.y1+15, {size:10.5, col:DL.TOK.t1, weight:600, align:'center'}); api.text(x.l[1], cxp, F.y1+28, {size:10.5, col:DL.TOK.t2, align:'center'});
            if (i<6 && p>.9){ ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(bx+bw, F.Y(x.b)); ctx.lineTo(bx+band, F.Y(x.b)); ctx.stroke(); ctx.restore(); }
          });
          return u < 4.2 || hv>=0;
        }
        api.loop(draw);
        api.hover((x,y)=>{ if (x==null){ hv = -1; api.untip(); draw(); return; }
          const g = geo.find(g=>x>=g.x&&x<=g.x+g.w); hv = g?g.i:-1; draw();
          if (g){ const z = it[g.i]; api.tip(`<b>${z.nm}</b><br>${nf(z.v)} R$ mi<br>acumulado: ${nf(z.b)}${z.tot?'':`<br>${nf(z.v/X.EV*100,1)} % do EV`}`, x, y); } else api.untip(); });
        return {};
      }},
    {name:'LTV × WACC e g', prov:'calc', note:`<b>Cálculo exato</b>: LTV sênior (dívida de 350 sobre o EV) para o WACC (linhas, de −1,0 a +1,0 ponto percentual em torno de ${nf(W*100,2)} %) e o crescimento perpétuo g (colunas). O caso base (WACC ${nf(W*100,2)} %, g 3,0 %) dá ${pc(X.ltvS)}. Valores acima do teto de ${pc(P.cap,0)} aparecem nos cantos de WACC alto e g baixo. Mesmo FCFF em todas as células; só o desconto e a perpetuidade mudam.`,
      fn: api => {
        const dw = [-.01,-.005,0,.005,.01], gs = [.02,.025,.03,.035,.04];
        const vals = dw.map(d=>gs.map(g=>run({wacc:W+d, gt:g}).ltvS*100));
        return DL.C.heat({rows:dw.map(d=>'WACC '+nf((W+d)*100,2)+' %'), cols:gs.map(g=>'g '+nf(g*100,1)+' %'), vals, fmt:v=>nf(v,1)+'%', nums:true, vl:'LTV sênior', col:DL.SER[0], max:60})(api);
      }}
  ],
  cards:{
    oque:'Método de <b>avaliação por fluxo de caixa descontado</b>: projeta o FCFF, desconta ao WACC e soma uma perpetuidade de Gordon. O banco usa o EV resultante como <b>cobertura</b> da dívida de uma aquisição, no indicador LTV (loan-to-value).',
    intuicao:'O valor de uma empresa é o caixa que ela vai gerar, trazido a hoje. A dívida é quanto desse valor o banco empresta: quanto menor o LTV, maior a folga.',
    quando:'Crédito a aquisições e project finance, avaliação de tomador e de garantia, fairness opinions, definição de preço em M&A e acompanhamento de LTV. Também para testar o quanto o preço pago depende de premissas de longo prazo.',
    limite:'O valor terminal responde por cerca de três quartos do EV e depende de WACC − g, uma diferença pequena. O WACC de Miles–Ezzell supõe dívida rebalanceada a cada ano; com dívida fixa, o resultado muda. O FCFF terminal aqui é o do ano 5 × (1 + g), sem normalizar capex e D&A. Projeção de cinco anos com premissas únicas.',
    custo:'Esforço baixo de cálculo, alto de premissas: plano de negócios, estrutura de capital alvo, prêmio de risco, beta e taxa de crescimento de longo prazo. Convém sempre mostrar a sensibilidade ao WACC e a g, não um único EV.'
  },
  refs:[
    {k:'paper', t:'Miles, J. A.; Ezzell, J. R. (1980). The Weighted Average Cost of Capital, Perfect Capital Markets, and Project Life: A Clarification. Journal of Financial and Quantitative Analysis, 15(3), 719–730.'},
    {k:'read', t:'Koller, T.; Goedhart, M.; Wessels, D. (2020). Valuation: Measuring and Managing the Value of Companies (7th ed.). Wiley.'}
  ],
  books:[['koller','FCFF, WACC e valor terminal: o método central do DCF'],['damodaran','Taxas de desconto, crescimento e valor terminal em valuation'],['rosenbaum','DCF e múltiplos em transações de M&A e financiamento de aquisições']]
});
})();
