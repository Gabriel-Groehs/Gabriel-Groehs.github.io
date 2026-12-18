/* Custo-volume-lucro — Datar & Rajan (2018), "Horngren's Cost Accounting: A Managerial Emphasis", Pearson.
   Exemplo bancário (cooperativa): lançamento de um produto de crédito novo (consignado digital). Saldo médio B em R$ mi, tudo % a.a. do saldo.
   Receita de spread 9,0 %; perda esperada = PD 3,0 % × LGD 50 % = 1,5 % (custo VARIÁVEL); custo variável operacional 1,0 %; custo fixo R$ 13,0 mi.
   Contas conferidas em Python: MC = 6,5 %; B* = 13 / 0,065 = 200; plano B = 300 → lucro 6,50, MS 33,3 %, GAO 3,0; PD 4,5 % → B* = 226,1. */
(function(){
const SP = 9.0, PD0 = 3.0, LGD = 50, CV = 1.0, B0 = 300;
const FX = [['Equipe comercial e de crédito',6],['Tecnologia e plataforma',4],['Marketing e originação',2],['Compliance e controles',1]];
const F = FX.reduce((a,x)=>a+x[1],0);
const el = pd => pd*LGD/100;
const cmp = pd => SP-el(pd)-CV;                    /* margem de contribuição, % do saldo */
const be = pd => F/(cmp(pd)/100);                  /* saldo de equilíbrio */
const ms = pd => (B0-be(pd))/B0*100;               /* margem de segurança, % */
const lu = pd => B0*cmp(pd)/100-F;                 /* lucro no saldo do plano */
const cm0 = cmp(PD0), mc = B0*cm0/100, lucro = mc-F, be0 = be(PD0), ms0 = ms(PD0), gao = mc/lucro;
const bAlvo = (F+10)/(cm0/100);
const PDS = [2,3,4,5,6];
const f = (v,d=2)=>v.toFixed(d).replace('.',','), sg = (v,d=2)=>(v<0?'−':'+')+f(Math.abs(v),d);
const T = (v,d=2)=>f(v,d).replace(',','{,}'), ST = (v,d=2)=>sg(v,d).replace(',','{,}');

DL.model({
  id:'cvp', name:'Custo-volume-lucro', full:'Análise custo-volume-lucro e ponto de equilíbrio de um produto de crédito', year:2018,
  authors:'Srikant M. Datar & Madhav V. Rajan', venue:"Horngren's Cost Accounting (Pearson)",
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`Acha o saldo em que um produto de crédito novo paga o custo fixo: spread menos perda esperada (custo variável) e menos custo operacional dá a margem de contribuição. Aqui o equilíbrio fica em R$ ${f(be0,0)} mi.`,
  diaTitle:'produto de crédito novo · margem de contribuição · ponto de equilíbrio',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,s,n,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'var(--bc)'}" stroke-width="${o.w||2}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s,n,hot:o.hot||[n]})}/>`;
    let g = '';
    /* ---------- placa A: premissas por R$ 1 de saldo ---------- */
    g += D.plate({x:18,y:30,w:430,h:272,label:'PREMISSAS · % A.A. DO SALDO MÉDIO',tw:290,s:0,n:0});
    g += D.txt(34,62,'Linha',{c:'tm',a:'start',s:0,n:0,size:10.5}) + D.txt(318,62,'% a.a. do saldo',{c:'tm',a:'end',s:0,n:0,size:10.5}) + D.txt(430,62,`R$ mi (B = ${B0})`,{c:'tm',a:'end',s:0,n:0,size:10.5});
    const rw = (y,l,sub,p,v,s,n,c) => {
      let r = D.txt(34,y,l,{c:c||'t1',a:'start',s,n,size:11.5});
      if (sub) r += D.txt(34,y+13,sub,{c:'t2',a:'start',s,n,size:10});
      return r + D.txt(318,y,p,{c:c||'tm',a:'end',s,n,hot:[n],size:11.5}) + D.txt(430,y,v,{c:c||'tm',a:'end',s,n,hot:[n],size:11.5});
    };
    g += rw(88,'Receita de spread (taxa − funding)',null,f(SP,1)+' %',f(B0*SP/100),0,0,'tmb');
    g += rw(122,'(−) Perda esperada = PD × LGD',`PD ${f(PD0,1)} % × LGD ${LGD} % — varia com o saldo`,f(el(PD0),1)+' %',f(B0*el(PD0)/100),1,1);
    g += rw(160,'(−) Custo variável operacional','comissão, cobrança, tarifas de rede',f(CV,1)+' %',f(B0*CV/100),1,1);
    g += `<line x1="34" y1="186" x2="430" y2="186" stroke="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>`;
    g += rw(204,'(=) Margem de contribuição',null,f(cm0,1)+' %',f(mc),1,1,'tmb');
    const sx = 34, sw = 396, a1 = sw*el(PD0)/SP, a2 = sw*CV/SP, a3 = sw*cm0/SP;
    g += `<rect class="gr" x="${sx}" y="218" width="${a1.toFixed(1)}" height="18" fill="var(--bc)" fill-opacity=".38" ${D.dat({s:1,n:1,hot:[1]})}/>`;
    g += `<rect class="gr" x="${(sx+a1).toFixed(1)}" y="218" width="${a2.toFixed(1)}" height="18" fill="var(--bc)" fill-opacity=".6" ${D.dat({s:1,n:1,hot:[1]})}/>`;
    g += `<rect class="gr" x="${(sx+a1+a2).toFixed(1)}" y="218" width="${a3.toFixed(1)}" height="18" fill="var(--bc)" fill-opacity=".92" ${D.dat({s:1,n:1,hot:[1]})}/>`;
    g += D.txt(sx+a1/2,252,`perda ${f(el(PD0),1)}`,{c:'tm',s:1,n:1,size:10}) + D.txt(sx+a1+a2/2,252,`var. ${f(CV,1)}`,{c:'tm',s:1,n:1,size:10}) + D.txt(sx+a1+a2+a3/2,252,`contribuição ${f(cm0,1)}`,{c:'tmb',s:1,n:1,size:10});
    g += D.txt(34,282,`de cada R$ ${f(SP)} de spread: ${f(el(PD0))} de perda, ${f(CV)} de custo e ${f(cm0)} sobram para o fixo`,{c:'t2',a:'start',s:1,n:1,size:10});
    g += B(18,30,0);
    /* ---------- placa B: custo fixo ---------- */
    g += D.edge([[448,166],[468,166]],{s:2,n:2,flow:false});
    g += D.plate({x:468,y:30,w:474,h:272,label:'CUSTO FIXO ANUAL · R$ mi',tw:216,s:2,n:2});
    FX.forEach(([l,v],i)=>{
      const y = 66+i*28;
      g += D.txt(484,y+4,l,{c:'t1',a:'start',s:2,n:2,size:11.5});
      g += `<rect class="gr" x="700" y="${y-8}" width="${v*24}" height="16" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      g += D.txt(700+v*24+7,y+4,f(v,1),{c:'tm',a:'start',s:2,n:2,size:11});
    });
    g += `<line x1="484" y1="174" x2="926" y2="174" stroke="#9aa7b5" ${D.dat({s:2,n:2,hot:[]})}/>`;
    g += D.txt(484,194,'Custo fixo total (não depende do saldo)',{c:'t1',a:'start',s:2,n:2,size:11.5}) + D.txt(926,194,`R$ ${f(F,1)} mi`,{c:'tmb',a:'end',s:2,n:2,hot:[2,3],size:11.5});
    g += D.box({x:484,y:214,w:442,h:66,t:`Ponto de equilíbrio  B* = R$ ${f(be0,0)} mi`,sub:`B* = F ÷ margem de contribuição % = ${f(F,1)} ÷ ${f(cm0,1)} %   (lucro alvo R$ 10 mi → B = ${f(bAlvo,0)})`,s:3,n:3,fs:13.5,fs2:10.5});
    g += B(468,30,2);
    /* ---------- placa C: gráfico CVP ---------- */
    g += D.edge([[220,302],[220,322]],{s:1,n:1,dash:true,flow:false});
    g += D.plate({x:18,y:322,w:520,h:218,label:'GRÁFICO CVP · RECEITA × CUSTO TOTAL × SALDO',tw:330,s:1,n:3});
    const X = b=>44+b, Y = v=>490-v*3.6;
    g += ln(44,490,452,490,1,3,{col:'#9aa7b5',w:1.4,hot:[]});
    [0,100,200,300,400].forEach(b=>{ g += D.txt(X(b),505,String(b),{c:'t2',s:1,n:3,size:10}); });
    g += D.txt(280,522,'saldo médio (R$ mi)',{c:'t2',s:1,n:3,size:10});
    g += ln(X(0),Y(0),X(400),Y(SP*4),1,1,{w:2.4,hot:[1]});
    g += D.txt(X(400)+6,Y(SP*4)+4,'Receita',{c:'tmb',a:'start',s:1,n:1,size:10.5});
    g += ln(X(0),Y(F),X(400),Y(F),2,2,{dash:'5 4',hot:[2]});
    g += D.txt(X(400)-6,Y(F)+14,`custo fixo ${f(F,1)}`,{c:'tm',a:'end',s:2,n:2,size:10});
    g += ln(X(0),Y(F),X(400),Y(F+(el(PD0)+CV)*4),2,2,{w:2.4,hot:[2]});
    g += D.txt(X(400)+6,Y(F+(el(PD0)+CV)*4)+4,'Custo total',{c:'tmb',a:'start',s:2,n:2,size:10.5});
    g += ln(X(be0),Y(F+(el(PD0)+CV)*be0/100),X(be0),490,3,3,{dash:'3 3',w:1.4,hot:[3]});
    g += `<circle cx="${X(be0)}" cy="${Y(F+(el(PD0)+CV)*be0/100).toFixed(1)}" r="5.5" fill="var(--bc)" ${D.dat({s:3,n:3,hot:[3]})}/>`;
    g += D.txt(X(be0)-6,470,`B* = R$ ${f(be0,0)} mi`,{c:'tmb',a:'end',s:3,n:3,size:10.5});
    g += D.txt(104,456,'prejuízo',{c:'t2',s:3,n:3,size:10});
    g += D.txt(402,396,'lucro',{c:'t2',s:3,n:3,size:10});
    g += ln(X(B0),490,X(B0),Y(SP*B0/100),4,4,{dash:'3 3',w:1.4,hot:[4]});
    g += ln(X(be0),484,X(B0),484,4,4,{w:2.4,hot:[4]});
        g += D.txt(X(B0)+7,476,`plano ${B0} · MS ${f(ms0,1)} %`,{c:'tmb',a:'start',s:4,n:4,size:10.5});
    g += D.txt(34,346,`Lucro no plano: ${f(mc)} − ${f(F)} = R$ ${f(lucro)} mi`,{c:'tmb',a:'start',s:4,n:4,size:11});
    g += B(18,322,3);
    /* ---------- placa D: sensibilidade à PD ---------- */
    g += D.edge([[900,302],[900,322]],{s:5,n:5,dash:true,flow:false});
    g += D.plate({x:558,y:322,w:384,h:218,label:'PERDA ESPERADA É CUSTO VARIÁVEL',tw:260,s:5,n:5});
    const C = {p:574, m:684, b:772, s:844, l:926};
    g += D.txt(C.p,354,'PD',{c:'tm',a:'start',s:5,n:5,size:10.5}) + D.txt(C.m,354,'MC %',{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(C.b,354,'B*',{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(C.s,354,'MS %',{c:'tm',a:'end',s:5,n:5,size:10.5}) + D.txt(C.l,354,'lucro',{c:'tm',a:'end',s:5,n:5,size:10.5});
    PDS.forEach((p,i)=>{
      const y = 380+i*24, hl = p===PD0;
      if (hl) g += `<rect x="568" y="${y-16}" width="366" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      const c = hl ? 'tmb' : 'tm';
      g += D.txt(C.p,y,f(p,1)+' %',{c:hl?'tmb':'tm',a:'start',s:5,n:5,hot:[5],size:11}) + D.txt(C.m,y,f(cmp(p),1)+' %',{c,a:'end',s:5,n:5,size:11}) + D.txt(C.b,y,f(be(p),1),{c,a:'end',s:5,n:5,hot:[5],size:11}) + D.txt(C.s,y,f(ms(p),1),{c,a:'end',s:5,n:5,size:11}) + D.txt(C.l,y,f(lu(p)),{c,a:'end',s:5,n:5,size:11});
    });
    g += `<line x1="574" y1="502" x2="926" y2="502" stroke="#9aa7b5" ${D.dat({s:5,n:5,hot:[]})}/>`;
    g += D.txt(574,518,`PD de ${f(PD0,1)} % para ${f(4,1)} %: B* ${sg(be(4)-be0,1)} e lucro ${sg(lu(4)-lucro)}`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10.5});
    g += D.txt(34,363,`GAO = MC ÷ lucro = ${f(mc)} ÷ ${f(lucro)} = ${f(gao,1)}: saldo −10 % ⇒ lucro −${f(gao*10,0)} %`,{c:'t2',a:'start',s:4,n:4,size:10});
    g += B(558,322,5);
    return g;
  },
  steps:[
    {t:'Premissas do produto', d:'$s,\\;PD,\\;LGD,\\;c_v,\\;F$', cap:`A cooperativa vai lançar um <b>consignado digital</b> e quer saber a partir de que saldo ele se paga. Por R$ 1 de saldo médio o produto rende <b>${f(SP,1)} % a.a.</b> de spread (taxa menos funding), perde em média <b>${f(PD0,1)} % × ${LGD} % = ${f(el(PD0),1)} %</b> por inadimplência e gasta ${f(CV,1)} % em comissão e cobrança. Há ainda um custo fixo de <b>R$ ${f(F,1)} mi</b> por ano.`,
      sym:[['s','receita de spread, % a.a. do saldo médio'],['PD,\\;LGD','probabilidade de inadimplência e perda dado o default'],['c_v','custo variável operacional, % do saldo'],['F','custo fixo anual, R$ mi'],['B','saldo médio da carteira do produto, R$ mi']], ex:`s=${T(SP,1)}\\%\\;;\\;\\;PD\\times LGD=${T(PD0,1)}\\%\\times${LGD}\\%=${T(el(PD0),1)}\\%\\;;\\;\\;F=${T(F,1)}`},
    {t:'Contribuição', d:'$m=s-PD\\,LGD-c_v$', cap:`Tudo o que cresce com o saldo é custo variável, <b>inclusive a perda esperada</b>: cada real emprestado traz sua própria PD × LGD. Sobram <b>${f(cm0,1)} %</b> do saldo como margem de contribuição (${f(SP,1)} − ${f(el(PD0),1)} − ${f(CV,1)}). Com saldo de R$ ${B0} mi, a contribuição é de <b>R$ ${f(mc)} mi</b>.`,
      sym:[['m','margem de contribuição, % do saldo'],['MC=m\\,B','contribuição total, R$ mi'],['PD\\,LGD','perda esperada, custo variável do crédito']], ex:`m=${T(SP,1)}-${T(el(PD0),1)}-${T(CV,1)}=${T(cm0,1)}\\%\\;\\Rightarrow\\;MC=${B0}\\times${T(cm0,1)}\\%=${T(mc)}`},
    {t:'Custo fixo', d:'$F=\\sum F_j$', cap:`A equipe, a plataforma, o marketing e o compliance custam <b>R$ ${f(F,1)} mi</b> por ano, vendendo pouco ou muito. É o custo que a contribuição precisa cobrir antes de sobrar lucro. No gráfico, o custo total parte do fixo e sobe com a perda e o custo operacional do saldo.`,
      sym:[['F_j','cada item do custo fixo (equipe, tecnologia, marketing, compliance)'],['F','custo fixo total, R$ mi'],['CT=F+(PD\\,LGD+c_v)B','custo total em função do saldo']], ex:`F=${T(6,1)}+${T(4,1)}+${T(2,1)}+${T(1,1)}=${T(F,1)}`},
    {t:'Ponto de equilíbrio', d:'$B^*=F/m$', cap:`O lucro é zero quando a contribuição iguala o fixo: <b>B* = ${f(F,1)} ÷ ${f(cm0,1)} % = R$ ${f(be0,0)} mi</b> de saldo médio. Abaixo disso o produto dá prejuízo, acima dá lucro. Para um lucro-alvo de R$ 10 mi seria preciso um saldo de R$ ${f(bAlvo,0)} mi.`,
      sym:[['B^*','saldo de equilíbrio, R$ mi'],['L=m\\,B-F','lucro operacional do produto'],['B_{alvo}=(F+L^*)/m','saldo para um lucro-alvo L*']], ex:`B^*=${T(F,1)}/${T(cm0,1)}\\%=${T(be0,0)}\\;;\\;\\;B_{alvo}=(${T(F,1)}+10)/${T(cm0,1)}\\%=${T(bAlvo,0)}`},
    {t:'Margem de segurança', d:'$MS=(B-B^*)/B$', cap:`O plano é de R$ ${B0} mi, <b>R$ ${f(B0-be0,0)} mi acima</b> do equilíbrio: a margem de segurança é de <b>${f(ms0,1)} %</b>. Com lucro de R$ ${f(lucro)} mi, a alavancagem operacional é <b>GAO = MC ÷ lucro = ${f(gao,1)}</b>: se o saldo vier 10 % abaixo, o lucro cai ${f(gao*10,0)} %.`,
      sym:[['MS','margem de segurança: quanto o saldo pode cair'],['GAO=MC/L','grau de alavancagem operacional'],['\\Delta L/L=GAO\\,\\Delta B/B','variação do lucro para dado choque no saldo']], ex:`MS=(${B0}-${T(be0,0)})/${B0}=${T(ms0,1)}\\%\\;;\\;\\;GAO=${T(mc)}/${T(lucro)}=${T(gao,1)}`},
    {t:'Perda como variável', d:'$B^*(PD)=F/(s-PD\\,LGD-c_v)$', cap:`Como a perda esperada é custo variável, uma PD maior <b>achata a contribuição e empurra o equilíbrio para cima</b>. Com PD de 4,0 %, a contribuição cai para ${f(cmp(4),1)} %, o equilíbrio vai a R$ ${f(be(4),1)} mi e o lucro no plano cai de ${f(lucro)} para ${f(lu(4))}. Com PD de 6,0 % o lucro encolhe a ${f(lu(6))}: o risco de crédito pode comer a margem de segurança.`,
      sym:[['B^*(PD)','equilíbrio como função da PD'],['m(PD)','contribuição que encolhe com a PD'],['\\partial B^*/\\partial PD','sensibilidade do equilíbrio ao risco']], ex:`B^*(4\\%)=${T(F,1)}/${T(cmp(4),1)}\\%=${T(be(4),1)}\\;;\\;\\;L(4\\%)=${B0}\\times${T(cmp(4),1)}\\%-${T(F,1)}=${T(lu(4))}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'m=s-PD\\cdot LGD-c_v', lbl:'margem de contribuição em % do saldo; a perda esperada entra como custo variável'},
    {n:1, tex:'MC=m\\cdot B', lbl:'contribuição total do produto', hot:[1]},
    {n:2, tex:'CT=F+\\big(PD\\cdot LGD+c_v\\big)\\,B', lbl:'custo total: fixo mais variável (perda e operação)'},
    {n:3, tex:'L=m\\,B-F', lbl:'lucro operacional do produto'},
    {n:3, tex:'B^{*}=\\frac{F}{m}', lbl:'saldo de equilíbrio (lucro zero)', hot:[2,3]},
    {n:4, tex:'MS=\\frac{B-B^{*}}{B}', lbl:'margem de segurança'},
    {n:4, tex:'GAO=\\frac{MC}{L}\\;,\\qquad \\frac{\\Delta L}{L}=GAO\\cdot\\frac{\\Delta B}{B}', lbl:'alavancagem operacional: o choque no saldo multiplica no lucro', hot:[3,4]},
    {n:5, tex:'B^{*}(PD)=\\frac{F}{s-PD\\cdot LGD-c_v}', lbl:'equilíbrio como função da PD: risco de crédito move o ponto de equilíbrio', hot:[1,5]}
  ],
  charts:[
    {name:'Lucro × saldo (CVP)', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo (R$ mi, produto fictício da cooperativa): receita ${f(SP,1)} % do saldo, custo fixo ${f(F,1)} e custo variável de ${f(el(PD0)+CV,1)} % com PD ${f(PD0,1)} %. O equilíbrio é B* = ${f(be0,0)}. A linha tracejada refaz o custo total com PD de 4,5 % (variável de ${f(el(4.5)+CV,2)} %): o cruzamento vai a ${f(be(4.5),1)}. A linha vertical marca o plano, B = ${B0}.`,
      fn: api => {
        const r = DL.C.lines({series:[
            {name:'Receita de spread', pts:[[0,0],[400,SP*4]], col:DL.SER[0]},
            {name:'Custo total, PD 3,0 %', pts:[[0,F],[400,F+(el(PD0)+CV)*4]], col:DL.SER[4]},
            {name:'Custo total, PD 4,5 %', pts:[[0,F],[400,F+(el(4.5)+CV)*4]], col:DL.SER[4], dash:[6,4]},
            {name:'Custo fixo', pts:[[0,F],[400,F]], col:DL.SER[5], dash:[6,4]}
          ], xmin:0, xmax:400, ymin:0, ymax:40, xl:'saldo médio (R$ mi)', yl:'R$ mi', xf:v=>String(v), yf:v=>String(v), tf:v=>f(v,2),
          marks:[{x:B0,label:`plano ${B0}`}],
          points:[{x:be0,y:SP*be0/100,label:`B* = ${f(be0,0)}`,dx:-8,dy:-9,align:'right'},{x:be(4.5),y:SP*be(4.5)/100,label:`PD 4,5 %: ${f(be(4.5),0)}`,dx:8,dy:16,col:DL.SER[2]}]})(api);
        return r;
      }},
    {name:'Equilíbrio por PD', prov:'calc', note:`<b>Cálculo exato</b> de B* = F ÷ (s − PD × LGD − c_v) para PD de 2 % a 6 % (LGD ${LGD} %, F = ${f(F,1)}, R$ mi). A linha tracejada é o saldo planejado, ${B0}. Com PD de 6 % o equilíbrio chega a ${f(be(6),0)} e a margem de segurança cai a ${f(ms(6),1)} %; a perda esperada é o custo variável que mais pesa nesse produto.`,
      fn: api => DL.C.bars({cats:PDS.map(p=>`PD ${f(p,1)} %`), series:[{name:'saldo de equilíbrio B* (R$ mi)', vals:PDS.map(be), col:DL.SER[0]}], min:0, max:320, dec:1, hl:[1], xl:'saldo de equilíbrio B* (R$ mi)', catHead:'PD', ref:{v:B0,label:`plano ${B0}`}, axf:v=>api.nf(v,0),
        tipx:i=>`contribuição ${f(cmp(PDS[i]),1)} % · margem de segurança ${f(ms(PDS[i]),1)} %<br>lucro no plano: R$ ${f(lu(PDS[i]))} mi`})(api)}
  ],
  cards:{
    oque:'Análise <b>custo-volume-lucro</b> (CVP, cost-volume-profit): relaciona volume, custo fixo, custo variável e lucro para achar o <b>ponto de equilíbrio</b>, a <b>margem de segurança</b> e a alavancagem operacional. Aqui, num produto de crédito, a perda esperada é custo variável.',
    intuicao:'Cada real emprestado deixa uma contribuição pequena; o fixo é uma conta que já chegou. O equilíbrio é quantos reais emprestados pagam essa conta.',
    quando:'Antes de lançar um produto de crédito, um canal digital ou uma nova agência; ao revisar precificação (spread) e metas de originação; quando o risco de crédito muda e é preciso saber se o produto ainda se paga.',
    limite:'Assume spread, PD, LGD e custo variável constantes em todo o intervalo de saldo e custo fixo constante, o que só vale numa faixa relevante. Ignora o prazo de maturação da carteira (o saldo médio demora a chegar a R$ 300 mi), o custo de capital e a correlação entre perdas.',
    custo:'Esforço baixo: uma planilha com spread, PD, LGD, custos fixos e variáveis. O difícil é separar, honestamente, o que é fixo do que é variável e usar uma PD coerente com a política de risco.'
  },
  refs:[
    {k:'read', t:"Datar, S. M.; Rajan, M. V. (2018). Horngren's Cost Accounting: A Managerial Emphasis (16th ed.). Pearson."},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['horngren','Comportamento de custos e análise custo-volume-lucro'],['bessis','Perda esperada (PD, LGD, EAD) como custo do crédito'],['alexander','Planejamento de resultado e metas em FP&A']]
});
})();
