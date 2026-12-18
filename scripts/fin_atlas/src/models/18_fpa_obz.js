/* Orçamento base zero — Pyhrr (1970), "Zero-Base Budgeting", Harvard Business Review 48(6), 111–121.
   Exemplo bancário: estrutura de despesas administrativas do Banco, R$ mi. Receitas totais 1.000; base do ano anterior 620 (índice de eficiência 62,0 %);
   12 pacotes de decisão (custo, benefício esperado = receita gerada ou perda evitada); teto de despesas 560. Obrigatório (risco, compliance e PLD) entra primeiro;
   o resto por razão benefício/custo até o teto.
   Conferido em Python: pedidos 655; financiados 560 (benefício 1.495 de 1.567); fora do teto 95 de custo e 72 de benefício; eficiência 56,0 % (60,3 % se perder todo o benefício cortado). */
(function(){
const REC = 1000, BASE = 620, TETO = 560;
const PK = [
  {n:'Risco, compliance e PLD',  s:'Risco/PLD',     c:60,  b:180, m:true},
  {n:'Tecnologia: núcleo',       s:'Tec. núcleo',   c:110, b:330},
  {n:'Agências: rede mínima',    s:'Ag. mínima',    c:100, b:250},
  {n:'Crédito: originação',      s:'Crédito',       c:80,  b:320},
  {n:'Cobrança e recuperação',   s:'Cobrança',      c:30,  b:120},
  {n:'Operações e back-office',  s:'Operações',     c:70,  b:140},
  {n:'Tecnologia: digital',      s:'Tec. digital',  c:50,  b:85},
  {n:'Agências: rede ampliada',  s:'Ag. ampliada',  c:25,  b:28},
  {n:'Marketing e campanhas',    s:'Marketing',     c:35,  b:42},
  {n:'Eventos e patrocínios',    s:'Eventos',       c:25,  b:18},
  {n:'Consultorias e estudos',   s:'Consultorias',  c:20,  b:16},
  {n:'Expansão de agências',     s:'Expansão',      c:50,  b:38}
];
PK.forEach((p,i)=>{ p.id = i+1; p.r = p.b/p.c; });
const ORD = PK.slice().sort((a,b)=> (b.m?1:0)-(a.m?1:0) || b.r-a.r || a.c-b.c);
let cum = 0; ORD.forEach((p,i)=>{ cum += p.c; p.cum = cum; p.rank = i+1; });
ORD.forEach(p=>{ p.fin = p.cum <= TETO; });
const PED = ORD.reduce((a,p)=>a+p.c,0), BT = ORD.reduce((a,p)=>a+p.b,0);
const FIN = ORD.filter(p=>p.fin), OUT = ORD.filter(p=>!p.fin);
const cF = FIN.reduce((a,p)=>a+p.c,0), bF = FIN.reduce((a,p)=>a+p.b,0), cO = OUT.reduce((a,p)=>a+p.c,0), bO = OUT.reduce((a,p)=>a+p.b,0);
const ieB = BASE/REC*100, ieO = cF/REC*100, ieA = cF/(REC-bO)*100;
const f = (v,d=1)=>v.toFixed(d).replace('.',','), sg = (v,d=1)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const tx = (v,d=1)=>f(v,d).replace(',','{,}');
const tm = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'\\,');

DL.model({
  id:'obz', name:'Orçamento base zero', full:'Orçamento base zero (zero-base budgeting) da estrutura de custos do banco', year:1970,
  authors:'Peter A. Pyhrr', venue:'Harvard Business Review',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`Cada gestor justifica as despesas do zero, em pacotes de decisão com custo e benefício. Os pacotes são ranqueados e financiados até o teto, e o corte vem do ranking, não de um percentual igual para todos.`,
  diaTitle:'despesas do Banco · pacotes de decisão ranqueados · teto e índice de eficiência',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'tm',a:'end',s,n,size:10.5}, o));
    const L = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'t1',a:'start',s,n,size:10.5}, o));
    const rule = (x1,x2,y,s,n)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#9aa7b5" ${D.dat({s,n,hot:[]})}/>`;
    const hl = (x,y,w,h,n)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:n,n,hot:[n]})}/>`;
    let g = '';
    /* ---------- A: pacotes ---------- */
    { const t = T(0,0), l = L(0,0);
      g += D.plate({x:18,y:30,w:300,h:250,label:'PACOTES DE DECISÃO',tw:170,s:0,n:0});
      g += l(34,56,'Pacote (por unidade)',{c:'tm'}) + t(256,56,'custo') + t(304,56,'benef.');
      g += hl(28,64,284,16,0);
      PK.forEach((p,i)=>{ const y = 76+i*16.5; g += l(34,y,`${p.id}. ${p.n}`,{c:p.m?'t1':'tm',size:10.5,hot:i===0?[0]:[]}) + t(256,y,String(p.c),{hot:i===0?[0]:[]}) + t(304,y,String(p.b),{hot:i===0?[0]:[]}); });
      g += rule(34,308,265,0,0);
      g += l(34,279,`Σ pedidos ${PED} · ano anterior ${BASE} · custo e benefício em R$ mi`,{c:'t2',size:10});
      g += B(18,30,0); }
    /* ---------- B: custo-benefício ---------- */
    g += D.edge([[318,155],[338,155]],{s:1,n:1,flow:false});
    { const t = T(1,1), l = L(1,1), bx = 464, sc = 30;
      g += D.plate({x:338,y:30,w:310,h:250,label:'RAZÃO BENEFÍCIO ÷ CUSTO',tw:200,s:1,n:1});
      g += l(354,56,'pacote',{c:'tm'}) + t(630,56,'r = b ÷ c');
      PK.forEach((p,i)=>{ const y = 76+i*16.5;
        g += l(354,y,`${p.id}. ${p.s}`,{c:'tm',size:10.5});
        g += `<rect class="gr" x="${bx}" y="${y-9}" width="${(p.r*sc).toFixed(1)}" height="10" rx="2" fill="${p.m?'#9aa7b5':'var(--bc)'}" fill-opacity=".85" ${D.dat({s:1,n:1,hot:[1]})}/>`;
        g += t(630,y,f(p.r,2),{c:'tmb'}); });
      g += `<line x1="${bx+30}" y1="64" x2="${bx+30}" y2="262" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:1,n:1,hot:[]})}/>`;
      g += l(354,279,'tracejado: r = 1 (o pacote devolve o que custa) · cinza: obrigatório',{c:'t2',size:10});
      g += B(338,30,1); }
    /* ---------- C: ranking e corte ---------- */
    g += D.edge([[648,155],[668,155]],{s:2,n:2,flow:false});
    { const t = T(2,2), l = L(2,2);
      g += D.plate({x:668,y:30,w:274,h:250,label:'RANKING E TETO',tw:122,s:2,n:2});
      g += l(684,56,'#',{c:'tm'}) + l(704,56,'pacote',{c:'tm'}) + t(850,56,'custo') + t(930,56,'acumulado');
      ORD.forEach((p,i)=>{ const y = 76+i*14.5 + (i>=FIN.length?17:0);
        g += l(684,y,String(p.rank),{c:p.fin?'t1':'tm'}) + l(704,y,p.s,{c:p.fin?'t1':'tm'}) + t(850,y,String(p.c),{c:p.fin?'tmb':'tm'}) + t(930,y,String(p.cum),{c:p.fin?'tmb':'tm',hot:p.fin&&i===FIN.length-1?[2]:[]}); });
      const yl = 76+(FIN.length-1)*14.5+8;
      g += `<line x1="684" y1="${yl}" x2="930" y2="${yl}" stroke="#5f6b78" stroke-width="1.4" stroke-dasharray="5 3" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      g += D.txt(930,yl+11,`teto ${TETO}`,{c:'tmb',a:'end',s:2,n:2,size:10,hot:[2]});
      g += hl(678,yl-16,258,15,2);
      g += l(684,272,'obrigatório primeiro, depois maior r',{c:'t2',size:10});
      g += B(668,30,2); }
    /* ---------- D: corte no teto ---------- */
    g += D.edge([[420,280],[420,300]],{s:3,n:3,flow:false});
    { const t = T(3,3), l = L(3,3), x0 = 36, sc = 400/700, y0 = 346, h = 26;
      g += D.plate({x:18,y:300,w:440,h:240,label:`TETO DE R$ ${TETO} MI · O QUE FICA DE FORA`,tw:340,s:3,n:3});
      g += l(34,328,'custo acumulado na ordem do ranking, R$ mi',{c:'tm'});
      let a = 0;
      ORD.forEach((p,i)=>{ const w = p.c*sc, x = x0+a*sc; a += p.c;
        g += `<rect class="gr" x="${x.toFixed(1)}" y="${y0}" width="${(w-1).toFixed(1)}" height="${h}" rx="2" fill="${p.fin?'var(--bc)':'#cfd6de'}" fill-opacity="${p.fin?(i%2?.62:.85):.9}" ${D.dat({s:3,n:3,hot:[3]})}/>`;
        if (w>=16) g += D.txt((x+w/2-.5).toFixed(1),y0+17,String(p.rank),{c:p.fin?'tmb':'tm',s:3,n:3,size:10}); });
      const xT = x0+TETO*sc, xB = x0+BASE*sc;
      g += `<line x1="${xT.toFixed(1)}" y1="${y0-8}" x2="${xT.toFixed(1)}" y2="${y0+h+8}" stroke="#5f6b78" stroke-width="1.6" ${D.dat({s:3,n:3,hot:[]})}/>`;
      g += `<line x1="${xB.toFixed(1)}" y1="${y0-8}" x2="${xB.toFixed(1)}" y2="${y0+h+8}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:3,n:3,hot:[]})}/>`;
      g += D.txt(xT-4,y0+h+22,`teto ${TETO}`,{c:'tmb',a:'end',s:3,n:3,size:10.5}) + D.txt(452,y0-12,`ano anterior ${BASE}`,{c:'tm',a:'end',s:3,n:3,size:10.5});
      g += l(34,410,'Fora do teto',{c:'tm'}) + t(260,410,'custo') + t(340,410,'benefício') + t(440,410,'r');
      OUT.forEach((p,i)=>{ const y = 428+i*17; g += l(34,y,`${p.rank}. ${p.n}`,{c:'tm'}) + t(260,y,String(p.c)) + t(340,y,String(p.b)) + t(440,y,f(p.r,2)); });
      g += rule(34,448,479,3,3);
      g += l(34,495,'Soma dos cortes',{c:'t1'}) + t(260,495,String(cO),{c:'tmb',hot:[3]}) + t(340,495,String(bO),{c:'tmb',hot:[3]}) + t(440,495,f(bO/cO,2),{c:'tmb'});
      g += l(34,517,`economia líquida ${cO} − ${bO} = ${cO-bO} · cada R$ 1 de benefício cortado poupa R$ ${f(cO/bO,2)}`,{c:'t2',size:10});
      g += B(18,300,3); }
    /* ---------- E: eficiência ---------- */
    g += D.edge([[458,420],[478,420]],{s:4,n:4,flow:false});
    g += D.edge([[805,280],[805,300]],{s:4,n:4,flow:false});
    g += D.plate({x:478,y:300,w:464,h:240,label:'ÍNDICE DE EFICIÊNCIA · O QUE FICA',tw:290,s:4,n:4});
    { const t = T(4,4), l = L(4,4);
      g += D.plate({x:494,y:330,w:210,h:202,label:'DESPESAS ÷ RECEITAS',tw:166,dash:true,s:4,n:4});
      g += l(508,358,'Receitas',{c:'tm'}) + t(690,358,mil(REC));
      g += l(508,380,'Ano anterior',{c:'tm'}) + t(630,380,String(BASE)) + t(690,380,f(ieB)+' %');
      g += l(508,402,'Base zero',{c:'t1'}) + t(630,402,String(cF),{c:'tmb'}) + t(690,402,f(ieO)+' %',{c:'tmb',hot:[4]});
      g += hl(504,388,190,19,4);
      g += l(508,424,'Pior caso: perde todo o',{c:'t2',size:10}) + l(508,438,`benefício cortado (${bO})`,{c:'t2',size:10}) + t(690,438,f(ieA)+' %',{c:'tm',hot:[4]});
      g += D.bars({x:518,y:462,w:170,h:36,vals:[ieB,ieO,ieA],max:70,labels:['ant.','OBZ','pior'],vlabels:[f(ieB),f(ieO),f(ieA)],s:4,n:4,hot:[4],cols:(i)=>i===0?'#9aa7b5':'var(--bc)'});
      g += B(494,330,4); }
    { const t = T(5,5), l = L(5,5);
      g += D.plate({x:716,y:330,w:210,h:202,label:'O QUE O CORTE LEVA',tw:166,dash:true,s:5,n:5});
      g += l(730,354,'parcela retida do total pedido',{c:'t2',size:10});
      g += D.bars({x:748,y:384,w:140,h:76,vals:[cF/PED*100,bF/BT*100],max:100,gap:18,labels:['custo','benefício'],vlabels:[f(cF/PED*100)+' %',f(bF/BT*100)+' %'],s:5,n:5,hot:[5]});
      g += l(730,496,`custo −${f((1-cF/PED)*100)} %, benefício −${f((1-bF/BT)*100)} %`,{c:'t1',size:10.5});
      g += l(730,513,`${sg(cF-BASE,0)} contra o ano anterior (${sg((cF/BASE-1)*100)} %)`,{c:'t2',size:10});
      g += B(716,330,5); }
    return g;
  },
  steps:[
    {t:'Pacotes de decisão', d:'cada gestor justifica do zero', cap:`No <b>orçamento base zero</b> (zero-base budgeting) nada é herdado do ano anterior. Cada unidade do <b>Banco</b> propõe pacotes com <b>custo</b> e <b>benefício</b> esperado (receita gerada ou perda evitada). São ${PK.length} pacotes que pedem <b>R$ ${PED} mi</b>, enquanto o ano anterior gastou ${BASE}. Um pacote é obrigatório: risco, compliance e prevenção à lavagem de dinheiro (PLD).`,
      sym:[['c_j','custo anual do pacote j, R$ mi'],['b_j','benefício esperado do pacote'],['P=\\textstyle\\sum_j c_j','total pedido']], ex:`P=60+110+100+80+30+70+50+25+35+25+20+50=${PED}`},
    {t:'Custo e benefício', d:'razão benefício ÷ custo', cap:`Cada pacote é medido pela <b>razão benefício/custo</b>: crédito e cobrança (4,0x cada) devolvem muito por real gasto; eventos, consultorias e expansão ficam entre 0,7x e 0,8x e não pagam o que custam. O obrigatório entra mesmo sem esta conta, porque é exigência regulatória.`,
      sym:[['r_j=b_j/c_j','benefício por real de custo'],['r_j<1','o pacote devolve menos do que custa']], ex:`r_{cobr}=\\dfrac{120}{30}=${tx(PK[4].r,2)}\\;;\\;\\;r_{event}=\\dfrac{18}{25}=${tx(PK[9].r,2)}`},
    {t:'Ranking', d:'obrigatório primeiro, depois r', cap:`Os pacotes são ordenados: <b>obrigatórios</b> primeiro e depois pela razão r, do maior para o menor. A coluna do acumulado soma o custo na ordem do ranking. É essa ordem, e não um corte linear de 10 % em todas as áreas, que decide onde o dinheiro vai.`,
      sym:[['(1),(2),\\ldots','posição no ranking'],['C_{(m)}=\\textstyle\\sum_{i\\le m}c_{(i)}','custo acumulado até a posição m']], ex:`C_{(9)}=60+80+30+110+100+70+50+35+25=${ORD[8].cum}`},
    {t:'Corte no teto', d:'financia até C ≤ teto', cap:`Com o teto de <b>R$ ${TETO} mi</b>, o financiamento para quando o acumulado passaria do teto: ficam de fora ${OUT.map(p=>p.s.toLowerCase()).join(', ')}, que pedem <b>R$ ${cO} mi</b> e rendem ${bO}. O Banco poupa ${cO-bO} líquidos e mantém o que mais devolve. Cortes lineares tirariam também crédito e cobrança.`,
      sym:[['T','teto de despesas'],['F','conjunto de pacotes financiados'],['C_{(m)}\\le T','regra de financiamento']], ex:`C_{(9)}=${ORD[8].cum}\\le${TETO}<${ORD[9].cum}=C_{(10)}\\;\\Rightarrow\\;\\text{financia }9\\text{ pacotes}`},
    {t:'Índice de eficiência', d:'despesas ÷ receitas', cap:`O <b>índice de eficiência</b> compara despesas e receitas: o ano anterior ficou em <b>${f(ieB)} %</b> (${BASE} sobre ${mil(REC)}). Com o orçamento base zero a despesa fixa em <b>${cF}</b> e o índice cai para <b>${f(ieO)} %</b>. Se os pacotes cortados levassem toda a receita que prometiam, o pior caso seria ${f(ieA)} %.`,
      sym:[['IE=\\dfrac{Desp}{Rec}','índice de eficiência (quanto menor, melhor)'],['Rec^{adv}=Rec-b_{cort}','receita no pior caso']], ex:`IE=\\dfrac{${cF}}{${tm(REC)}}=${tx(ieO)}\\%\\;;\\;\\;IE^{adv}=\\dfrac{${cF}}{${tm(REC)}-${bO}}=${tx(ieA)}\\%`},
    {t:'Leitura', d:'o que o corte leva e o que deixa', cap:`O corte retira <b>${f((1-cF/PED)*100)} %</b> do custo pedido e só <b>${f((1-bF/BT)*100)} %</b> do benefício esperado: ficou com ${f(bF/BT*100)} % do benefício gastando ${f(cF/PED*100)} % do pedido. A despesa fica ${f(BASE-cF,0)} abaixo do ano anterior (${sg((cF/BASE-1)*100)} %). A cautela é que o benefício dos pacotes é estimado pelo gestor e precisa de auditoria.`,
      sym:[['\\rho_c=C_F/P','parcela do custo pedido que ficou'],['\\rho_b=B_F/B','parcela do benefício que ficou']], ex:`\\rho_c=\\dfrac{${cF}}{${PED}}=${tx(cF/PED*100)}\\%\\;;\\;\\;\\rho_b=\\dfrac{${tm(bF)}}{${tm(BT)}}=${tx(bF/BT*100)}\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'P=\\sum_{j}c_j\\;,\\qquad B=\\sum_{j}b_j', lbl:'custo total pedido e benefício total esperado'},
    {n:1, tex:'r_j=\\dfrac{b_j}{c_j}', lbl:'razão benefício ÷ custo de cada pacote'},
    {n:2, tex:'r_{(1)}\\ge r_{(2)}\\ge\\cdots\\ge r_{(n)}', lbl:'ranking (obrigatórios primeiro)'},
    {n:2, tex:'C_{(m)}=\\sum_{i=1}^{m}c_{(i)}', lbl:'custo acumulado na ordem do ranking'},
    {n:3, tex:'F=\\{(m):C_{(m)}\\le T\\}', lbl:'pacotes financiados até o teto', hot:[2,3]},
    {n:3, tex:'C_F=\\sum_{m\\in F}c_{(m)}\\;,\\qquad B_F=\\sum_{m\\in F}b_{(m)}', lbl:'custo e benefício financiados'},
    {n:4, tex:'IE=\\dfrac{Despesas}{Receitas}', lbl:'índice de eficiência'},
    {n:4, tex:'IE^{adv}=\\dfrac{C_F}{Receitas-b_{cortado}}', lbl:'pior caso: perde o benefício cortado', hot:[4,5]},
    {n:5, tex:'\\rho_c=\\dfrac{C_F}{P}\\;,\\qquad \\rho_b=\\dfrac{B_F}{B}', lbl:'parcela retida de custo e de benefício', hot:[3,5]}
  ],
  charts:[
    {name:'Ranking dos pacotes', prov:'calc', note:`<b>Cálculo exato</b> da razão benefício/custo de cada pacote sobre o exemplo (dados fictícios do Banco, R$ mi). A cor mostra o resultado do corte: azul = financiado até o teto de ${TETO}; cinza = fora. O pacote obrigatório (risco, compliance e PLD) entra antes do ranking, mesmo com r = ${f(PK[0].r,2)}. Os benefícios são estimativas dos gestores, usadas aqui como dado.`,
      fn: api => { const O = ORD.filter(p=>!p.m || true);
        return DL.C.bars({cats:O.map(p=>`${p.rank}. ${p.s}${p.m?' (obrig.)':''}`), series:[{name:'benefício ÷ custo', vals:O.map(p=>p.r), colf:i=>O[i].fin?DL.SER[0]:DL.SER[5]}], min:0, max:4.8, dec:2, unit:'x', xl:'benefício esperado por R$ 1 de custo', catHead:'Pacote (ranking)', axf:v=>api.nf(v,0)+'x', thick:15, legend:true,
          ref:{v:1,label:'r = 1'}, tipx:i=>`custo ${O[i].c} · benefício ${O[i].b} · acumulado ${O[i].cum}<br>${O[i].fin?'financiado':'fora do teto'}`})(api); }},
    {name:'Custo × benefício acumulados', prov:'calc', note:`<b>Cálculo exato</b>: a cada pacote financiado na ordem do ranking, o eixo horizontal soma o custo e o vertical soma o benefício esperado (R$ mi). A curva é côncava: os primeiros reais rendem muito, os últimos pouco. O teto de ${TETO} corta onde a inclinação já é baixa: o último pacote financiado devolve ${f(FIN[FIN.length-1].r,2)}x e os de fora dão ${bO} de benefício por ${cO} de custo. A linha tracejada é o custo acumulado: onde a curva fica acima dela, o conjunto devolve mais do que custa.`,
      fn: api => { const pts = [[0,0]]; ORD.forEach(p=>pts.push([p.cum, ORD.filter(q=>q.rank<=p.rank).reduce((a,q)=>a+q.b,0)]));
        return DL.C.lines({series:[{name:'benefício acumulado', pts, col:DL.SER[0], w:2.5},{name:'custo acumulado (r = 1)', pts:[[0,0],[PED,PED]], col:'#8a96a3', dash:[5,4]}],
          xmin:0, xmax:700, ymin:0, ymax:1700, xt:[0,100,200,300,400,500,600,700], yt:[0,400,800,1200,1600], xf:v=>String(v), yf:v=>mil(v), xl:'custo acumulado (R$ mi)', yl:'benefício acumulado (R$ mi)', tf:v=>mil(v),
          marks:[{x:TETO,label:`teto ${TETO}`}], points:[{x:TETO,y:bF,label:`${mil(bF)} no teto`,col:DL.SER[0],dx:-8,dy:20,align:'right'}]})(api); }}
  ],
  cards:{
    oque:'Método de orçamento em que cada gestor <b>justifica as despesas do zero</b>, em pacotes de decisão, em vez de partir do gasto do ano anterior. Os pacotes são ranqueados e financiados até um teto.',
    intuicao:'Em vez de perguntar “quanto a mais?”, pergunta “o que vale a pena pagar, em ordem de retorno?”. O corte sai do ranking, não de um percentual igual para todos.',
    quando:'Revisão da estrutura de despesas de um banco ou cooperativa, programas de eficiência, ciclos de orçamento com teto imposto pela meta de índice de eficiência e quando as despesas cresceram por inércia.',
    limite:'O ranking depende de benefícios estimados pelos próprios gestores, que tendem a inflar os pacotes. Dá trabalho de papel e de reunião, por isso muitas empresas fazem o base zero a cada poucos anos. Efeitos de segundo nível (um corte que reduz receita de outro pacote) ficam fora.',
    custo:'Esforço alto no ano da implantação: dezenas de pacotes, reuniões de ranqueamento e auditoria dos benefícios. A manutenção é menor se os pacotes são reaproveitados e atualizados todo ano.'
  },
  refs:[
    {k:'paper', t:'Pyhrr, P. A. (1970). Zero-Base Budgeting. Harvard Business Review, 48(6), 111–121.'}
  ],
  books:[['alexander','Orçamento e controle de despesas em FP&A'],['horngren','Orçamento, custos e níveis de serviço'],['bessis','Rentabilidade e eficiência do banco']]
});
})();
