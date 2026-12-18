/* APV — Myers (JF 1974): valor presente ajustado = valor desalavancado + benefício fiscal da dívida − custo esperado de dificuldade financeira.
   Exemplo: Alvo S.A., FCFF1 60,0, g 3%, ρ = 6% + 0,90 × 6% = 11,4% → Vu 714,3. Dívida perpétua D = alavancagem × EBITDA (100). τ 34%.
   PD de 5 anos = 0,006 × alav^2,5 (ilustrativa, tipo curva de rating); custo de distress = 35% de Vu. Banco: LGD 45%.
   Todas as contas saem de run(); diagrama, fórmulas, legendas e gráficos leem os mesmos números. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {fcf:60, g:.03, rf:.06, bu:.90, erp:.06, tax:.34, E:100, c:.35, k:.006, p:2.5, lgd:.45, levP:4};
const pdf = (l,o)=>Math.min(.95, o.k*Math.pow(l,o.p));
function at(l,o){ const D = l*o.E, ts = o.tax*D, p = pdf(l,o), cd = p*o.c*o.Vu; return {l, D, ts, p, cd, net:ts-cd, apv:o.Vu+ts-cd}; }
function run(x){
  const o = Object.assign({}, P, x||{});
  o.rho = o.rf+o.bu*o.erp; o.Vu = o.fcf/(o.rho-o.g);
  const grid = []; for (let i=0;i<=160;i++) grid.push(at(i*.05,o));
  const opt = grid.reduce((a,r)=>r.net>a.net+1e-9?r:a), pr = at(o.levP,o);
  const el = pr.p*o.lgd*pr.D;
  return {rho:o.rho, Vu:o.Vu, grid, opt, pr, el, elp:el/pr.D, ltv:pr.D/pr.apv, ann:el/5/pr.D, CD:o.c*o.Vu, mult:o.Vu/o.E};
}
const BASE = run(), PR = BASE.pr, OPT = BASE.opt;
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const LV = [2,3,4,5,6];
const G5 = BASE.grid.filter((r,i)=>i%5===0);   /* alavancagem de 0,25 em 0,25 */

DL.model({
  id:'apv', name:'APV', full:'Valor presente ajustado: valor desalavancado, benefício fiscal e custo de dificuldade financeira', year:1974,
  authors:'Stewart C. Myers', venue:'Journal of Finance',
  fam:'ma', tipo:'val', apps:['transacao'],
  summary:`O APV soma o valor da empresa sem dívida, o benefício fiscal dos juros e subtrai o custo esperado de quebra. Na Alvo S.A. o ganho líquido da dívida chega ao máximo perto de ${nf(OPT.l,2)}× o EBITDA e depois cai.`,
  diaTitle:'Alvo S.A. · Vu, benefício fiscal, custo de distress, APV e estrutura ótima',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1. valor desalavancado ---------- */
    g += D.plate({x:18,y:18,w:290,h:252,label:'VALOR SEM DÍVIDA · Vu',tw:150,s:0,n:0,hot:[0]});
    g += D.plate({x:30,y:50,w:266,h:84,label:'CUSTO DO CAPITAL SEM DÍVIDA',tw:196,dash:true,s:0,n:0,hot:[0]});
    [['rf','6,0%'],['βu','0,90'],['ERP','6,0%']].forEach(([t,s],i)=>{ g += D.box({x:40+i*86,y:66,w:76,h:32,t,sub:s,s:0,n:0,c:'soft',badge:false,fs:12.5}); });
    g += D.op({x:121,y:82,r:7,t:'×',s:0,n:0,fs:11}) + D.op({x:207,y:82,r:7,t:'+',s:0,n:0,fs:11});
    g += T(163,120,`ρ = 6,0% + 0,90 × 6,0% = ${nf(BASE.rho*100)}%`,0,{c:'tmb'});
    g += L(40,156,`FCFF no ano 1: ${nf(P.fcf)} · g = 3,0%`,0);
    g += D.bars({x:40,y:166,w:118,h:46,vals:[1,2,3,4,5].map(t=>P.fcf*Math.pow(1+P.g,t-1)),max:P.fcf*1.2,gap:4,s:0,n:0,hot:[0]});
    g += T(99,226,'FCFF anos 1 a 5',0,{c:'t2',size:10});
    g += D.box({x:176,y:162,w:120,h:52,t:'Vu '+nf(BASE.Vu),sub:`${nf(P.fcf)} / (${nf(BASE.rho*100)}% − 3,0%)`,s:0,n:0,c:'dark',badge:false,fs:15,fs2:10});
    g += T(236,236,`= ${nf(BASE.mult)}× o EBITDA`,0,{c:'t2',size:10}) + T(163,257,'só o risco operacional: zero dívida',0,{c:'t2',size:10});
    g += B(18,18,0);
    g += D.op({x:322,y:140,r:11,t:'+',s:1,n:1,fs:15});
    /* ---------- 2. benefício fiscal ---------- */
    g += D.plate({x:336,y:18,w:290,h:252,label:'BENEFÍCIO FISCAL · τ · D',tw:166,s:1,n:1,hot:[1]});
    g += L(350,52,`D = ${nf(P.levP,1)}× × EBITDA ${nf(P.E,0)} = ${nf(PR.D)} (perpétua)`,1,{c:'tmb'});
    g += rc(348,62,266,22,1,HUE[1],.12,[1]);
    g += L(356,77,'juros dedutíveis → imposto menor',1,{c:'t1',size:10.5});
    g += T(572,77,'τ = 34%',1,{c:'tmb'});
    g += D.box({x:350,y:96,w:130,h:50,t:'τ·D = '+nf(PR.ts),sub:`0,34 × ${nf(PR.D)}`,s:1,n:1,c:'gold',badge:false,fs:15,fs2:10.5});
    g += L(494,114,'PV do benefício fiscal',1,{size:10.5}) + L(494,130,'cresce linear com D',1,{c:'t2',size:10});
    const tsv = [1,2,3,4,5,6,7,8].map(l=>P.tax*P.E*l);
    g += D.bars({x:350,y:166,w:262,h:50,vals:tsv,max:tsv[7],gap:5,s:1,n:1,hot:[1]});
    [1,2,3,4,5,6,7,8].forEach((l,i)=>{ g += T(350+i*33.375+14.19,230,l+'×',1,{c:'t2',size:10}); });
    g += T(481,248,'PV(TS) por nível de alavancagem (R$ mi)',1,{c:'t2',size:10});
    g += B(336,18,1);
    g += D.op({x:640,y:140,r:11,t:'−',s:2,n:2,fs:15});
    /* ---------- 3. distress ---------- */
    g += D.plate({x:654,y:18,w:288,h:252,label:'DISTRESS · PD × CUSTO',tw:176,s:2,n:2,hot:[2]});
    const CX = [694,770,858];
    ['alav.','PD 5 anos','E[custo]'].forEach((h,i)=>{ g += T(CX[i],54,h,2,{c:'tmb'}); });
    LV.forEach((l,i)=>{ const r = BASE.grid[Math.round(l/.05)], y = 78+i*24;
      if (l===P.levP) g += rc(664,y-14,268,22,2,HUE[2],.16,[2]);
      g += T(CX[0],y,nf(l,1)+'×',2,{c:l===P.levP?'tmb':'tm'}) + T(CX[1],y,nf(r.p*100)+'%',2,{c:l===P.levP?'tmb':'tm'}) + T(CX[2],y,nf(r.cd),2,{c:l===P.levP?'tmb':'tm'}); });
    g += ln(664,194,932,194,2);
    g += L(670,212,`custo de quebra c = 35% × Vu = ${nf(BASE.CD)}`,2);
    g += D.box({x:670,y:222,w:256,h:36,t:`E[CD] = ${nf(PR.p*100)}% × ${nf(BASE.CD)} = ${nf(PR.cd)}`,sub:'em alav. 4,0×',s:2,n:2,c:'soft',badge:false,fs:12.5,fs2:10});
    g += B(654,18,2);
    /* ---------- 4. curva APV × alavancagem ---------- */
    g += D.plate({x:18,y:290,w:480,h:292,label:'GANHO DA DÍVIDA × ALAVANCAGEM · R$ MI',tw:262,s:4,n:4,hot:[4]});
    const px = l=>66+l*50, py = v=>532-v*.75;
    [0,100,200,300].forEach(v=>{ g += ln(px(0),py(v),px(8),py(v),4,null,'#d9e0e7') + D.txt(px(0)-6,py(v)+3.5,String(v),{c:'t2',a:'end',s:4,n:4,size:10}); });
    for (let l=0;l<=8;l++) g += D.txt(px(l),548,nf(l,0)+'×',{c:'t2',s:4,n:4,size:10});
    const pl = f=>'M'+G5.map(r=>`${px(r.l).toFixed(1)} ${py(f(r)).toFixed(1)}`).join(' L');
    g += D.curve(pl(r=>r.ts),{s:4,n:4,hot:[4],col:DL.SER[0],w:2});
    g += D.curve(pl(r=>r.cd),{s:4,n:4,hot:[4],col:DL.SER[1],w:2});
    g += D.curve(pl(r=>r.net),{s:4,n:4,hot:[4],col:DL.SER[2],w:2.8});
    g += ln(px(PR.l),py(300),px(PR.l),py(0),4,'3 3','#6f7f90');
    g += D.txt(px(PR.l)-4,py(300)+4,'proposta 4,0×',{c:'t2',a:'end',s:4,n:4,size:10});
    g += `<circle cx="${px(OPT.l)}" cy="${py(OPT.net).toFixed(1)}" r="5.5" fill="${HUE[4]}" stroke="#fff" stroke-width="1.5" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += D.txt(px(OPT.l)+9,py(OPT.net)-30,`ótimo ${nf(OPT.l,2)}× · +${nf(OPT.net)}`,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5});
    g += D.txt(px(8)-2,py(G5[32].ts)-7,'τD',{c:'t2',a:'end',s:4,n:4,size:10}) + D.txt(px(8)-2,py(G5[32].cd)+13,'E[CD]',{c:'t2',a:'end',s:4,n:4,size:10});
    g += D.txt(30,568,`escudo fiscal domina até o ótimo; depois pesa o custo de quebra`,{c:'tm',a:'start',s:4,n:4,hot:[4],size:10});
    g += B(18,290,4);
    /* ---------- 5. APV na proposta ---------- */
    g += D.plate({x:510,y:290,w:432,h:190,label:'APV NA PROPOSTA · 4,0× · R$ MI',tw:232,s:3,n:3,hot:[3]});
    const base = 442, sc = .5, b0 = 640;
    const wf = [['Vu',0,BASE.Vu,1,'Vu'],['+ TS',BASE.Vu,BASE.Vu+PR.ts,0,'+'],['− E[CD]',BASE.Vu+PR.ts-PR.cd,BASE.Vu+PR.ts,0,'−'],['APV',0,PR.apv,1,'']];
    const wy = v=>base-(v-b0)*sc*1.0;
    wf.forEach(([nm,lo,hi,tot,sg],i)=>{ const cx = 552+i*84, top = wy(hi), bot = wy(Math.max(lo,b0)), h = bot-top;
      g += rc(cx-26,top,52,Math.max(h,2),3,i===3?HUE[3]:(i===2?HUE[1]:(i===1?HUE[0]:'#6f7f90')),.9);
      g += T(cx,top-5,(sg==='+'||sg==='−'?sg:'')+nf(hi-lo),3,{size:10.5,c:'tmb'});
      g += T(cx,base+15,nm,3,{c:'t2',size:10.5}); });
    g += ln(528,base,880,base,3);
    g += L(886,350,'eixo cortado',3,{c:'t2',size:10}) + L(886,363,'em 640',3,{c:'t2',size:10});
    g += T(726,base+31,`APV = ${nf(BASE.Vu)} + ${nf(PR.ts)} − ${nf(PR.cd)} = ${nf(PR.apv)}`,3,{c:'tmb'});
    g += B(510,290,3);
        /* ---------- 6. visão do banco ---------- */
    g += D.plate({x:510,y:490,w:250,h:92,label:'VISÃO DO BANCO · D = '+nf(PR.D,0),tw:196,s:5,n:5,hot:[5]});
    g += L(522,516,`PD ${nf(PR.p*100)}% × LGD 45% × EAD ${nf(PR.D,0)} = ${nf(BASE.el)}`,5,{size:10});
    g += L(522,534,`EL = ${nf(BASE.elp*100)}% do saldo (${nf(BASE.ann*100)}% a.a.)`,5,{size:10});
    g += L(522,552,`LTV = D / APV = ${nf(BASE.ltv*100)}%`,5,{c:'tmb'});
    g += L(522,570,'topo plano: preço e covenants decidem',5,{c:'t2',size:10});
    g += B(510,490,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:772,y:490,w:170,h:92,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    [['τD benefício fiscal',DL.SER[0]],['E[CD] custo esperado',DL.SER[1]],['ganho líquido',DL.SER[2]]].forEach(([t,c],i)=>{ g += `<line x1="784" y1="${516+i*17}" x2="806" y2="${516+i*17}" stroke="${c}" stroke-width="2.4" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(812,519.5+i*17,t,{c:'t2',a:'start',s:0,n:0,size:10}); });
    g += `<circle cx="795" cy="568" r="4.5" fill="${HUE[4]}" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(812,571.5,'ótimo (máx. do ganho)',{c:'t2',a:'start',s:0,n:0,size:10});
    return g;
  },
  steps:[
    {t:'Valor sem dívida', d:'$V_u=\\dfrac{FCFF_1}{\\rho-g}$', cap:`Primeiro avalia-se a Alvo S.A. como se não tivesse dívida. O custo de capital sem alavancagem é <b>ρ = ${nf(BASE.rho*100)}%</b> (rf 6,0% + βu 0,90 × ERP 6,0%). Com FCFF de ${nf(P.fcf)} no ano 1 e g = 3,0%, o <b>valor desalavancado</b> é Vu = ${nf(BASE.Vu)}, ou ${nf(BASE.mult)}× o EBITDA. Esse número não depende de como a empresa se financia.`,
      sym:[['V_u','valor da empresa sem dívida'],['\\rho','custo do capital desalavancado (CAPM)'],['g','crescimento perpétuo do FCFF']], ex:`V_u=\\dfrac{${tx(P.fcf)}}{${tx(BASE.rho*100)}\\%-3{,}0\\%}=${tx(BASE.Vu)}`},
    {t:'Benefício fiscal', d:'$PV(TS)=\\tau\\,D$', cap:`Os juros reduzem o imposto. Com dívida perpétua D e alíquota τ = 34%, o <b>valor presente do escudo fiscal</b> é τ·D, descontado à taxa da própria dívida. Numa proposta de ${nf(P.levP,1)}× o EBITDA, D = ${nf(PR.D)} e o benefício é <b>${nf(PR.ts)}</b>. Ele cresce em linha reta com a dívida: sozinho, mandaria endividar sem limite.`,
      sym:[['\\tau','alíquota de imposto (34%)'],['D','dívida perpétua (alavancagem × EBITDA)'],['PV(TS)','valor presente do escudo fiscal']], ex:`0{,}34\\times${tx(PR.D)}=${tx(PR.ts)}`},
    {t:'Custo de distress', d:'$E[CD]=PD(D)\\cdot c\\,V_u$', cap:`Mais dívida eleva a chance de quebra. A PD acumulada em cinco anos sobe com a alavancagem (${nf(BASE.grid[100].p*100)}% em 2,0×, ${nf(PR.p*100)}% em 4,0×, ${nf(BASE.grid[120].p*100)}% em 6,0×; curva ilustrativa). Se a quebra destrói <b>c = 35%</b> do valor (${nf(BASE.CD)}), o <b>custo esperado</b> em 4,0× é ${nf(PR.p*100)}% × ${nf(BASE.CD)} = <b>${nf(PR.cd)}</b>.`,
      sym:[['PD(D)','probabilidade de dificuldade em 5 anos'],['c','custo de quebra (% de Vu): 35%'],['E[CD]','custo esperado de distress']], ex:`E[CD]=${tx(PR.p*100)}\\%\\times${tx(BASE.CD)}=${tx(PR.cd)}`, ms:4800},
    {t:'APV total', d:'$APV=V_u+PV(TS)-E[CD]$', cap:`Somando as três peças na proposta de 4,0×: Vu ${nf(BASE.Vu)} + escudo ${nf(PR.ts)} − distress ${nf(PR.cd)} = <b>APV de ${nf(PR.apv)}</b>. Diferente do WACC, cada efeito do financiamento entra separado, com a sua taxa e o seu risco. O ganho líquido da dívida é ${nf(PR.net)}, ${nf(PR.net/BASE.Vu*100)}% de Vu.`,
      sym:[['APV','valor presente ajustado'],['PV(TS)','valor do escudo fiscal'],['E[CD]','custo esperado de distress']], ex:`APV=${tx(BASE.Vu)}+${tx(PR.ts)}-${tx(PR.cd)}=${tx(PR.apv)}`},
    {t:'Estrutura ótima', d:'$\\max_D\\;\\big(\\tau D-PD(D)\\,cV_u\\big)$', cap:`O ganho líquido τD − E[CD] sobe, atinge o máximo e cai. Aqui o <b>ótimo está em ${nf(OPT.l,2)}×</b> (D = ${nf(OPT.D)}), com ganho de ${nf(OPT.net)} contra ${nf(PR.net)} em 4,0×. A curva é plana perto do topo: errar a alavancagem em meio turno custa quase nada, mas passar de 6× destrói valor rápido. É o <i>trade-off</i> clássico de Myers.`,
      sym:[['D^*','dívida que maximiza o APV'],['\\partial/\\partial D','no ótimo: τ = c V_u · PD′(D)']], ex:`D^*\\approx${tx(OPT.D)}:\\;${tx(OPT.ts)}-${tx(OPT.cd)}=${tx(OPT.net)}`, ms:5200},
    {t:'Visão do banco', d:'$EL=PD\\cdot LGD\\cdot EAD$', cap:`O credor olha o mesmo D por outro ângulo. Em ${nf(P.levP,1)}×, PD ${nf(PR.p*100)}% × LGD 45% × EAD ${nf(PR.D,0)} = <b>perda esperada ${nf(BASE.el)}</b> (${nf(BASE.elp*100)}% do saldo, ${nf(BASE.ann*100)}% a.a.) e <b>LTV ${nf(BASE.ltv*100)}%</b> sobre o APV. O ótimo do acionista é flat; o preço do crédito (spread ≥ ${nf(BASE.ann*100)}% a.a.) e os covenants decidem se vale ir além.`,
      sym:[['EL','perda esperada em 5 anos'],['LGD','perda dado o default: 45%'],['EAD','exposição no default = D'],['LTV','D / APV']], ex:`EL=${tx(PR.p)}\\times0{,}45\\times${tx(PR.D,0)}=${tx(BASE.el)}`, ms:4800}
  ],
  fm:[
    {n:0, tex:'\\rho=r_f+\\beta_u\\,ERP,\\qquad V_u=\\dfrac{FCFF_1}{\\rho-g}', lbl:'valor da empresa sem dívida (perpetuidade de Gordon)'},
    {n:1, tex:'PV(TS)=\\tau\\,D', lbl:'escudo fiscal de dívida perpétua descontado a K_d'},
    {n:2, tex:'E[CD]=PD(D)\\cdot c\\cdot V_u', lbl:'custo esperado de dificuldade financeira'},
    {n:2, tex:'PD(D)=\\min\\!\\big(0{,}95,\\;0{,}006\\,(D/EBITDA)^{2{,}5}\\big)', lbl:'PD acumulada de 5 anos (curva ilustrativa)'},
    {n:3, tex:'APV=V_u+PV(TS)-E[CD]', lbl:'valor presente ajustado', hot:[0,1,2,3]},
    {n:4, tex:'D^*=\\arg\\max_D\\;\\big[\\tau D-PD(D)\\,c\\,V_u\\big]', lbl:'estrutura de capital que maximiza o APV'},
    {n:5, tex:'EL=PD\\cdot LGD\\cdot EAD,\\qquad LTV=\\dfrac{D}{APV}', lbl:'a mesma dívida vista pelo credor'}
  ],
  charts:[
    {name:'Ganho da dívida', prov:'calc', note:`<b>Cálculo exato</b> sobre a Alvo S.A. A PD de 5 anos (0,006 × alav.^2,5) e o custo de quebra de 35% de Vu são <b>premissas ilustrativas</b>, não estimativas de mercado. Azul: escudo fiscal τD; laranja: custo esperado de distress; verde: ganho líquido, com o máximo em ${nf(OPT.l,2)}× (${nf(OPT.net)}). A PD satura em 95% acima de 8×. Em 4,0× o ganho é ${nf(PR.net)}, quase igual ao do ótimo. Passe o mouse para ler os valores.`,
      fn: api => {
        const f = v=>nf(v,1), pts = k=>G5.map(r=>[r.l,r[k]]);
        return DL.C.lines({series:[{name:'benefício fiscal τD', pts:pts('ts'), col:DL.SER[0]},{name:'custo esperado E[CD]', pts:pts('cd'), col:DL.SER[1]},{name:'ganho líquido', pts:pts('net'), col:DL.SER[2]}],
          xmin:0, xmax:8, ymin:0, ymax:300, xt:[0,1,2,3,4,5,6,7,8], yt:[0,100,200,300], xf:v=>nf(v,0)+'×', yf:v=>nf(v,0), tf:f, xl:'dívida / EBITDA', yl:'R$ milhões',
          marks:[{x:PR.l, label:'proposta 4,0×'}], points:[{x:OPT.l, y:OPT.net, col:DL.SER[2], label:`ótimo ${nf(OPT.l,2)}× · ${f(OPT.net)}`, dx:8, dy:-10}]})(api);
      }},
    {name:'Ótimo × imposto e custo', prov:'calc', note:`<b>Cálculo exato</b> da alavancagem ótima (dívida/EBITDA) para combinações de custo de quebra c (linhas, % de Vu) e alíquota τ (colunas); o resto do exemplo é o mesmo. A célula de c = 35% e τ = 34% é ${nf(OPT.l,2)}×. Alíquota maior empurra o ótimo para cima; custo de quebra maior, para baixo. A curva de PD é a mesma ilustrativa do exemplo, então os números mostram a direção do efeito, não uma regra de mercado.`,
      fn: api => {
        const cs = [.2,.3,.35,.4,.5], ts = [.21,.28,.34,.40];
        const vals = cs.map(c=>ts.map(t=>run({c, tax:t}).opt.l));
        return DL.C.heat({rows:cs.map(c=>'custo '+nf(c*100,0)+'%'), cols:ts.map(t=>'τ '+nf(t*100,0)+'%'), vals, fmt:v=>nf(v,2)+'×', nums:true, vl:'alavancagem ótima', col:DL.SER[0]})(api);
      }}
  ],
  cards:{
    oque:'Método que avalia a empresa em partes: o <b>valor sem dívida</b> mais o valor de cada efeito do financiamento (escudo fiscal, custo de quebra). Mostra de onde vem o valor de uma estrutura de capital e permite mudar a dívida sem refazer a taxa de desconto.',
    intuicao:'Dívida é um remédio com dose: o escudo fiscal cura até certo ponto e depois o <b>risco de quebra</b> pesa mais. O APV mede onde o ganho líquido pára de crescer.',
    quando:'Aquisições alavancadas, recapitalizações e projetos em que a dívida muda ao longo do tempo, caso em que o WACC constante falha. O banco usa o APV para ver quanto de dívida a empresa suporta sem destruir valor e para dimensionar o LTV.',
    limite:'A PD, o custo de quebra e a curva entre alavancagem e risco são premissas difíceis de estimar; aqui são ilustrativas. A dívida é tratada como perpétua e fixa, sem custos de agência nem informação assimétrica. O ótimo sai muito sensível a esses insumos, e o gráfico mostra que o topo é plano.',
    custo:'Esforço médio: o Vu é um DCF comum, mas o custo esperado de distress exige uma curva de PD e uma estimativa do custo de quebra, sem fonte pública única. O cálculo roda em milissegundos; o trabalho está em defender as premissas.'
  },
  refs:[
    {k:'paper', t:'Myers, S. C. (1974). Interactions of Corporate Financing and Investment Decisions — Implications for Capital Budgeting. Journal of Finance, 29(1), 1–25.', u:'https://doi.org/10.1111/j.1540-6261.1974.tb00021.x'},
    {k:'read', t:'Koller, T.; Goedhart, M.; Wessels, D. (2020). Valuation: Measuring and Managing the Value of Companies (7th ed.). Wiley.'}
  ],
  books:[['koller','APV, WACC e o valor do escudo fiscal na avaliação de empresas'],['damodaran','Estrutura de capital, custo de quebra e valor da dívida'],['rosenbaum','Financiamento de aquisições e capacidade de endividamento']]
});
})();
