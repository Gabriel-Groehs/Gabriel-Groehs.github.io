/* Ciclo de conversão de caixa (CCC) e necessidade de capital de giro — Alexander (2018), "Financial Planning & Analysis and Performance Management", Wiley.
   Exemplo de crédito: distribuidora fictícia (R$ mi): receita 3.600 (10,0/dia), CMV 2.880 (8,0/dia); PMR 60, PME 45, PMP 30 dias.
   CCC = 60 + 45 − 30 = 75 dias; NCG = 600 + 360 − 240 = 720. Banco financia 70 % da NCG (recursos próprios 30 %): limite 504; custo 14 % a.a. = 70,56;
   perda esperada = limite × PD 2,0 % × LGD 40 % = 4,03. PMR +15 dias: CCC 90, NCG 870, limite 609, custo 85,26, perda esperada 4,87. Contas conferidas em Python. */
(function(){
const REC = 3600, CMV = 2880, DR = REC/360, DC = CMV/360;
const PMR = 60, PME = 45, PMP = 30, FIN = 70, TX = 14, PD = 2.0, LGD = 40, DPMR = 15;
const ncg = (r,e,p) => DR*r + DC*(e-p);
const lim = n => n*FIN/100;
const ccc = (r,e,p) => r+e-p;
const AR = DR*PMR, EST = DC*PME, FOR = DC*PMP;
const N0 = ncg(PMR,PME,PMP), L0 = lim(N0), C0 = ccc(PMR,PME,PMP);
const N1 = ncg(PMR+DPMR,PME,PMP), L1 = lim(N1), C1 = ccc(PMR+DPMR,PME,PMP);
const cust = l => l*TX/100, perda = l => l*PD/100*LGD/100;
const SCN = [
  {n:`PMR +${DPMR} dias`, r:PMR+DPMR, e:PME, p:PMP},
  {n:'Base', r:PMR, e:PME, p:PMP},
  {n:'PME −10 dias', r:PMR, e:PME-10, p:PMP},
  {n:'PMP +15 dias', r:PMR, e:PME, p:PMP+15}
];
const f = (v,d=2)=>v.toFixed(d).replace('.',','), sg = (v,d=2)=>(v<0?'−':'+')+f(Math.abs(v),d);
const T = (v,d=2)=>f(v,d).replace(',','{,}');
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');

DL.model({
  id:'ccc', name:'Ciclo de conversão de caixa', full:'Ciclo de conversão de caixa (PMR + PME − PMP) e limite de capital de giro', year:2018,
  authors:'Jack Alexander', venue:'Financial Planning & Analysis and Performance Management (Wiley)',
  fam:'fpa', tipo:'plan', apps:['credito'],
  summary:`O caixa do tomador fica descoberto entre pagar o fornecedor e receber do cliente: CCC = PMR + PME − PMP = ${C0} dias. Isso vira necessidade de giro de R$ ${f(N0,0)} mi e o limite que o banco dimensiona: R$ ${f(L0,0)} mi.`,
  diaTitle:'linha do tempo do caixa · CCC · necessidade de giro · limite do banco',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const ln = (x1,y1,x2,y2,s,n,o={}) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${o.col||'var(--bc)'}" stroke-width="${o.w||2}"${o.dash?` stroke-dasharray="${o.dash}"`:''} ${D.dat({s,n,hot:o.hot||[n]})}/>`;
    let g = '';
    /* ---------- placa A: linha do tempo ---------- */
    g += D.plate({x:18,y:30,w:924,h:200,label:'LINHA DO TEMPO DO CAIXA · DIAS',tw:260,s:0,n:0});
    const X = d=>60+d*8, tEnd = PME+PMR;
    [[0,'compra'],[PMP,'paga fornecedor'],[PME,'vende'],[tEnd,'recebe']].forEach(([d,l],i)=>{
      g += ln(X(d),72,X(d),196,0,0,{col:'#9aa7b5',w:1.4,dash:'4 3',hot:[0]});
      g += D.txt(X(d),66,l,{c:'tm',s:0,n:0,size:10});
    });
    const bar = (d0,d1,y,s,n,t,c) => `<rect class="gr" x="${X(d0)}" y="${y}" width="${(X(d1)-X(d0))}" height="22" rx="3" fill="var(--bc)" fill-opacity=".3" stroke="var(--bc)" ${D.dat({s,n,hot:[n]})}/>` + D.txt(X(d0)+10,y+15,t,{c:'t1',a:'start',s,n,size:11});
    g += bar(0,PME,80,2,2,`PME · ${PME} dias · estoque (CMV ${f(DC,1)}/dia)`);
    g += bar(PME,tEnd,108,1,1,`PMR · ${PMR} dias · duplicatas a receber (receita ${f(DR,1)}/dia)`);
    g += bar(0,PMP,136,3,3,`PMP · ${PMP} dias · fornecedores`);
    g += ln(X(PMP),180,X(tEnd),180,4,4,{w:3.4,hot:[4]});
    g += ln(X(PMP),174,X(PMP),186,4,4,{w:2,hot:[4]}) + ln(X(tEnd),174,X(tEnd),186,4,4,{w:2,hot:[4]});
    g += D.txt((X(PMP)+X(tEnd))/2,172,`CCC = ${PMR} + ${PME} − ${PMP} = ${C0} dias com o caixa descoberto`,{c:'tmb',s:4,n:4,hot:[4],size:11.5});
    [0,PMP,PME,tEnd].forEach(d=>{ g += D.txt(X(d),214,String(d),{c:'t2',s:0,n:0,size:10}); });
    g += D.txt(X(tEnd)+30,214,'dias',{c:'t2',a:'start',s:0,n:0,size:10});
    g += B(18,30,0);
    /* ---------- placa B: NCG (cascata) ---------- */
    g += D.edge([[220,230],[220,250]],{s:1,n:1,dash:true,flow:false});
    g += D.plate({x:18,y:250,w:460,h:290,label:'NECESSIDADE DE CAPITAL DE GIRO · R$ mi',tw:300,s:1,n:4});
    const Y = v=>500-v*0.19, BW = 60, X0 = 40, PT = 88;
    g += D.txt(34,296,`NCG = ${mil(AR)} + ${mil(EST)} − ${mil(FOR)} = R$ ${mil(N0)} mi`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:11.5});
    g += ln(30,500,462,500,4,4,{col:'#9aa7b5',w:1.4,hot:[]});
    const seq = [['Receber','PMR',0,AR,1],['Estoque','PME',AR,AR+EST,2],['Fornecedores','PMP',AR+EST,N0,3],['NCG','',0,N0,4]];
    seq.forEach(([l1,l2,a,b,n],i)=>{
      const x = X0+i*PT, top = Math.max(a,b), hh = Math.abs(b-a)*0.19;
      g += `<rect class="gr" x="${x}" y="${Y(top).toFixed(1)}" width="${BW}" height="${hh.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${i===3?.9:.8}" ${D.dat({s:n,n,hot:[n]})}/>`;
      const val = i===3 ? mil(b) : (i===2 ? '−'+mil(a-b) : '+'+mil(b-a));
      g += D.txt(x+BW/2,Y(top)-6,val,{c:'tmb',s:n,n,hot:[n],size:11});
      g += D.txt(x+BW/2,516,l1,{c:'tm',s:n,n,size:10}) + (l2?D.txt(x+BW/2,529,l2,{c:'t2',s:n,n,size:10}):'');
      if (i<3) g += `<line x1="${x+BW}" y1="${Y(b).toFixed(1)}" x2="${x+PT}" y2="${Y(b).toFixed(1)}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:n,n,hot:[]})}/>`;
    });
    g += D.txt(420,Y(N0)+6,'caixa preso',{c:'t2',s:4,n:4,size:10}) + D.txt(420,Y(N0)+20,'no giro',{c:'t2',s:4,n:4,size:10});
    g += B(18,250,4);
    /* ---------- placa C: limite do banco ---------- */
    g += D.edge([[478,395],[498,395]],{s:5,n:5,flow:false});
    g += D.plate({x:498,y:250,w:444,h:290,label:'LIMITE DE CAPITAL DE GIRO DO BANCO',tw:280,s:5,n:5});
    const rows = [
      ['NCG do tomador', f(N0), 'tm', 0],
      [`(−) recursos próprios do tomador (${100-FIN} %)`, '−'+f(N0-L0), 'tm', 0],
      [`(=) limite sugerido (${FIN} % da NCG)`, f(L0), 'tmb', 1],
      [`custo financeiro (${TX} % a.a.) por ano`, f(cust(L0)), 'tm', 0],
      [`perda esperada: PD ${f(PD,1)} % × LGD ${LGD} % × limite`, f(perda(L0)), 'tm', 0]
    ];
    rows.forEach(([l,v,c,hl],i)=>{
      const y = 292+i*24;
      if (i===2) g += `<rect x="508" y="${y-16}" width="424" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      g += D.txt(514,y,l,{c:c==='tmb'?'tmb':'t1',a:'start',s:5,n:5,size:11.5}) + D.txt(926,y,v,{c,a:'end',s:5,n:5,hot:i===2?[5]:[],size:11.5});
    });
    g += B(498,250,5);
    /* sub-painel: PMR alonga */
    g += D.plate({x:514,y:408,w:412,h:120,label:`E SE O PMR ALONGAR +${DPMR} DIAS`,tw:260,s:5,n:5,dash:true});
    const Q = {l:530, a:742, b:822, d:912};
    g += D.txt(Q.a,442,`PMR ${PMR}`,{c:'tm',a:'end',s:5,n:5,size:10}) + D.txt(Q.b,442,`PMR ${PMR+DPMR}`,{c:'tm',a:'end',s:5,n:5,size:10}) + D.txt(Q.d,442,'variação',{c:'tm',a:'end',s:5,n:5,size:10});
    [['CCC (dias)',C0,C1,0],['NCG (R$ mi)',N0,N1,0],['limite (R$ mi)',L0,L1,1],['custo/ano (R$ mi)',cust(L0),cust(L1),0],['perda esperada (R$ mi)',perda(L0),perda(L1),0]].forEach(([l,a,b,hl],i)=>{
      const y = 458+i*15, d = i?2:0, c = hl?'tmb':'tm';
      g += D.txt(Q.l,y,l,{c:hl?'tmb':'t1',a:'start',s:5,n:5,size:10.5}) + D.txt(Q.a,y,f(a,d),{c,a:'end',s:5,n:5,size:10.5}) + D.txt(Q.b,y,f(b,d),{c,a:'end',s:5,n:5,hot:hl?[5]:[],size:10.5}) + D.txt(Q.d,y,sg(b-a,d),{c,a:'end',s:5,n:5,size:10.5});
    });
    return g;
  },
  steps:[
    {t:'Ciclo operacional', d:'compra → venda → caixa', cap:`Uma distribuidora compra mercadoria, a mantém em estoque, vende a prazo e só depois recebe. Enquanto isso paga seus fornecedores. Com <b>receita de R$ ${mil(REC)} mi</b> (R$ ${f(DR,1)} mi por dia) e <b>CMV de R$ ${mil(CMV)} mi</b> (R$ ${f(DC,1)} mi por dia), o tempo entre o desembolso e o recebimento é o que o banco financia como capital de giro.`,
      sym:[['\\text{PMR}','prazo médio de recebimento (dias de vendas a receber)'],['\\text{PME}','prazo médio de estoque (dias de CMV em estoque)'],['\\text{PMP}','prazo médio de pagamento (dias de CMV a pagar)']], ex:`R/360=${T(DR,1)}\\;;\\;\\;CMV/360=${T(DC,1)}\\;\\text{por dia}`},
    {t:'PMR · receber', d:'$PMR=\\frac{CR}{R}\\cdot360$', cap:`Os clientes pagam em média <b>${PMR} dias</b> depois da venda: R$ ${f(DR,1)} mi por dia × ${PMR} = <b>R$ ${mil(AR)} mi</b> de contas a receber (duplicatas). É dinheiro vendido, não recebido: o tomador o financia sozinho até o cliente pagar.`,
      sym:[['CR','contas a receber (saldo médio)'],['R','receita anual'],['PMR','dias de venda a receber']], ex:`PMR=${T(AR,0)}/${T(REC,0)}\\times360=${PMR}\\;;\\;\\;CR=${T(DR,1)}\\times${PMR}=${T(AR,0)}`},
    {t:'PME · estoque', d:'$PME=\\frac{E}{CMV}\\cdot360$', cap:`A mercadoria fica <b>${PME} dias</b> no estoque antes de ser vendida: R$ ${f(DC,1)} mi de CMV por dia × ${PME} = <b>R$ ${mil(EST)} mi</b> parados. Quanto maior o prazo de estoque, mais caixa preso e mais risco de obsolescência.`,
      sym:[['E','estoque médio'],['CMV','custo da mercadoria vendida no ano'],['PME','dias de CMV em estoque']], ex:`PME=${T(EST,0)}/${T(CMV,0)}\\times360=${PME}\\;;\\;\\;E=${T(DC,1)}\\times${PME}=${T(EST,0)}`},
    {t:'PMP · pagar', d:'$PMP=\\frac{F}{CMV}\\cdot360$', cap:`Os fornecedores financiam parte do ciclo: o tomador os paga em <b>${PMP} dias</b>, o que representa R$ ${f(DC,1)} × ${PMP} = <b>R$ ${mil(FOR)} mi</b> de dívida sem juros explícitos. Esse prazo reduz a necessidade de capital de giro e deve ser negociado com cuidado: alongar demais pode custar desconto ou fornecimento.`,
      sym:[['F','fornecedores a pagar (saldo médio)'],['PMP','dias de CMV a pagar']], ex:`PMP=${T(FOR,0)}/${T(CMV,0)}\\times360=${PMP}\\;;\\;\\;F=${T(DC,1)}\\times${PMP}=${T(FOR,0)}`},
    {t:'CCC e necessidade', d:'$CCC=PMR+PME-PMP$', cap:`O <b>CCC</b> soma o que o tomador espera para receber e o que o estoque fica parado, menos o que o fornecedor financia: <b>${PMR} + ${PME} − ${PMP} = ${C0} dias</b> com o caixa descoberto. Em reais, a <b>necessidade de capital de giro</b> é recebíveis mais estoque menos fornecedores: <b>R$ ${mil(AR)} + ${mil(EST)} − ${mil(FOR)} = R$ ${mil(N0)} mi</b>.`,
      sym:[['CCC','ciclo de conversão de caixa, em dias'],['NCG=CR+E-F','necessidade de capital de giro, R$ mi'],['\\partial NCG/\\partial PMR','R$ 10 mi a mais de NCG por dia de PMR']], ex:`CCC=${PMR}+${PME}-${PMP}=${C0}\\;;\\;\\;NCG=${T(AR,0)}+${T(EST,0)}-${T(FOR,0)}=${T(N0,0)}`},
    {t:'Limite do banco', d:'$L=\\theta\\cdot NCG$', cap:`O banco não financia toda a NCG: o tomador usa ${100-FIN} % de recursos próprios. O <b>limite</b> sugerido é ${FIN} % de R$ ${mil(N0)} = <b>R$ ${mil(L0)} mi</b>, a ${TX} % a.a. (custo de R$ ${f(cust(L0))} mi) e perda esperada de R$ ${f(perda(L0))} mi. Se os clientes demorarem <b>+${DPMR} dias</b> para pagar, a NCG vai a R$ ${mil(N1)} mi e o limite pedido sobe <b>R$ ${f(L1-L0,0)} mi</b>: o tomador pede mais crédito para financiar o mesmo negócio.`,
      sym:[['L','limite de capital de giro'],['\\theta','parcela da NCG financiada pelo banco'],['PD,\\;LGD','probabilidade de inadimplência e perda dado o default']], ex:`L=0{,}70\\times${T(N0,0)}=${T(L0,0)}\\;;\\;\\;L_{PMR+15}=0{,}70\\times${T(N1,0)}=${T(L1,0)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'\\text{giro diário}=\\frac{R}{360}\\;,\\qquad \\frac{CMV}{360}', lbl:'a base de cálculo dos prazos: receita para o PMR, CMV para estoque e fornecedores'},
    {n:1, tex:'PMR=\\frac{CR}{R}\\cdot360', lbl:'prazo médio de recebimento'},
    {n:2, tex:'PME=\\frac{E}{CMV}\\cdot360', lbl:'prazo médio de estoque'},
    {n:3, tex:'PMP=\\frac{F}{CMV}\\cdot360', lbl:'prazo médio de pagamento'},
    {n:4, tex:'CCC=PMR+PME-PMP', lbl:'ciclo de conversão de caixa, em dias', hot:[1,2,3,4]},
    {n:4, tex:'NCG=CR+E-F', lbl:'necessidade de capital de giro em reais'},
    {n:5, tex:'L=\\theta\\cdot NCG\\;,\\qquad EL=L\\cdot PD\\cdot LGD', lbl:'limite do banco e perda esperada sobre o limite', hot:[4,5]}
  ],
  charts:[
    {name:'NCG e limite × PMR', prov:'calc', note:`<b>Cálculo exato</b> de NCG = ${f(DR,1)} × PMR + ${f(DC,1)} × (PME − PMP) e limite = ${FIN} % da NCG, com PME = ${PME} e PMP = ${PMP} (R$ mi, distribuidora fictícia). Cada dia a mais de PMR consome R$ ${f(DR,1)} mi de caixa, e R$ ${f(DR*FIN/100,1)} mi de limite bancário. Os pontos marcam PMR de ${PMR} e ${PMR+DPMR} dias.`,
      fn: api => {
        const xs = []; for (let d=30; d<=90; d+=5) xs.push(d);
        return DL.C.lines({series:[
            {name:'NCG do tomador', pts:xs.map(d=>[d,ncg(d,PME,PMP)]), col:DL.SER[0]},
            {name:`limite do banco (${FIN} % da NCG)`, pts:xs.map(d=>[d,lim(ncg(d,PME,PMP))]), col:DL.SER[2]}
          ], xmin:30, xmax:90, ymin:0, ymax:1100, xl:'prazo médio de recebimento, PMR (dias)', yl:'R$ mi', xf:v=>String(v), yf:v=>String(v), tf:v=>f(v,0),
          points:[{x:PMR,y:N0,label:`${PMR} dias: NCG ${f(N0,0)}`,dx:-8,dy:-10,align:'right'},{x:PMR+DPMR,y:N1,label:`${PMR+DPMR} dias: ${f(N1,0)}`,dx:-8,dy:-10,align:'right'},{x:PMR,y:L0,label:`limite ${f(L0,0)}`,dx:8,dy:16,col:DL.SER[2]},{x:PMR+DPMR,y:L1,label:`${f(L1,0)}`,dx:8,dy:16,col:DL.SER[2]}]})(api);
      }},
    {name:'Limite por cenário de prazos', prov:'calc', note:`<b>Cálculo exato</b> do limite de capital de giro (${FIN} % da NCG, R$ mi) em quatro cenários de prazos. Alongar o PMR em ${DPMR} dias exige R$ ${f(L1-L0,0)} mi a mais de limite; encurtar o estoque em 10 dias ou alongar o PMP em ${DPMR} dias reduz a necessidade. O rótulo mostra o CCC em dias de cada cenário.`,
      fn: api => DL.C.bars({cats:SCN.map(s=>`${s.n} · CCC ${ccc(s.r,s.e,s.p)} d`), series:[{name:'limite de capital de giro (R$ mi)', vals:SCN.map(s=>lim(ncg(s.r,s.e,s.p))), col:DL.SER[0]}], min:0, max:700, dec:0, hl:[1], xl:'limite sugerido (R$ mi)', catHead:'Cenário', ref:{v:L0,label:`base ${f(L0,0)}`}, axf:v=>api.nf(v,0),
        tipx:i=>`NCG R$ ${f(ncg(SCN[i].r,SCN[i].e,SCN[i].p),0)} mi · custo ${f(cust(lim(ncg(SCN[i].r,SCN[i].e,SCN[i].p))))}/ano<br>perda esperada ${f(perda(lim(ncg(SCN[i].r,SCN[i].e,SCN[i].p))))} mi`})(api)}
  ],
  cards:{
    oque:'O <b>ciclo de conversão de caixa</b> (cash conversion cycle) mede quantos dias o caixa fica preso entre pagar o fornecedor e receber do cliente: prazo médio de recebimento + de estoque − de pagamento. Multiplicado pelo giro diário, vira a <b>necessidade de capital de giro</b>.',
    intuicao:'O ciclo é um empréstimo involuntário que o tomador faz aos clientes e ao estoque. Cada dia a mais é um dia de vendas que alguém precisa financiar: ou o dono, ou o banco.',
    quando:'Na análise de limite de capital de giro, na revisão de crédito de tomadores com prazos esticados, e em orçamento e projeção de caixa. Um CCC subindo sem crescimento de vendas é sinal de alerta de crédito.',
    limite:'Usa saldos médios e prazos em dias, sem sazonalidade: a NCG de pico pode ser bem maior que a média. A conta mistura bases (PMR sobre receita, PME e PMP sobre CMV). O limite de 70 % da NCG é uma regra do exemplo; o banco real olha garantias, fluxo e rating.',
    custo:'Esforço baixo: balanço e DRE do tomador, mais o aging de recebíveis para provar o prazo. O difícil é separar o prazo contratual do prazo efetivo (atrasos) e olhar vários trimestres.'
  },
  refs:[
    {k:'read', t:'Alexander, J. (2018). Financial Planning & Analysis and Performance Management. Wiley.'}
  ],
  books:[['alexander','Capital de giro, ciclo de caixa e planejamento de liquidez'],['koller','Capital de giro como parte do capital investido'],['bessis','Perda esperada (PD, LGD, EAD) de uma linha de crédito']]
});
})();
