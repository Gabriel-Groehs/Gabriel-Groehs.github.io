/* Unit economics de um cliente de cartão e conta digital — Alexander (2018), Financial Planning & Analysis and Performance Management, Wiley;
   perda esperada em Bessis (2015), Risk Management in Banking.
   Exemplo bancário (Cooperativa): por cliente ativo, saldo financiado B 1.500, taxa 48 % a.a., funding 12 %, interchange líquida 90,
   PD 18 %, LGD 75 %, custo de servir 100 (R$ por ano); churn 20 % a.a. (5 anos), desconto 15 % a.a., CAC 450.
   Margem anual m = 1.500 × (48 % − 12 %) + 90 − 1.500 × 18 % × 75 % − 100 = 327,5. LTV = Σ m·Sₜ/(1+d)ᵗ. Tudo sai de run(). */
(function(){
const P = {B:1500, r:.48, f:.12, ic:90, pd:.18, lgd:.75, sv:100, q:.20, d:.15, T:5, cac:450};
function ltvOf(o){
  o = Object.assign({}, P, o||{});
  const nii = o.B*(o.r-o.f), el = o.pd*o.lgd, pdd = o.B*el, m = nii+o.ic-pdd-o.sv;
  const S = [], w = [], fd = [], vp = [], cumM = [0], cumV = [0];
  let ltv = 0;
  for (let t=1;t<=o.T;t++){ const s = Math.pow(1-o.q,t-1), df = 1/Math.pow(1+o.d,t); S.push(s); w.push(m*s); fd.push(df); vp.push(m*s*df); ltv += m*s*df; cumM.push(cumM[t-1]+m*s); cumV.push(cumV[t-1]+m*s*df); }
  return {nii, el, pdd, m, S, w, fd, vp, ltv, cumM, cumV, A:S.reduce((a,s,i)=>a+s*fd[i],0), rec:o.B*o.r, fund:o.B*o.f};
}
function cross(cum, y){ for (let t=1;t<cum.length;t++) if (cum[t]>=y){ return (t-1+(y-cum[t-1])/(cum[t]-cum[t-1]))*12; } return null; }
const X = ltvOf();
X.m0 = X.nii+P.ic-P.sv;                        /* margem antes do custo de crédito */
X.ratio = X.ltv/P.cac; X.net = X.ltv-P.cac;
X.pb = cross(X.cumM, P.cac); X.pbd = cross(X.cumV, P.cac);
X.pdBE = (X.m0-P.cac/X.A)/(P.B*P.lgd); X.pd0 = X.m0/(P.B*P.lgd);
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const sg = (v,d=1)=>(v<0?'−':'+')+nf(Math.abs(v),d);
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const sx = (v,d=1)=>(v<0?'-':'+')+tx(Math.abs(v),d);
const pcn = (v,d=1)=>nf(v*100,d)+' %';
const WF = [['Receita','fin.',0,X.rec,'tot',1],['Funding','',X.rec,X.nii,1,1],['NII','',0,X.nii,'tot',1],['Interch.','',X.nii,X.nii+P.ic,1,1],['PDD','',X.nii+P.ic,X.nii+P.ic-X.pdd,2,2],['Servir','',X.nii+P.ic-X.pdd,X.m,2,2],['Margem','anual',0,X.m,'tot',2]];

DL.model({
  id:'unit_econ', name:'Unit economics', full:'Unit economics de um cliente de cartão e conta digital: margem, retenção, LTV, CAC e payback', year:2018,
  authors:'Jack Alexander', venue:'Financial Planning & Analysis and Performance Management (Wiley)',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`Mede o valor de um cliente: margem após funding e perda esperada, retenção e desconto dão o LTV de ${nf(X.ltv,0)} contra um CAC de ${nf(P.cac,0)}; com PD acima de ${nf(X.pdBE*100,0)} % o cliente deixa de pagar o custo de aquisição.`,
  diaTitle:'cliente de cartão e conta digital · margem por ano, retenção, LTV, CAC e payback',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,s,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s,n,hot:[n],size:10.5},o||{}));
    const Tl = (x,y,t,s,n,o)=>T(x,y,t,s,n,Object.assign({a:'start'},o||{}));
    const Tr = (x,y,t,s,n,o)=>T(x,y,t,s,n,Object.assign({a:'end'},o||{}));
    const ln = (x1,y1,x2,y2,s,n,o)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${(o&&o.col)||'#9aa7b5'}"${o&&o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s,n,hot:(o&&o.hot)||[]})}/>`;
    let g = '';
    /* ---------- 1. margem anual do cliente (cascata) ---------- */
    g += D.plate({x:18,y:30,w:400,h:272,label:'1 · MARGEM ANUAL DE UM CLIENTE ATIVO',tw:292,s:0,n:0});
    const k = .18, by = 250, x0 = 34, pt = 54, bw = 38, Y = v=>by-v*k;
    g += ln(28,by,410,by,0,0);
    WF.forEach(([l1,l2,a,b,n,s],i)=>{
      const x = x0+i*pt, top = Math.max(a,b), hh = Math.abs(b-a)*k, tot = n==='tot', nn = tot ? s : n;
      g += `<rect class="gr" x="${x}" y="${Y(top).toFixed(1)}" width="${bw}" height="${Math.max(1.5,hh).toFixed(1)}" rx="2" fill="${tot?'#9aa7b5':'var(--bc)'}" fill-opacity="${tot?.8:.85}" ${D.dat({s:0,n:nn,hot:[nn]})}/>`;
      g += T(x+bw/2,(Y(top)-5).toFixed(1),tot?nf(b):sg(b-a),0,nn,{c:'tmb',size:10}) + T(x+bw/2,264,l1,0,nn,{size:9.5}) + (l2?T(x+bw/2,276,l2,0,nn,{c:'t2',size:9.5}):'');
      if (i<6) g += `<line x1="${x+bw}" y1="${Y(b).toFixed(1)}" x2="${x+pt}" y2="${Y(b).toFixed(1)}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:0,n:nn,hot:[]})}/>`;
    });
    g += Tl(34,294,'R$ por cliente por ano · B 1.500 · taxa 48 % · funding 12 %',0,0,{c:'t2',size:10});
    g += D.plate({x:226,y:48,w:184,h:66,label:'custo de crédito',tw:120,s:2,n:2,dash:true,rx:8});
    g += Tl(236,76,`EL = ${pcn(P.pd,0)} × ${pcn(P.lgd,0)} = ${pcn(X.el)}`,2,2,{size:10}) + Tl(236,93,`PDD = 1.500 × ${pcn(X.el)} = ${nf(X.pdd)}`,2,2,{size:10,c:'tmb'});
    g += B(18,30,0);
    /* ---------- 2. retenção e valor presente ---------- */
    g += D.edge([[418,166],[438,166]],{s:3,n:3,flow:false});
    g += D.plate({x:438,y:30,w:504,h:272,label:'2 · RETENÇÃO E VALOR PRESENTE · 5 ANOS',tw:306,s:3,n:3});
    const cx = i=>646+i*60;
    for (let i=0;i<5;i++) g += T(cx(i),60,'ano '+(i+1),3,3,{c:'tmb'});
    const rl = [['Sobrevivência Sₜ',88,3],['Margem esperada m · Sₜ',112,3],['Fator 1/(1+d)ᵗ, d = 15 %',140,4],['Valor presente',164,4]];
    rl.forEach(([t,y,n])=>{ g += Tl(454,y,t,n,n,{c:y==164?'t1':'t2',size:10.5}); });
    g += ln(450,126,930,126,4,4);
    for (let i=0;i<5;i++){
      g += T(cx(i),88,pcn(X.S[i],0),3,3) + T(cx(i),112,nf(X.w[i]),3,3) + T(cx(i),140,nf(X.fd[i],3),4,4) + T(cx(i),164,nf(X.vp[i]),4,4,{c:'tmb'});
      const h = X.vp[i]*.22; g += `<rect class="gr" x="${cx(i)-20}" y="${(264-h).toFixed(1)}" width="40" height="${h.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    }
    g += ln(454,264,930,264,4,4);
    g += Tl(454,190,'valor presente por ano, R$',4,4,{c:'t2',size:10});
    g += D.box({x:690,y:274,w:240,h:22,t:`LTV = Σ VP = ${nf(X.ltv)}`,s:4,n:4,c:'gold',badge:false,fs:12,rx:6});
    g += Tl(454,290,`churn ${pcn(P.q,0)} a.a. · desconto ${pcn(P.d,0)} a.a.`,3,3,{c:'t2',size:10});
    g += B(438,30,3);
    /* ---------- 3. CAC e payback ---------- */
    g += D.edge([[218,302],[218,322]],{s:5,n:5,dash:true,flow:false});
    g += D.plate({x:18,y:322,w:400,h:200,label:'3 · CAC E PAYBACK',tw:150,s:5,n:5});
    const cx0 = 52, cx1 = 396, cb = 472, ky = .1, MX = m=>cx0+m/60*(cx1-cx0), MY = v=>cb-v*ky;
    g += ln(cx0,cb,cx1,cb,5,5) + ln(cx0,cb-110,cx0,cb,5,5);
    [0,12,24,36,48,60].forEach(m=>{ g += T(MX(m),486,String(m),5,5,{c:'t2',size:10,hot:[]}); });
    g += Tl(cx0+4,352,'R$ por cliente adquirido · meses',5,5,{c:'t2',size:10,hot:[]});
    g += D.curve('M'+X.cumM.map((v,i)=>`${MX(i*12).toFixed(1)} ${MY(v).toFixed(1)}`).join(' L'),{s:5,n:5,hot:[5],col:'#7b8794',w:2});
    g += D.curve('M'+X.cumV.map((v,i)=>`${MX(i*12).toFixed(1)} ${MY(v).toFixed(1)}`).join(' L'),{s:5,n:5,hot:[5],col:DL.hue(5),w:2.4});
    g += `<line x1="${cx0}" y1="${MY(P.cac).toFixed(1)}" x2="${cx1}" y2="${MY(P.cac).toFixed(1)}" stroke="#15202c" stroke-dasharray="4 3" ${D.dat({s:5,n:5,hot:[5]})}/>` + Tr(cx1,MY(P.cac)-5,`CAC ${nf(P.cac,0)}`,5,5,{c:'tmb',size:10});
    [[X.pb,'#7b8794'],[X.pbd,DL.hue(5)]].forEach(([m,c])=>{ g += `<circle cx="${MX(m).toFixed(1)}" cy="${MY(P.cac).toFixed(1)}" r="4.2" fill="${c}" stroke="#fff" stroke-width="1.5" ${D.dat({s:5,n:5,hot:[5]})}/>`; });
    g += Tl(cx0+4,500,`payback simples ${nf(X.pb)} meses (cinza) · descontado ${nf(X.pbd)} (cor)`,5,5,{c:'tmb',size:10});
    g += Tl(cx0+4,514,'cinza: margem acumulada · cor: valor presente acumulado',5,5,{c:'t2',size:10,hot:[]});
    g += B(18,322,5);
    /* ---------- 4. LTV/CAC e risco ---------- */
    g += D.edge([[418,422],[438,422]],{s:6,n:6,flow:false});
    g += D.plate({x:438,y:322,w:504,h:200,label:'4 · LTV / CAC E RISCO DE CRÉDITO',tw:290,s:6,n:6});
    g += D.box({x:454,y:344,w:170,h:36,t:nf(X.ltv),sub:'LTV descontado',s:6,n:6,badge:false,fs:13,fs2:10,c:'gold'});
    g += D.box({x:454,y:386,w:170,h:36,t:nf(P.cac,0),sub:'CAC',s:6,n:6,badge:false,fs:13,fs2:10});
    g += D.box({x:454,y:428,w:170,h:36,t:nf(X.ratio,2)+'×',sub:'LTV / CAC',s:6,n:6,badge:false,fs:13,fs2:10});
    g += Tl(454,484,`LTV − CAC = ${sg(X.net,0)} por cliente`,6,6,{c:'tmb',size:10.5}) + Tl(454,500,`PD de equilíbrio: ${pcn(X.pdBE)}`,6,6,{c:'tmb',size:10.5}) + Tl(454,514,`LTV < 0 com PD acima de ${pcn(X.pd0)}`,6,6,{c:'t2',size:10});
    const px = p=>672+p*530, py = v=>470-(v+560)*.0786;
    const f = p=>ltvOf({pd:p}).ltv-P.cac;
    g += ln(672,py(0),940,py(0),6,6,{dash:'3 3'}) + ln(672,356,672,470,6,6);
    [0,.1,.2,.3,.4,.5].forEach(p=>{ g += T(px(p),484,String(Math.round(p*100)),6,6,{c:'t2',size:10,hot:[]}); });
    g += Tl(676,352,'LTV − CAC (R$) × PD (%)',6,6,{c:'t2',size:10,hot:[]});
    let d = ''; for (let i=0;i<=50;i+=2.5) d += `${i?' L':'M'}${px(i/100).toFixed(1)} ${py(f(i/100)).toFixed(1)}`;
    g += D.curve(d,{s:6,n:6,hot:[6],col:DL.hue(6),w:2.4});
    g += `<circle cx="${px(P.pd).toFixed(1)}" cy="${py(X.net).toFixed(1)}" r="4.2" fill="${DL.hue(6)}" stroke="#fff" stroke-width="1.5" ${D.dat({s:6,n:6,hot:[6]})}/>` + Tl(px(P.pd)+8,py(X.net)-4,`PD 18 %: ${sg(X.net,0)}`,6,6,{c:'tmb',size:10});
    g += `<circle cx="${px(X.pdBE).toFixed(1)}" cy="${py(0).toFixed(1)}" r="4.2" fill="#fff" stroke="${DL.hue(6)}" stroke-width="2" ${D.dat({s:6,n:6,hot:[6]})}/>` + Tl(px(X.pdBE)+7,py(0)-6,`${nf(X.pdBE*100,0)} %`,6,6,{c:'tmb',size:10});
    g += B(438,322,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:18,y:536,w:924,h:38,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += `<rect x="40" y="550" width="14" height="9" rx="2" fill="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(60,558,'total (coluna cinza)',0,0,{c:'t2',size:10,hot:[]});
    g += `<rect x="190" y="550" width="14" height="9" rx="2" fill="${DL.hue(1)}" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(210,558,'efeito do passo (acima soma, abaixo subtrai)',0,0,{c:'t2',size:10,hot:[]});
    g += `<line x1="470" y1="554" x2="492" y2="554" stroke="#15202c" stroke-dasharray="4 3" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(498,558,'CAC · linha de zero',0,0,{c:'t2',size:10,hot:[]});
    g += `<circle cx="640" cy="554" r="4" fill="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>` + Tl(650,558,'payback · PD de equilíbrio',0,0,{c:'t2',size:10,hot:[]});
    g += Tl(808,558,'valores em R$ por cliente',0,0,{c:'t2',size:10,hot:[]});
    return g;
  },
  steps:[
    {t:'Unit economics', d:'$LTV-CAC$', cap:`<b>Unit economics</b> mede o valor de <b>um cliente</b> ao longo da vida: a margem que ele gera depois de funding, perda de crédito e custo de servir, somada no tempo (<b>LTV</b>, lifetime value), contra o que custou conquistá-lo (<b>CAC</b>). Exemplo: cliente ativo de cartão e conta digital da Cooperativa, com saldo financiado médio de R$ 1.500 e CAC de R$ ${nf(P.cac,0)}.`,
      sym:[['LTV','valor presente da margem futura do cliente'],['CAC','custo de aquisição do cliente'],['m','margem anual por cliente ativo'],['S_t','probabilidade de o cliente seguir ativo no ano t']], ex:`LTV=\\sum_{t=1}^{5}\\dfrac{m\\,S_t}{(1+d)^t};\\;\\;CAC=${tx(P.cac,0)}`},
    {t:'Margem do cliente', d:'$NII=B\\,(r-f)$', cap:`O cliente financia em média <b>R$ 1.500</b> a 48 % a.a. e a Cooperativa capta esse saldo a 12 %: a margem financeira (NII) é 1.500 × 36 % = <b>R$ ${nf(X.nii)}</b> por ano. Somam-se R$ ${nf(P.ic,0)} de interchange líquida do cartão, chegando a ${nf(X.nii+P.ic)} antes do risco e do custo de servir. É a parte do negócio que o marketing enxerga.`,
      sym:[['B','saldo financiado médio por cliente'],['r,\\;f','taxa cobrada e custo de funding, a.a.'],['IC','interchange líquida e tarifas']], ex:`NII=1\\,500\\,(48\\%-12\\%)=${tx(X.nii,0)};\\;\\;NII+IC=${tx(X.nii+P.ic,0)}`},
    {t:'Custo de crédito', d:'$m=NII+IC-PDD-C_s$', cap:`A perda esperada é saldo × PD × LGD: 1.500 × 18 % × 75 % = <b>R$ ${nf(X.pdd)}</b> por ano, ${nf(X.pdd/(X.nii+P.ic)*100,0)} % da margem antes do risco. Tirando também o custo de servir (R$ ${nf(P.sv,0)}), a <b>margem anual do cliente</b> é <b>R$ ${nf(X.m)}</b>. A margem após risco é a que importa: quem olha só a margem antes do risco superestima o cliente em ${nf(((X.nii+P.ic)/X.m-1)*100,0)} %.`,
      sym:[['PD','probabilidade de inadimplência em 12 meses (18 %)'],['LGD','perda dado o default (75 %)'],['C_s','custo de servir por cliente']], ex:`PDD=1\\,500\\times18\\%\\times75\\%=${tx(X.pdd)};\\;\\;m=${tx(X.nii,0)}+90-${tx(X.pdd)}-100=${tx(X.m)}`},
    {t:'Retenção', d:'$S_t=(1-q)^{t-1}$', cap:`O cliente não fica para sempre: com <b>churn de 20 % a.a.</b>, a probabilidade de estar ativo no início do ano t é 100 %, 80 %, 64 %, 51 % e 41 %. A margem esperada de cada ano é m × S: de R$ ${nf(X.w[0])} no ano 1 para R$ ${nf(X.w[4])} no ano 5. O horizonte de cinco anos é uma escolha de prudência, não da natureza do cliente.`,
      sym:[['q','taxa de cancelamento anual (churn)'],['S_t','sobrevivência até o ano t'],['m\\,S_t','margem esperada do ano t']], ex:`S_3=(1-0{,}20)^{2}=${tx(X.S[2]*100,0)}\\%;\\;\\;m\\,S_3=${tx(X.m)}\\times${tx(X.S[2],2)}=${tx(X.w[2])}`},
    {t:'LTV descontado', d:'$LTV=\\sum m S_t/(1+d)^t$', cap:`Cada margem esperada é trazida a valor presente a <b>15 % a.a.</b> (custo de capital da operação). Os cinco valores presentes somam o <b>LTV de R$ ${nf(X.ltv)}</b>, e a primeira parcela já vale R$ ${nf(X.vp[0])}. O desconto pesa mais nos anos distantes, justamente onde a retenção já é menor: por isso o LTV é bem menor que a soma simples de ${nf(X.cumM[5])}.`,
      sym:[['d','taxa de desconto (15 % a.a.)'],['1/(1+d)^t','fator de desconto do ano t'],['VP_t','valor presente da margem esperada do ano t']], ex:`LTV=${X.vp.map(v=>tx(v)).join('+')}=${tx(X.ltv)}`, ms:5200},
    {t:'CAC e payback', d:'$\\sum_{\\tau\\le T}m S_\\tau\\ge CAC$', cap:`Conquistar o cliente custou <b>R$ ${nf(P.cac,0)}</b>. A margem acumulada por cliente adquirido, ponderada pela retenção, cobre o CAC em <b>${nf(X.pb)} meses</b> (payback simples); com o valor presente, em <b>${nf(X.pbd)} meses</b>. Até lá o cliente consome caixa e capital: para o banco, o payback define quanto da carteira nova está ainda em fase de investimento.`,
      sym:[['CAC','custo de aquisição por cliente'],['T','mês em que a margem acumulada iguala o CAC (payback)']], ex:`T=12+\\dfrac{${tx(P.cac,0)}-${tx(X.cumM[1])}}{${tx(X.w[1])}}\\times12=${tx(X.pb)}\\text{ meses}`},
    {t:'LTV/CAC e risco', d:'$LTV/CAC,\\;PD^{*}$', cap:`O <b>LTV/CAC</b> é ${nf(X.ratio,2)}× e o <b>LTV líquido</b> é de ${sg(X.net,0)} por cliente. Como a PD entra direto na margem, a conta vira ao contrário: com <b>PD acima de ${nf(X.pdBE*100)} %</b> o LTV fica abaixo do CAC e, acima de ${nf(X.pd0*100)} %, o LTV passa a ser <b>negativo</b>. Crescer em clientes de maior PD pode aumentar a receita e destruir valor: a meta de aquisição precisa vir com um teto de PD.`,
      sym:[['PD^{*}','PD em que LTV = CAC'],['A','soma dos fatores S_t/(1+d)^t'],['m_0','margem antes do custo de crédito']], ex:`PD^{*}=\\dfrac{m_0-CAC/A}{B\\cdot LGD}=\\dfrac{${tx(X.m0,0)}-${tx(P.cac/X.A)}}{1\\,500\\times0{,}75}=${tx(X.pdBE*100)}\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'LTV-CAC=\\sum_{t=1}^{T}\\dfrac{m\\,S_t}{(1+d)^t}-CAC', lbl:'valor do cliente líquido do custo de aquisição'},
    {n:1, tex:'NII=B\\,(r-f)', lbl:'margem financeira do saldo financiado'},
    {n:2, tex:'PDD=B\\cdot PD\\cdot LGD', lbl:'perda esperada do cliente (EAD ≈ saldo médio)'},
    {n:2, tex:'m=NII+IC-PDD-C_s', lbl:'margem anual após funding, risco e custo de servir', hot:[1,2]},
    {n:3, tex:'S_t=(1-q)^{t-1}', lbl:'sobrevivência até o início do ano t'},
    {n:4, tex:'LTV=\\sum_{t=1}^{T}\\dfrac{m\\,S_t}{(1+d)^t}', lbl:'LTV: margem esperada descontada', hot:[3,4]},
    {n:5, tex:'T^{*}:\\;\\sum_{\\tau\\le T^{*}}m\\,S_\\tau=CAC', lbl:'payback: mês em que a margem acumulada iguala o CAC'},
    {n:6, tex:'\\dfrac{LTV}{CAC}\\ge1,\\qquad LTV=A\\,\\big(m_0-B\\,LGD\\,PD\\big)', lbl:'razão LTV/CAC; o LTV cai linearmente com a PD', hot:[2,6]},
    {n:6, tex:'PD^{*}=\\dfrac{m_0-CAC/A}{B\\cdot LGD}', lbl:'PD em que o cliente só paga o próprio CAC'}
  ],
  charts:[
    {name:'Payback do CAC', prov:'calc', note:`<b>Cálculo exato</b> sobre o cliente-tipo da Cooperativa fictícia (R$ por cliente adquirido, churn de 20 % a.a., desconto de 15 % a.a., acumulação linear dentro de cada ano). A margem acumulada ponderada pela retenção cruza o CAC de ${nf(P.cac,0)} em ${nf(X.pb)} meses; o valor presente acumulado, em ${nf(X.pbd)} meses. Aos 60 meses o valor presente soma o LTV de ${nf(X.ltv)}. Passe o mouse para ver os valores.`,
      fn: api => {
        const mk = cum=>cum.map((v,i)=>[i*12,v]);
        return DL.C.lines({series:[{name:'margem acumulada (retenção)', pts:mk(X.cumM), col:DL.SER[5]},{name:'valor presente acumulado', pts:mk(X.cumV), col:DL.SER[0]},{name:'CAC', pts:[[0,P.cac],[60,P.cac]], col:'#15202c', dash:[5,4], nolabel:true}],
          xmin:0, xmax:60, ymin:0, ymax:1200, xt:[0,12,24,36,48,60], yt:[0,300,600,900,1200], xf:v=>String(v), yf:v=>nf(v,0), tf:v=>'R$ '+nf(v,0), xl:'meses desde a aquisição', yl:'R$ por cliente',
          points:[{x:X.pb,y:P.cac,col:DL.SER[5],label:`${nf(X.pb)} m`,dx:-8,dy:-10,align:'right'},{x:X.pbd,y:P.cac,col:DL.SER[0],label:`${nf(X.pbd)} m`,dx:8,dy:16}]})(api);
      }},
    {name:'LTV × inadimplência', prov:'calc', note:`<b>Cálculo exato</b> do LTV líquido do CAC (${nf(P.cac,0)}) conforme a PD do cliente, mantendo LGD de 75 %, saldo de 1.500 e as demais premissas. Com churn de 20 % a.a. (base) o ponto de equilíbrio está em PD de ${nf(X.pdBE*100)} %; com churn de 30 % a.a. o LTV é menor em todo o intervalo e o equilíbrio chega antes, em ${nf(ltvBE(.3)*100)} %. A PD é tratada como independente da retenção, o que simplifica: na prática o cliente de pior risco costuma ficar menos tempo.`,
      fn: api => {
        const ps = []; for (let i=0;i<=50;i++) ps.push(i/100);
        const s0 = ps.map(p=>[p*100, ltvOf({pd:p}).ltv-P.cac]), s1 = ps.map(p=>[p*100, ltvOf({pd:p,q:.3}).ltv-P.cac]);
        return DL.C.lines({series:[{name:'churn 20 % a.a. (base)', pts:s0, col:DL.SER[0]},{name:'churn 30 % a.a.', pts:s1, col:DL.SER[1]},{name:'LTV = CAC', pts:[[0,0],[50,0]], col:'#15202c', dash:[5,4], nolabel:true}],
          xmin:0, xmax:50, ymin:-600, ymax:900, xt:[0,10,20,30,40,50], yt:[-400,0,400,800], xf:v=>v+' %', yf:v=>nf(v,0), tf:v=>'R$ '+nf(v,0), xl:'PD do cliente em 12 meses', yl:'LTV − CAC (R$)',
          marks:[{x:P.pd*100,label:'exemplo: PD 18 %'}], points:[{x:X.pdBE*100,y:0,col:DL.SER[0],label:`${nf(X.pdBE*100,0)} %`,dx:6,dy:-8},{x:P.pd*100,y:X.net,col:DL.SER[0],label:sg(X.net,0),dx:8,dy:-6}]})(api);
      }}
  ],
  cards:{
    oque:'Medida do <b>valor econômico de um cliente</b>: o valor presente da margem que ele gera, já depois de funding, perda esperada e custo de servir, comparado ao custo de adquiri-lo. Resume em LTV, CAC, LTV/CAC e payback a qualidade de uma linha de crescimento.',
    intuicao:'É a conta de uma loja que compra clientes: gasta 450 para trazer alguém que devolve 327 por ano, mas que pode sumir ou não pagar. O que sobra, descontado, é o que o cliente vale.',
    quando:'Planejamento de cartão, conta digital e crédito pessoal: definir orçamento de marketing, teto de PD de aquisição, preço e limite, e avaliar canais e safras de clientes. Útil quando a margem depende da inadimplência e da retenção ao mesmo tempo.',
    limite:'Assume margem constante por cliente, churn e PD estáveis e independentes entre si, saldo financiado fixo e um único custo de capital. Não modela uso do limite, cross-sell, sazonalidade nem variação do funding. LTV é sensível ao horizonte (aqui 5 anos) e ao desconto; os números do exemplo são ilustrativos de uma cooperativa fictícia.',
    custo:'Esforço baixo de cálculo e médio de dados: margem por cliente com rateio de custos, curva de retenção por safra, PD e LGD por perfil e CAC por canal. Para ter valor de decisão, precisa de dados de safra reais e atualizados.'
  },
  refs:[
    {k:'read', t:'Alexander, J. (2018). Financial Planning & Analysis and Performance Management. Wiley.'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['alexander','Rentabilidade por cliente e produto e indicadores de desempenho em FP&A'],['bessis','Perda esperada (PD, LGD, EAD) e margem ajustada ao risco'],['koller','Valor presente, custo de capital e criação de valor']]
});
function ltvBE(q){ const o = ltvOf({q}); return (o.m0===undefined ? (o.nii+P.ic-P.sv) : o.m0)>0 ? ((o.nii+P.ic-P.sv)-P.cac/o.A)/(P.B*P.lgd) : 0; }
})();
