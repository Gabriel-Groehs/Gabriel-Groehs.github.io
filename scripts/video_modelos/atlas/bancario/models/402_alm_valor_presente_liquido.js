/* Valor Presente Líquido (VPL, NPV) — Fisher (1930); regra de decisão de Hirshleifer (1958).
   Exemplo: plataforma de crédito consignado digital, I0 = 40 (R$ mi), seis fluxos incrementais, TMA = 16% a.a. */
(function(){
const I0 = 40, CF = [8,12,14,15,15,15], R = .16;
const npv = r => -I0 + CF.reduce((s,c,i)=>s+c/Math.pow(1+r,i+1),0);
const DF = [1, ...CF.map((_,i)=>1/Math.pow(1+R,i+1))];
const PV = [-I0, ...CF.map((c,i)=>c*DF[i+1])];
const CUM = PV.reduce((a,v)=>{ a.push((a.length?a[a.length-1]:0)+v); return a; },[]);
const nf = (v,d=1)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}).format(v);
const sgn = (v,d=1)=>(v<0?'−':'+')+nf(Math.abs(v),d);

DL.model({
  id:'valor_presente_liquido', name:'Valor Presente Líquido', full:'VPL (NPV, net present value): valor criado acima do custo de capital', year:1930,
  authors:'Irving Fisher', venue:'The Theory of Interest (Macmillan)',
  fam:'alm', tipo:'sup', apps:['tab'],
  summary:'Um projeto só cria valor se devolve mais do que o capital custa. O VPL traz cada fluxo para reais de hoje, desconta o investimento e responde em reais: aprovar ou não.',
  diaTitle:'linha do tempo, desconto e cascata do VPL de um projeto bancário',
  vb:'0 0 960 500',
  legend:['box','op','edge'],
  diagram: D => {
    const sb = D.sb, cx = [330,414,498,582,666,750,834], b0 = 120, sA = 2, z = 340, sW = 3.4;
    const rect = (x,y,w,h,o,op) => `<rect class="gr" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${Math.max(1,h).toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity="${op||.85}" ${D.dat(o)}/>`;
    // anatomia do fluxo do ano 4
    const AN = [['margem financeira',36,'+36,0'],['tarifas',2,'+2,0'],['custos operacionais',6,'−6,0'],['perda esperada',4.7,'−4,7'],['IR/CSLL (45%)',12.3,'−12,3']];
    let an = '';
    AN.forEach((r,i)=>{ const y = 66+i*24;
      an += D.txt(26,y,r[0],{c:'t2',a:'start',s:1,n:1,size:11}) + rect(140,y-10,r[1]*1.2,12,{s:1,n:1},i<2?.85:.4) + D.txt(226,y,r[2],{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11}); });
    // DF mini curva
    const dx = t => 40+t*30, dy = d => 462-d*66;
    const dcur = 'M'+[0,1,2,3,4,5,6].map(t=>`${dx(t)} ${dy(1/Math.pow(1+R,t)).toFixed(1)}`).join(' L');
    // cascata
    let wf = '';
    PV.forEach((v,t)=>{ const a = t?CUM[t-1]:0, b = CUM[t], y1 = z-Math.max(a,b)*sW, y2 = z-Math.min(a,b)*sW;
      wf += rect(cx[t]-20,y1,40,y2-y1,{s:4,n:4},t===0?.5:.85);
      if (t<6) wf += D.edge([[cx[t]+20,+(z-b*sW).toFixed(1)],[cx[t+1]-20,+(z-b*sW).toFixed(1)]],{s:4,n:4,hot:[],dash:true,noarrow:true,flow:false,r:0});
      if (t<6) wf += D.txt(cx[t]+24,+(z-b*sW+(t===5?14:-5)).toFixed(1),sgn(b),{c:'tm',a:'start',s:4,n:4,hot:[4],size:10.5});
    });
    return `
    <!-- ANATOMIA DO FLUXO -->
    ${D.plate({x:16,y:36,w:216,h:244,label:'FLUXO INCREMENTAL · ANO 4',s:1,n:1,hot:[1]})}
    ${an}
    ${D.edge([[26,176],[226,176]],{s:1,n:1,hot:[],noarrow:true,flow:false})}
    ${D.txt(26,196,'= fluxo do ano 4',{c:'t1',a:'start',s:1,n:1,hot:[1],size:12.5})}
    ${D.txt(226,196,'15,0',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:12.5})}
    ${D.txt(26,226,'PE = PD × LGD × EAD',{c:'tm',a:'start',s:1,n:1,size:11})}
    ${D.txt(26,244,'   = 2% × 50% × 470',{c:'tm',a:'start',s:1,n:1,size:11})}
    ${D.txt(26,266,'LAIR 27,3 · alíquota 45%',{c:'t2',a:'start',s:1,n:1,size:11})}
    <!-- TAXA MÍNIMA -->
    ${D.plate({x:16,y:296,w:216,h:194,label:'TAXA MÍNIMA (TMA)',s:2,n:2,hot:[2]})}
    ${D.box({x:28,y:320,w:192,h:44,t:'TMA = 16,0% a.a.',sub:'custo do capital alocado',c:'dark',s:2,n:2,fs:15})}
    ${D.edge([[40,464],[226,464]],{s:2,n:2,hot:[],noarrow:true,flow:false})}
    ${D.curve(dcur,{s:2,n:2,hot:[2],w:2.4})}
    ${[0,1,2,3,4,5,6].map(t=>`<g class="nu" ${D.dat({s:2,n:2,hot:[]})}><circle cx="${dx(t)}" cy="${dy(1/Math.pow(1+R,t)).toFixed(1)}" r="3.4"/></g>`).join('')}
    ${D.txt(222,392,'DF(t) = 1,16⁻ᵗ',{c:'tmb',a:'end',s:2,n:2,hot:[2],size:11.5})}
    ${D.txt(40,480,'t = 0',{c:'t2',s:2,n:2,size:10.5})}${D.txt(226,480,'6 anos',{c:'t2',a:'end',s:2,n:2,size:10.5})}
    ${D.txt(226,452,'0,410',{c:'tm',a:'end',s:2,n:2,size:10.5})}
    <!-- LINHA DO TEMPO -->
    ${D.plate({x:252,y:36,w:692,h:244,label:'LINHA DO TEMPO DO PROJETO (R$ mi)',s:0,n:0,hot:[0]})}
    ${D.edge([[298,b0],[870,b0]],{s:0,n:0,noarrow:true,flow:false})}
    ${rect(cx[0]-20,b0,40,I0*sA,{s:0,n:0})}
    ${D.txt(356,194,'−40',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:12.5})}
    ${D.txt(cx[0],110,'t = 0',{c:'t2',s:0,n:0,size:11})}
    ${CF.map((v,i)=>rect(cx[i+1]-20,b0-v*sA,40,v*sA,{s:0,n:0})+D.txt(cx[i+1],b0-v*sA-6,'+'+v,{c:'tmb',s:0,n:0,hot:[0],size:12})+D.txt(cx[i+1],137,'t = '+(i+1),{c:'t2',s:0,n:0,size:11})+D.edge([[cx[i+1],143],[cx[i+1],214]],{s:2,n:2,hot:[],flow:false})).join('')}
    ${D.txt(906,96,'Σ CF = 79',{c:'tmb',s:0,n:0,hot:[0],size:12})}
    ${D.txt(906,112,'nominal',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(274,214,sb('DF','t'),{c:'tmb',s:2,n:2,hot:[2],size:12.5})}
    ${D.txt(274,261,sb('PV','t'),{c:'tmb',s:3,n:3,hot:[3],size:12.5})}
    ${D.edge([[232,342],[244,342],[244,229],[297,229]],{s:2,n:2})}
    ${DF.map((d,t)=>D.box({x:cx[t]-32,y:214,w:64,h:22,t:nf(d,3),fs:11.5,rx:4,s:2,n:2,badge:t===0})).join('')}
    ${PV.map((v,t)=>D.box({x:cx[t]-32,y:244,w:64,h:22,t:(v<0?'−':'')+nf(Math.abs(v),2),fs:11.5,rx:4,s:3,n:3,badge:t===0})).join('')}
    ${D.txt(906,236,'Σ PV = 46,37',{c:'tmb',s:3,n:3,hot:[3],size:12})}
    ${D.txt(906,254,'a valor de hoje',{c:'t2',s:3,n:3,size:10.5})}
    <!-- CASCATA -->
    ${D.plate({x:252,y:296,w:692,h:194,label:'CASCATA DO VPL: SALDO DESCONTADO (R$ mi)',s:4,n:4,hot:[4]})}
    ${D.edge([[292,z],[938,z]],{s:4,n:4,hot:[],dash:true,noarrow:true,flow:false})}
    ${D.txt(284,z+4,'0',{c:'tm',a:'end',s:4,n:4,size:11})}
    ${wf}
    ${rect(896,z-CUM[6]*sW,40,CUM[6]*sW,{s:4,n:6,hot:[4,6]})}
    ${D.txt(916,z+16,'VPL',{c:'tmb',s:4,n:6,hot:[6],size:11.5})}
    ${D.txt(916,z-CUM[6]*sW-6,'+6,37',{c:'tmb',s:4,n:6,hot:[6],size:12})}
    <g class="nu" ${D.dat({s:5,n:5})}><circle cx="${cx[5]}" cy="${z}" r="5.5"/></g>
    ${D.edge([[cx[5],368],[cx[5],398],[780,398]],{s:5,n:5,noarrow:true,r:5})}
    ${D.box({x:780,y:378,w:156,h:40,t:'payback ≈ 4,97 anos',sub:'descontado a 16% a.a.',fs:13,s:5,n:5})}
    ${D.box({x:780,y:430,w:156,h:44,t:'VPL > 0 ⇒ aprovar',sub:'IL 1,16 · TIR 21,2%',fs:13.5,c:'dark',s:6,n:6})}
    `;
  },
  steps:[
    {t:'Fluxos do projeto', d:'$-I_0$ e $CF_1,\\dots,CF_6$', cap:'O banco investe 40 milhões hoje numa plataforma de consignado digital e espera fluxos de 8 a 15 milhões por ano, durante seis anos. Somados sem desconto dão 79, mas reais de datas diferentes não se somam.',
      ex:'\\textstyle\\sum CF_t=79\\;\\text{ contra }\\;I_0=40\\;(\\text{R\\$ mi})'},
    {t:'Fluxo incremental', d:'receita − custo − PE − IR', cap:'Cada fluxo é incremental e depois de impostos: margem financeira e tarifas, menos custos, perda esperada (PD × LGD × EAD) e IR/CSLL de 45%. No ano 4: (36 + 2 − 6 − 4,7) × 0,55 = 15 milhões.',
      ex:'PE=0{,}02\\times0{,}50\\times470=4{,}7'},
    {t:'Taxa mínima', d:'TMA = 16% a.a.', cap:'O desconto usa a taxa mínima de atratividade (TMA), o custo de oportunidade do capital que o banco aloca ao projeto. A 16% ao ano, um real do ano 6 vale 0,41 hoje.',
      ex:'DF_6=1/1{,}16^{6}=0{,}410'},
    {t:'Valor presente', d:'$PV_t=CF_t\\cdot DF_t$', cap:'Cada fluxo é trazido para reais de hoje. Os 79 milhões nominais viram 46,37 milhões em valor presente, contra 40 investidos.',
      ex:'PV_3=14/1{,}16^{3}=8{,}97'},
    {t:'Cascata do VPL', d:'$-I_0+\\sum PV_t$', cap:'A cascata parte de −40 e sobe a cada valor presente. O saldo final é o VPL: 6,37 milhões de valor criado além da remuneração exigida de 16% ao ano.',
      ex:'VPL=-40+46{,}37=6{,}37'},
    {t:'Payback descontado', d:'saldo cruza zero', cap:'O ponto em que o saldo descontado cruza zero é o payback descontado, 4,97 anos. Ele mede prazo de recuperação e risco de liquidez, mas ignora o que vem depois: quem decide é o VPL.',
      ex:'t^*=4+6{,}93/7{,}14\\approx4{,}97\\text{ anos}'},
    {t:'Regra de decisão', d:'VPL > 0 ⇒ aprovar', cap:'VPL positivo significa que o projeto paga a TMA e ainda sobra valor: aprova-se. O índice de lucratividade (1,16) e a TIR de 21,2% contam a mesma história, mas só o VPL mede o valor em reais e soma entre projetos.',
      ex:'IL=46{,}37/40=1{,}16\\qquad TIR=21{,}2\\%>16\\%'}
  ],
  fm:[
    {n:0, tex:'VPL=-I_0+\\sum_{t=1}^{N}\\frac{CF_t}{(1+r)^{t}}', lbl:'valor presente líquido'},
    {n:1, tex:'CF_t=(MF_t+T_t-C_t-PE_t)\\,(1-\\tau)', lbl:'fluxo incremental: margem, tarifas, custos, perda esperada, IR/CSLL'},
    {n:2, tex:'DF_t=(1+TMA)^{-t}', lbl:'fator de desconto à taxa mínima de atratividade'},
    {n:3, tex:'PV_t=CF_t\\cdot DF_t', lbl:'valor presente de cada fluxo'},
    {n:4, tex:'S_k=-I_0+\\sum_{t=1}^{k}PV_t,\\qquad VPL=S_N', lbl:'saldo descontado acumulado (a cascata)'},
    {n:5, tex:'t^*=(k-1)+\\frac{|S_{k-1}|}{PV_k},\\;\\; S_{k-1}<0\\le S_k', lbl:'payback descontado: onde o saldo cruza zero'},
    {n:6, tex:'VPL>0\\iff IL=\\frac{\\sum_t PV_t}{I_0}>1', lbl:'regra de decisão'}
  ],
  charts:[
    {name:'Saldo descontado', prov:'calc', note:'Saldo −I₀ + Σ PV até cada ano, calculado com os fluxos do exemplo a 12%, 16% e 20% ao ano. Onde a curva cruza zero está o payback descontado; o ponto final de cada curva é o VPL.',
      fn: api => {
        const mk = r => { let s = -I0; const p = [[0,s]]; CF.forEach((c,i)=>{ s += c/Math.pow(1+r,i+1); p.push([i+1,s]); }); return p; };
        return DL.C.lines({xmin:0, xmax:6, ymin:-45, ymax:15, xl:'ano', yl:'saldo descontado (R$ mi)', xt:[0,1,2,3,4,5,6], yt:[-40,-30,-20,-10,0,10],
          yf:v=>api.nf(v,0).replace('-','−'), tf:v=>api.nf(v,2), l:50, endLabels:true,
          series:[{name:'r = 12%', pts:mk(.12), col:DL.SER[2], ldy:-4},{name:'r = 16%', pts:mk(.16), col:DL.SER[0], ldy:6},{name:'r = 20%', pts:mk(.20), col:DL.SER[1], ldy:12}]})(api);
      }},
    {name:'Perfil do VPL', prov:'calc', note:'VPL do projeto em função da taxa de desconto. A 16% (TMA) o VPL é 6,37 milhões; ele cai com a taxa e zera em 21,2%, a taxa interna de retorno.',
      fn: api => {
        const rs = Array.from({length:71},(_,i)=>i*.5);
        return DL.C.lines({xmin:0, xmax:35, ymin:-15, ymax:45, xl:'taxa de desconto (% a.a.)', yl:'VPL (R$ mi)', xt:[0,5,10,15,20,25,30,35], yt:[-10,0,10,20,30,40],
          yf:v=>api.nf(v,0).replace('-','−'), tf:v=>api.nf(v,2), xf:v=>api.nf(v,0), l:50, marks:[{x:16, label:'TMA 16%'},{x:21.2, label:'TIR'}],
          points:[{x:16, y:npv(.16), col:DL.SER[0], label:'6,37'}],
          series:[{name:'VPL(r)', pts:rs.map(r=>[r, npv(r/100)]), col:DL.SER[0]}]})(api);
      }}
  ],
  cards:{
    oque:'Soma dos fluxos de caixa de um projeto trazidos a valor presente pela taxa mínima de atratividade, menos o investimento inicial: o <b>valor criado</b> em reais de hoje.',
    intuicao:'O VPL é o que sobra depois de pagar o capital pelo seu custo. Zero quer dizer que o projeto só empata com a alternativa; positivo, que ele cria valor.',
    quando:'Aprovação de projetos e produtos bancários (canais digitais, novas linhas de crédito, aquisições de carteira), priorização de investimentos e alocação de capital com RAROC.',
    limite:'Depende de fluxos projetados e de uma taxa única; ignora a flexibilidade gerencial (opções reais) e pode esconder risco de prazo, que o payback descontado ajuda a ver.',
    custo:'Cálculo O(N) por cenário; o esforço está em projetar margem, custos, perda esperada e capital alocado de forma incremental e consistente.'
  },
  refs:[
    {k:'paper', t:'Fisher, I. (1930). The Theory of Interest. New York: Macmillan.', u:'https://oll.libertyfund.org/title/fisher-the-theory-of-interest'},
    {k:'paper', t:'Hirshleifer, J. (1958). On the theory of optimal investment decision. Journal of Political Economy, 66(4), 329–352.', u:'https://doi.org/10.1086/258057'},
    {k:'paper', t:'Dean, J. (1951). Capital Budgeting. New York: Columbia University Press.'},
    {k:'read', t:'Brealey, R. A.; Myers, S. C.; Allen, F. Principles of Corporate Finance. New York: McGraw-Hill (caps. 2 e 5: valor presente e VPL).'}
  ],
  books:[]
});
})();
