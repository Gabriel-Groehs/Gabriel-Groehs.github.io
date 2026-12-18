/* DuPont de banco — Penman (2013), "Financial Statement Analysis and Security Valuation" (5ª ed.), McGraw-Hill.
   Exemplo bancário: dois bancos fictícios com o MESMO ROE de 12,0 %, tudo em % do ativo médio, alíquota efetiva de 20 %.
   Banco E (eficiente): margem 3,60 + tarifas 1,00 − despesas 1,80 − custo do risco 0,80 = 2,00 (ROA 1,60 após IR), A/PL 7,5x → ROE 12,0 %.
   Banco A (alavancado e arriscado): 4,30 + 0,50 − 2,00 − 1,55 = 1,25 (ROA 1,00), A/PL 12,0x → ROE 12,0 %.
   Estresse: custo do risco +0,5 p.p. → ROE E 9,0 %, A 7,2 %. Contas conferidas em Python. */
(function(){
const TAU = 20;
const BK = [
  {n:'Banco E', sub:'eficiente', m:3.60, t:1.00, d:1.80, r:0.80, lev:7.5},
  {n:'Banco A', sub:'alavancado', m:4.30, t:0.50, d:2.00, r:1.55, lev:12.0}
];
const pre = b => b.m+b.t-b.d-b.r, roa = b => pre(b)*(1-TAU/100), roe = b => roa(b)*b.lev;
const roeS = (b,dr) => (pre(b)-dr)*(1-TAU/100)*b.lev;
const pl = b => 100/b.lev, eff = b => b.d/(b.m+b.t)*100;
const [E,A] = BK;
const f = (v,d=2)=>v.toFixed(d).replace('.',','), sg = (v,d=2)=>(v<0?'−':'+')+f(Math.abs(v),d);
const T = (v,d=2)=>f(v,d).replace(',','{,}');

DL.model({
  id:'dupont', name:'DuPont de banco', full:'Decomposição DuPont do ROE de um banco: margem, tarifas, despesas, risco e alavancagem', year:2013,
  authors:'Stephen H. Penman', venue:'Financial Statement Analysis and Security Valuation (McGraw-Hill)',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:`O ROE de banco é ROA × alavancagem, e o ROA já desconta o custo do risco. Dois bancos fazem ROE de ${f(roe(E),1)} %: um por margem e eficiência, o outro por ${f(A.lev,0)}x de alavancagem e mais risco.`,
  diaTitle:'DRE em % do ativo · ROA × (ativo ÷ PL) = ROE · estresse do custo do risco',
  vb:'0 0 960 560',
  legend:['box','op','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let g = '';
    /* ---------- placa A: DRE em % do ativo ---------- */
    g += D.plate({x:18,y:30,w:520,h:272,label:'DRE EM % DO ATIVO MÉDIO · BANCO E × BANCO A',tw:372,s:0,n:0});
    const C = {l:34, e:400, a:500};
    g += D.txt(C.l,62,'% do ativo médio',{c:'tm',a:'start',s:0,n:0,size:10.5}) + D.txt(C.e,62,'Banco E',{c:'tmb',a:'end',s:0,n:0,size:10.5}) + D.txt(C.a,62,'Banco A',{c:'tmb',a:'end',s:0,n:0,size:10.5});
    const rows = [
      ['Margem financeira (NII ÷ ativo)', b=>f(b.m), 0,0,'tm'],
      ['(+) Tarifas e serviços', b=>f(b.t), 0,0,'tm'],
      ['(−) Despesas operacionais', b=>f(b.d), 0,0,'tm'],
      ['(−) Custo do risco (PDD ÷ ativo)', b=>f(b.r), 0,0,'tm'],
      ['(=) Resultado antes do IR', b=>f(pre(b)), 1,1,'tmb'],
      [`(−) Imposto (${TAU} %)`, b=>f(pre(b)*TAU/100), 1,1,'tm'],
      ['(=) ROA após IR', b=>f(roa(b)), 1,1,'tmb']
    ];
    rows.forEach(([l,fn,s,n,st],i)=>{
      const y = 86+i*26;
      if (i===6) g += `<rect x="28" y="${y-16}" width="504" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:1,n:1,hot:[1]})}/>`;
      g += D.txt(C.l,y,l,{c:st==='tmb'?'tmb':'t1',a:'start',s:0,n:0,size:11.5});
      g += D.txt(C.e,y,fn(E)+' %',{c:st,a:'end',s,n,hot:i>=4?[1]:[0],size:11.5}) + D.txt(C.a,y,fn(A)+' %',{c:st,a:'end',s,n,size:11.5});
    });
    g += `<line x1="34" y1="256" x2="522" y2="256" stroke="#9aa7b5" ${D.dat({s:1,n:1,hot:[]})}/>`;
    g += D.txt(34,274,`ROA = (margem + tarifas − despesas − risco) × (1 − ${TAU} %)`,{c:'tmb',a:'start',s:1,n:1,hot:[1],size:11});
    g += D.txt(34,290,`índice de eficiência (despesas ÷ receitas): E ${f(eff(E),1)} % · A ${f(eff(A),1)} %`,{c:'t2',a:'start',s:4,n:4,size:10});
    g += B(18,30,0);
    /* ---------- placa B: alavancagem (balanços) ---------- */
    g += D.edge([[538,166],[558,166]],{s:2,n:2,flow:false});
    g += D.plate({x:558,y:30,w:384,h:272,label:'ALAVANCAGEM · ATIVO ÷ PATRIMÔNIO LÍQUIDO',tw:300,s:2,n:2});
    BK.forEach((b,i)=>{
      const x = i?780:604, w = 96, top = 78, H = 150, hp = H/b.lev;
      g += D.txt(x+w/2,66,b.n,{c:'tmb',s:2,n:2,size:11});
      g += `<rect x="${x}" y="${top}" width="${w}" height="${(H-hp).toFixed(1)}" rx="3" fill="#9aa7b5" fill-opacity=".3" stroke="#9aa7b5" ${D.dat({s:2,n:2,hot:[]})}/>`;
      g += D.txt(x+w/2,top+(H-hp)/2+4,`passivo ${f(100-pl(b),1)}`,{c:'tm',s:2,n:2,size:10.5});
      g += `<rect class="gr" x="${x}" y="${(top+H-hp).toFixed(1)}" width="${w}" height="${hp.toFixed(1)}" rx="2" fill="var(--bc)" fill-opacity=".88" ${D.dat({s:2,n:2,hot:[2]})}/>`;
      g += D.txt(x+w+6,top+H-hp/2+4,`PL ${f(pl(b),1)}`,{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5});
      g += D.txt(x+w/2,246,`A ÷ PL = ${f(b.lev,1)}x`,{c:'tmb',s:2,n:2,hot:[2],size:11.5});
      g += D.txt(x+w/2,262,`PL = ${f(pl(b),1)} % do ativo`,{c:'t2',s:2,n:2,size:10});
    });
    g += D.txt(574,288,'mesmo ativo (100), menos capital próprio no Banco A',{c:'t2',a:'start',s:2,n:2,size:10});
    g += B(558,30,2);
    /* ---------- placa C: ROE = ROA x alavancagem ---------- */
    g += D.edge([[220,302],[220,322]],{s:3,n:3,dash:true,flow:false});
    g += D.plate({x:18,y:322,w:520,h:218,label:'ROE = ROA × ALAVANCAGEM',tw:230,s:3,n:3});
    BK.forEach((b,i)=>{
      const y = 340+i*62;
      g += D.box({x:34,y,w:146,h:46,t:`ROA ${f(roa(b))} %`,sub:`${b.n} · após IR`,s:3,n:1,badge:false,fs:13,fs2:10});
      g += D.op({x:198,y:y+23,r:12,t:'×',s:3,n:3});
      g += D.box({x:216,y,w:128,h:46,t:`${f(b.lev,1)}x`,sub:'ativo ÷ PL',s:3,n:2,badge:false,fs:13,fs2:10});
      g += D.op({x:362,y:y+23,r:12,t:'=',s:3,n:3});
      g += D.box({x:380,y,w:142,h:46,t:`ROE ${f(roe(b),1)} %`,sub:i?'por alavancagem e risco':'por margem e eficiência',s:3,n:3,badge:false,fs:13,fs2:10});
    });
    g += D.txt(34,486,`mesmo ROE de ${f(roe(E),1)} %: E rende ${f(roa(E))} % do ativo com ${f(E.lev,1)}x; A rende ${f(roa(A))} % com ${f(A.lev,1)}x`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5});
    g += D.txt(34,504,`custo do risco: E ${f(E.r)} % do ativo, A ${f(A.r)} %  ·  PL ÷ ativo: E ${f(pl(E),1)} %, A ${f(pl(A),1)} %`,{c:'t2',a:'start',s:4,n:4,size:10});
    g += D.txt(34,522,'A alavancagem multiplica o ROA, e também o custo do risco.',{c:'t2',a:'start',s:4,n:4,size:10});
    g += B(18,322,3);
    /* ---------- placa D: estresse ---------- */
    g += D.edge([[900,302],[900,322]],{s:5,n:5,dash:true,flow:false});
    g += D.plate({x:558,y:322,w:384,h:218,label:'ESTRESSE · CUSTO DO RISCO +0,5 P.P.',tw:260,s:5,n:5});
    BK.forEach((b,i)=>{
      const y = 356+i*78, k = 14;
      g += D.txt(574,y,`${b.n} · ${b.sub}`,{c:'t1',a:'start',s:5,n:5,size:11.5});
      g += `<rect class="gr" x="574" y="${y+8}" width="${(roe(b)*k).toFixed(1)}" height="14" rx="2" fill="#9aa7b5" fill-opacity=".8" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      g += D.txt(574+roe(b)*k+6,y+19,`${f(roe(b),1)} %  base`,{c:'tm',a:'start',s:5,n:5,size:10.5});
      g += `<rect class="gr" x="574" y="${y+26}" width="${(roeS(b,0.5)*k).toFixed(1)}" height="14" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:5,n:5,hot:[5]})}/>`;
      g += D.txt(574+roeS(b,0.5)*k+6,y+37,`${f(roeS(b,0.5),1)} %  estresse`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10.5});
    });
    g += D.txt(574,516,`queda do ROE: E ${sg(roeS(E,0.5)-roe(E),1)} p.p. · A ${sg(roeS(A,0.5)-roe(A),1)} p.p.`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10.5});
    g += D.txt(574,532,'Δ ROE = Δ risco × (1 − IR) × A ÷ PL',{c:'t2',a:'start',s:5,n:5,size:10});
    g += B(558,322,5);
    return g;
  },
  steps:[
    {t:'DRE em % do ativo', d:'DRE ÷ ativo médio', cap:`O DuPont de banco começa pela DRE medida em <b>% do ativo médio</b>. O <b>Banco E</b> (eficiente) tem margem financeira de ${f(E.m)} %, tarifas de ${f(E.t)} %, despesas de ${f(E.d)} % e custo do risco de ${f(E.r)} %. O <b>Banco A</b> (alavancado) tem margem maior (${f(A.m)} %), tarifas menores e um custo do risco quase duas vezes maior (${f(A.r)} %).`,
      sym:[['NII/A','margem financeira líquida (net interest income) ÷ ativo médio'],['T/A','tarifas e serviços ÷ ativo'],['D/A','despesas operacionais ÷ ativo'],['PDD/A','custo do risco: provisão para devedores duvidosos ÷ ativo']], ex:`E:\\;${T(E.m)}+${T(E.t)}-${T(E.d)}-${T(E.r)}=${T(pre(E))}\\%\\;;\\;\\;A:\\;${T(A.m)}+${T(A.t)}-${T(A.d)}-${T(A.r)}=${T(pre(A))}\\%`},
    {t:'ROA do banco', d:'$ROA=(\\ldots)(1-\\tau)$', cap:`Somando e subtraindo, o resultado antes do imposto é <b>${f(pre(E))} %</b> do ativo no E e <b>${f(pre(A))} %</b> no A. Com imposto efetivo de ${TAU} %, o <b>ROA</b> é <b>${f(roa(E))} %</b> no E e <b>${f(roa(A))} %</b> no A. Note que o custo do risco já está dentro do ROA: no banco, a provisão é custo operacional.`,
      sym:[['\\tau','alíquota efetiva de imposto'],['ROA','retorno sobre o ativo (return on assets)'],['(1-\\tau)','fator de resultado após imposto']], ex:`ROA_E=${T(pre(E))}\\%\\times(1-${TAU}\\%)=${T(roa(E))}\\%\\;;\\;\\;ROA_A=${T(pre(A))}\\%\\times0{,}80=${T(roa(A))}\\%`},
    {t:'Alavancagem', d:'$\\frac{A}{PL}$', cap:`O banco financia quase todo o ativo com dívida (depósitos, captações). O E tem ativo de <b>${f(E.lev,1)}x</b> o patrimônio líquido, ou PL de ${f(pl(E),1)} % do ativo. O A é mais alavancado: <b>${f(A.lev,1)}x</b>, PL de ${f(pl(A),1)} % do ativo. Menos capital próprio por real de ativo, e menor colchão contra perdas.`,
      sym:[['A/PL','alavancagem: ativo ÷ patrimônio líquido'],['PL/A','capital próprio em % do ativo'],['PL','patrimônio líquido']], ex:`E:\\;A/PL=100/${T(pl(E),1)}=${T(E.lev,1)}\\;;\\;\\;A:\\;A/PL=100/${T(pl(A),1)}=${T(A.lev,1)}`},
    {t:'ROE = ROA × alav.', d:'$ROE=ROA\\cdot\\frac{A}{PL}$', cap:`O ROE é o ROA multiplicado pela alavancagem: <b>E: ${f(roa(E))} % × ${f(E.lev,1)} = ${f(roe(E),1)} %</b>; <b>A: ${f(roa(A))} % × ${f(A.lev,1)} = ${f(roe(A),1)} %</b>. Os dois bancos entregam o mesmo ROE ao acionista por caminhos opostos: E por margem líquida do ativo, A por mais alavancagem.`,
      sym:[['ROE','retorno sobre o patrimônio líquido'],['ROA','retorno sobre o ativo'],['A/PL','multiplicador de alavancagem']], ex:`ROE_E=${T(roa(E))}\\%\\times${T(E.lev,1)}=${T(roe(E),1)}\\%\\;;\\;\\;ROE_A=${T(roa(A))}\\%\\times${T(A.lev,1)}=${T(roe(A),1)}\\%`},
    {t:'Dois caminhos', d:'qualidade do ROE', cap:`Mesmo ROE, qualidades diferentes. O E tem eficiência de <b>${f(eff(E),1)} %</b> (despesas ÷ receitas), custo do risco de ${f(E.r)} % e PL de ${f(pl(E),1)} % do ativo. O A paga <b>${f(A.r)} %</b> de custo do risco, tem PL de <b>${f(pl(A),1)} %</b> e depende da alavancagem para chegar aos ${f(roe(A),1)} %. O ROE sozinho esconde isso; o DuPont mostra de onde veio.`,
      sym:[['\\text{efic.}=D/(NII+T)','índice de eficiência (despesas ÷ receitas)'],['PL/A','capital próprio em % do ativo'],['PDD/A','custo do risco ÷ ativo']], ex:`ef_E=${T(E.d)}/${T(E.m+E.t)}=${T(eff(E),1)}\\%\\;;\\;\\;ef_A=${T(A.d)}/${T(A.m+A.t)}=${T(eff(A),1)}\\%`},
    {t:'Estresse de risco', d:'$\\Delta ROE=\\Delta r(1-\\tau)\\frac{A}{PL}$', cap:`Se o custo do risco sobe <b>0,5 ponto do ativo</b> (PD maior), o ROE cai <b>${f(Math.abs(roeS(E,0.5)-roe(E)),1)} p.p.</b> no E, para ${f(roeS(E,0.5),1)} %, e <b>${f(Math.abs(roeS(A,0.5)-roe(A)),1)} p.p.</b> no A, para <b>${f(roeS(A,0.5),1)} %</b>. A alavancagem multiplica o choque. Dois bancos com o mesmo ROE hoje não têm o mesmo risco de ROE amanhã.`,
      sym:[['\\Delta r','aumento do custo do risco, p.p. do ativo'],['(1-\\tau)\\,A/PL','multiplicador do choque até o ROE'],['ROE^{*}','ROE após o estresse']], ex:`\\Delta ROE_A=-0{,}5\\times0{,}80\\times${T(A.lev,1)}=${T(roeS(A,0.5)-roe(A),1)}\\;\\Rightarrow\\;ROE^*_A=${T(roeS(A,0.5),1)}\\%`, ms:5200}
  ],
  fm:[
    {n:0, tex:'ROA_{pre}=\\frac{NII}{A}+\\frac{T}{A}-\\frac{D}{A}-\\frac{PDD}{A}', lbl:'resultado antes do imposto em % do ativo médio'},
    {n:1, tex:'ROA=ROA_{pre}\\,(1-\\tau)', lbl:'ROA após imposto; o custo do risco já está dentro'},
    {n:2, tex:'\\text{alavancagem}=\\frac{A}{PL}', lbl:'quantos reais de ativo por real de capital próprio'},
    {n:3, tex:'ROE=ROA\\cdot\\frac{A}{PL}', lbl:'DuPont de banco: retorno do ativo × alavancagem', hot:[1,2,3]},
    {n:4, tex:'\\text{efic.}=\\frac{D}{NII+T}', lbl:'índice de eficiência: o ROE de cada banco decomposto em partes'},
    {n:5, tex:'\\Delta ROE=-\\,\\Delta r\\,(1-\\tau)\\,\\frac{A}{PL}', lbl:'choque de custo do risco passa multiplicado pela alavancagem', hot:[1,2,5]}
  ],
  charts:[
    {name:'ROE × custo do risco', prov:'calc', note:`<b>Cálculo exato</b> da fórmula ROE = (margem + tarifas − despesas − r) × (1 − ${TAU} %) × A/PL para custo do risco r de 0,4 % a 2,8 % do ativo (bancos fictícios). Os pontos marcam a situação-base: os dois em ${f(roe(E),1)} %, E com r = ${f(E.r)} % e A com r = ${f(A.r)} %. A inclinação é ${f((1-TAU/100)*E.lev,1)} p.p. de ROE por p.p. de risco no E e ${f((1-TAU/100)*A.lev,1)} no A: a alavancagem torna o ROE de A mais sensível.`,
      fn: api => {
        const xs = []; for (let r=0.4; r<=2.801; r+=0.1) xs.push(Math.round(r*10)/10);
        return DL.C.lines({series:[
            {name:'Banco E (eficiente, A/PL 7,5x)', pts:xs.map(r=>[r,roeS(E,r-E.r)]), col:DL.SER[0]},
            {name:'Banco A (alavancado, A/PL 12x)', pts:xs.map(r=>[r,roeS(A,r-A.r)]), col:DL.SER[4]}
          ], xmin:0.4, xmax:2.8, ymin:0, ymax:24, xl:'custo do risco (% do ativo)', yl:'ROE (%)', xf:v=>f(v,1), yf:v=>String(v), tf:v=>f(v,1)+' %',
          points:[{x:E.r,y:roe(E),label:`E · ${f(roe(E),1)} %`,dx:8,dy:-10},{x:A.r,y:roe(A),label:`A · ${f(roe(A),1)} %`,dx:8,dy:-10,col:DL.SER[4]}]})(api);
      }},
    {name:'ROE sob estresse', prov:'calc', note:`<b>Cálculo exato</b> do ROE após aumento do custo do risco de 0,5 e de 1,0 ponto do ativo, partindo de ${f(roe(E),1)} % nos dois bancos. O Banco A, com ${f(A.lev,0)}x de alavancagem e ROA menor, perde mais: no estresse de 1,0 ponto o ROE do E vai a ${f(roeS(E,1),1)} % e o do A a ${f(roeS(A,1),1)} %.`,
      fn: api => DL.C.bars({cats:['Banco E (eficiente)','Banco A (alavancado)'], series:[{name:'base', vals:BK.map(roe), col:DL.SER[5]},{name:'custo do risco +0,5 p.p.', vals:BK.map(b=>roeS(b,0.5)), col:DL.SER[0]},{name:'custo do risco +1,0 p.p.', vals:BK.map(b=>roeS(b,1)), col:DL.SER[4]}], min:0, max:14, dec:1, unit:' %', labelAll:true, xl:'ROE (%)', catHead:'Banco', axf:v=>api.nf(v,0),
        tipx:i=>`ROA ${f(roa(BK[i]))} % × A/PL ${f(BK[i].lev,1)}x · PL = ${f(pl(BK[i]),1)} % do ativo`})(api)}
  ],
  cards:{
    oque:'A <b>decomposição DuPont</b> separa o ROE em ROA e alavancagem. Num banco, o ROA já desconta o <b>custo do risco</b> e a alavancagem (ativo ÷ PL) mostra quanto capital próprio sustenta o balanço.',
    intuicao:'Dois bancos podem entregar o mesmo ROE: um dirige devagar num carro bom, o outro corre num carro mais frágil. O DuPont diz quem é quem.',
    quando:'Na comparação de bancos e cooperativas por pares, na conversa sobre meta de ROE e capital, e na revisão de orçamento (qual lado do DuPont mudou). Ajuda a explicar um ROE bom demais: quase sempre é alavancagem ou risco.',
    limite:'Exemplo com alíquota efetiva constante, ativo médio como denominador e sem separar ativos de risco ponderados (RWA), que é a base do capital regulatório. O ROE alto por alavancagem pode violar o índice de capital. O custo do risco do exemplo é provisão esperada, não perda realizada.',
    custo:'Esforço baixo: demonstrações contábeis do banco (balanço e DRE) em saldos médios. O cuidado é a definição de PL e de ativo médio e olhar a série por vários trimestres, não um único período.'
  },
  refs:[
    {k:'read', t:'Penman, S. H. (2013). Financial Statement Analysis and Security Valuation (5th ed.). McGraw-Hill.'},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['penman','Análise de rentabilidade: ROE, ROA e alavancagem'],['bessis','Rentabilidade ajustada ao risco e capital do banco'],['alexander','Indicadores de desempenho em FP&A']]
});
})();
