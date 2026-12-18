/* F-score de Piotroski (JAR 2000) — nove sinais binários de rentabilidade, alavancagem/liquidez e eficiência somados em F (0 a 9).
   Exemplo: Tomadora S.A. pede R$ 300 mi ao Banco; as demonstrações de dois anos (R$ mi) são ILUSTRATIVAS. A carteira de 150 tomadores é
   SINTÉTICA (PRNG com semente fixa dentro do modelo). As faixas de F e o multiplicador de PD são uma regra ilustrativa do Banco, não do artigo. */
(function(){
/* ---------- Tomadora S.A. (R$ milhões) ---------- */
const A2 = 760, A1 = 800, A0 = 850;           /* ativo no fim de t−2, t−1 e t */
const REV = [560, 580], GP = [148, 145], NI = [24, 22], CFO = 18;
const LTD = [280, 330], AC = [280, 270], PC = [220, 240];
const DEBT = 390, EBITDA = 78, COVL = 4.0, lev = DEBT / EBITDA;
const roa = [NI[0] / A2, NI[1] / A1], cfoA = CFO / A1, acc = roa[1] - cfoA;
const ltda = [LTD[0] / A1, LTD[1] / A0], liq = [AC[0] / PC[0], AC[1] / PC[1]];
const gm = [GP[0] / REV[0], GP[1] / REV[1]], trn = [REV[0] / A2, REV[1] / A1];
const SIG = [
  {k:'F1', nm:'ROA > 0', ok:roa[1] > 0},
  {k:'F2', nm:'CFO > 0', ok:CFO > 0},
  {k:'F3', nm:'ΔROA > 0', ok:roa[1] > roa[0]},
  {k:'F4', nm:'ACCRUAL < 0', ok:acc < 0},
  {k:'F5', nm:'ΔALAV < 0', ok:ltda[1] < ltda[0]},
  {k:'F6', nm:'ΔLIQ > 0', ok:liq[1] > liq[0]},
  {k:'F7', nm:'sem emissão', ok:true},
  {k:'F8', nm:'ΔMARGEM > 0', ok:gm[1] > gm[0]},
  {k:'F9', nm:'ΔGIRO > 0', ok:trn[1] > trn[0]}
];
const F = SIG.reduce((s, x) => s + (x.ok ? 1 : 0), 0);
/* carteira sintética do Banco */
const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = mulberry(58), NP = 150, cnt = Array(10).fill(0);
for (let i = 0; i < NP; i++) { const p = 0.20 + 0.65 * rnd(); let f = 0; for (let j = 0; j < 9; j++) if (rnd() < p) f++; cnt[f]++; }
const nLow = cnt.slice(0, 4).reduce((s, v) => s + v, 0), nMid = cnt.slice(4, 7).reduce((s, v) => s + v, 0), nHi = cnt.slice(7).reduce((s, v) => s + v, 0);
const below = cnt.slice(0, F).reduce((s, v) => s + v, 0);
/* risco de crédito (regra ilustrativa do Banco) */
const EAD = 300, LGD = .45, PD0 = .025;
const BANDS = [{nm:'F 0–3 · frágil', m:2.0}, {nm:'F 4–6 · neutro', m:1.0}, {nm:'F 7–9 · sólido', m:0.6}];
const band = F <= 3 ? 0 : F <= 6 ? 1 : 2;
const el = pd => ({pd, elp: pd * LGD, elr: pd * LGD * EAD});
const E0 = el(PD0), E1 = el(PD0 * BANDS[band].m), ELB = BANDS.map(x => el(PD0 * x.m));
const alerta = F <= 3 && lev > COVL;

/* formatação pt-BR */
const mn = '−';
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? mn : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pp = (v, d = 2) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : mn) + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const tp = (v, d = 2) => tx(v * 100, d) + '\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const sigTxt = [
  `${nf(NI[1], 0)} / ${nf(A1, 0)} = ${pp(roa[1])}`,
  `CFO = ${CFO} (${pp(cfoA)} do ativo)`,
  `${pp(roa[1])} − ${pp(roa[0])} = ${sg((roa[1] - roa[0]) * 100)} p.p.`,
  `${pp(roa[1])} − ${pp(cfoA)} = ${sg(acc * 100)} p.p.`,
  `LP/ativo ${pp(ltda[1], 1)} contra ${pp(ltda[0], 1)}`,
  `AC/PC ${nf(liq[1], 2)} contra ${nf(liq[0], 2)}`,
  'sem aporte de capital no ano',
  `LB/receita ${pp(gm[1], 1)} contra ${pp(gm[0], 1)}`,
  `receita/ativo ${nf(trn[1], 3)} contra ${nf(trn[0], 3)}`
];

DL.model({
  id:'piotroski', name:'F-score de Piotroski', full:'Nove sinais binários de rentabilidade, alavancagem e eficiência', year:2000,
  authors:'Joseph D. Piotroski', venue:'Journal of Accounting Research',
  fam:'cont', tipo:'emp', apps:['credito'],
  summary:`Nove sinais de 0 ou 1 resumem se o balanço melhora. A Tomadora S.A. soma F = ${F} de 9 e tem dívida de ${nf(lev, 1)}× o EBITDA: faixa frágil, PD de ${pp(E0.pd, 1)} para ${pp(E1.pd, 1)}.`,
  diaTitle:'demonstrações de dois anos → 9 sinais (rentabilidade, alavancagem, eficiência) → F → faixa → PD e perda esperada',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const sigRow = (px,y,i,n) => {
      const x = SIG[i], c = x.ok ? HUE[2] : HUE[4];
      return L(px+16,y,x.k+' · '+x.nm,n,{c:'tmb'}) + L(px+16,y+15,sigTxt[i],n,{c:'t2',size:10})
        + rc(px+252,y-14,32,24,n,c,.8) + T(px+268,y+3,x.ok?'1':'0',n,{c:'tmb',size:13,fill:'#fff'});
    };
    let g = '';
    /* ---------- 1. demonstrações ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'TOMADORA S.A. · R$ MI',tw:150,s:0,n:0,hot:[0]});
    g += Rr(214,46,'t−1',0,{c:'tmb'}) + Rr(304,46,'t',0,{c:'tmb'}) + ln(28,52,306,52,0);
    [['Ativo no início do ano',nf(A2,0),nf(A1,0)],['Ativo no fim do ano',nf(A1,0),nf(A0,0)],['Receita',nf(REV[0],0),nf(REV[1],0)],['Lucro bruto',nf(GP[0],0),nf(GP[1],0)],['Lucro líquido',nf(NI[0],0),nf(NI[1],0)],['Caixa operacional (CFO)','—',nf(CFO,0)],['Dívida de longo prazo',nf(LTD[0],0),nf(LTD[1],0)],['AC / PC',nf(AC[0],0)+' / '+nf(PC[0],0),nf(AC[1],0)+' / '+nf(PC[1],0)]].forEach(([a,u,v],i)=>{
      g += L(30,70+i*16,a,0,{c:'t2'}) + Rr(214,70+i*16,u,0) + Rr(304,70+i*16,v,0,{c:'tmb'}); });
    g += T(168,208,'sem emissão de capital · dívida total R$ '+DEBT+' · EBITDA R$ '+EBITDA,0,{c:'t2',size:10});
    g += D.edge([[318,118],[330,118]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. rentabilidade ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'RENTABILIDADE · 4 SINAIS',tw:196,s:1,n:1,hot:[1]});
    for (let i=0;i<4;i++) g += sigRow(330,52+i*38,i,1);
    g += D.edge([[630,118],[644,118]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. alavancagem e liquidez ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'ALAVANCAGEM E LIQUIDEZ · 3',tw:220,s:2,n:2,hot:[2]});
    for (let i=0;i<3;i++) g += sigRow(644,66+i*50,4+i,2);
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. eficiência ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'EFICIÊNCIA OPERACIONAL · 2',tw:206,s:3,n:3,hot:[3]});
    for (let i=0;i<2;i++) g += sigRow(18,284+i*50,7+i,3);
    g += L(34,392,'Σ dos 9 sinais: '+SIG.filter(x=>x.ok).map(x=>x.k).join(' + ')+' = '+F,3,{c:'tmb'});
    g += L(34,410,'cada sinal vale 1 se a situação melhora, 0 se piora',3,{c:'t2',size:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. F-score ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'F-SCORE DA TOMADORA',tw:176,s:4,n:4,hot:[4]});
    const u = 266/10, fx = 346;
    SIG.forEach((x,i)=>{ const cx = fx+i*30; g += T(cx+13,262,x.k,4,{c:'t2',size:9.5}) + rc(cx,268,26,26,4,x.ok?HUE[2]:HUE[4],.8) + T(cx+13,286,x.ok?'1':'0',4,{c:'tmb',size:12,fill:'#fff'}); });
    g += L(fx,310,'faixa de F (regra do Banco)',4,{c:'t2',size:10});
    [[0,4,HUE[4]],[4,3,HUE[1]],[7,3,HUE[2]]].forEach(([a,w,c],i)=>{ g += rc(fx+a*u,318,w*u-2,14,4,c,.55,[4]); g += T(fx+(a+w/2)*u-1,358,['frágil','neutro','sólido'][i],4,{c:'t2',size:10}); });
    g += `<path d="M${fx+(F+.5)*u-1} 334 l-5 8 l10 0 z" fill="#1b2a3a" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += D.box({x:346,y:366,w:268,h:52,t:'F = '+F+' de 9',sub:'faixa '+['frágil','neutra','sólida'][band]+' · PD × '+nf(BANDS[band].m,1),s:4,n:4,badge:false,c:'gold',fs:15,fs2:10.5});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. carteira ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'CARTEIRA SINTÉTICA · 150',tw:180,s:5,n:5,hot:[5]});
    const hx = 664, hy = 278, hw = 262, hh = 78, hg = 3, bw = (hw - hg * 9) / 10, bcx = hx + F * (bw + hg) + bw / 2;
    g += D.bars({x:hx,y:hy,w:hw,h:hh,vals:cnt,max:Math.max(...cnt)+1,gap:hg,s:5,n:5,op:.7,labels:cnt.map((_,i)=>String(i)),cols:(i)=>i===F?HUE[1]:'var(--bc)'});
    g += D.call({x:bcx-bw/2+2,y:hy+12,tx:bcx-bw/2-8,ty:hy+4,t:'Tomadora · F = '+F,a:'end',s:5,n:5,hot:[5]});
    g += L(660,262,'nº de tomadores por F-score',5,{c:'t2',size:10});
    g += L(660,396,'F ≤ 3: '+nLow+' ('+pp(nLow/NP,0)+') · F 4–6: '+nMid+' · F ≥ 7: '+nHi,5,{c:'tmb',size:10});
    g += L(660,412,'abaixo da Tomadora: '+below+' de '+NP+' tomadores',5,{c:'t2',size:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. perda esperada ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'PERDA ESPERADA · EAD R$ '+EAD+' MI · LGD 45%',tw:330,s:6,n:6,hot:[6]});
    const c7 = [34,250,324,400,486,574], hd = ['faixa de F','m','PD','LGD','EL / EAD','EL (R$ mi)'];
    hd.forEach((h,i)=>{ g += T(c7[i],472,h,6,{c:'tmb',a:i?'middle':'start',size:10}); });
    g += ln(30,479,614,479,6);
    BANDS.forEach((x,i)=>{ const y = 497+i*18, hl = i===band, e = ELB[i];
      if (hl) g += rc(28,y-13,590,17,6,HUE[6],.14);
      g += L(c7[0],y,x.nm,6,{c:hl?'tmb':'t2'}) + T(c7[1],y,'× '+nf(x.m,1),6,{c:hl?'tmb':'t2'}) + T(c7[2],y,pp(e.pd,2),6,{c:hl?'tmb':'t2'}) + T(c7[3],y,pp(LGD,0),6,{c:'t2'}) + T(c7[4],y,pp(e.elp,2),6,{c:hl?'tmb':'t2'}) + T(c7[5],y,nf(e.elr,2),6,{c:hl?'tmb':'t2'}); });
    g += ln(30,543,614,543,6);
    g += L(c7[0],560,'custo da faixa frágil',6,{c:'tmb'}) + T(c7[2],560,'+'+nf((E1.pd-E0.pd)*100,2)+' p.p.',6,{c:'tmb'}) + T(c7[4],560,'+'+nf((E1.elp-E0.elp)*10000,0)+' pb',6,{c:'tmb'}) + T(c7[5],560,'+'+nf(E1.elr-E0.elr,2),6,{c:'tmb'});
    g += L(34,579,'dívida/EBITDA '+nf(lev,1)+'× > covenant '+nf(COVL,1)+'× e F ≤ 3: '+(alerta?'lista de observação do comitê':'sem alerta'),6,{c:'t2',size:10});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'F1…F9  sinais de Piotroski (0 ou 1)',0,{c:'t2'}) + L(660,494,'ROA  lucro líquido / ativo do início do ano',0,{c:'t2'}) + L(660,510,'ACCRUAL  ROA − CFO / ativo do início',0,{c:'t2'}) + L(660,526,'m  multiplicador de PD da faixa de F',0,{c:'t2'});
    g += rc(660,536,14,10,0,HUE[2],.8,[]) + L(680,545,'sinal = 1',0,{c:'t2',size:10}) + rc(742,536,14,10,0,HUE[4],.8,[]) + L(762,545,'sinal = 0',0,{c:'t2',size:10});
    g += L(660,570,'Balanços e carteira são ilustrativos (PRNG, semente fixa).',0,{c:'t2',size:10}) + L(660,583,'Valores em R$ milhões; Tomadora e Banco fictícios.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Dois balanços', d:'$LL,\\ CFO,\\ A,\\ LP,\\ AC/PC$', cap:`A Tomadora S.A. pede <b>R$ ${EAD} mi</b> ao Banco. O analista junta as demonstrações de dois anos: ativo, receita, lucro bruto, lucro líquido, caixa operacional, dívida de longo prazo e liquidez corrente. A dívida total é R$ ${DEBT} mi para um EBITDA de R$ ${EBITDA} mi, ou ${nf(lev,1)}×. Todos os números são ilustrativos.`,
      sym:[['A_{t-1}','ativo no início do ano t (fim de t−1)'],['LL,\\ CFO','lucro líquido e caixa operacional']], ex:`ROA_t=\\dfrac{${NI[1]}}{${A1}}=${tp(roa[1],2)}`},
    {t:'Rentabilidade', d:'$F_1\\ldots F_4$', cap:`Quatro sinais de rentabilidade. ROA e CFO positivos valem 1 cada (${pp(roa[1])} e R$ ${CFO} mi). O ROA caiu de ${pp(roa[0])} para ${pp(roa[1])}: ΔROA vale 0. O lucro supera o caixa em ${nf(acc*100,2)} p.p. do ativo, o accrual é positivo e o sinal vale 0. Subtotal: ${SIG.slice(0,4).filter(x=>x.ok).length} de 4.`,
      sym:[['ROA','lucro líquido sobre o ativo do início do ano'],['ACCRUAL','ROA menos CFO/ativo: lucro sem caixa']], ex:`ACCRUAL=${tp(roa[1],2)}-${tp(cfoA,2)}=+${tx(acc*100,2)}\\ \\text{p.p.}\\Rightarrow F_4=0`},
    {t:'Alavancagem', d:'$F_5\\ldots F_7$', cap:`Três sinais de estrutura financeira. A dívida de longo prazo subiu de ${pp(ltda[0],1)} para ${pp(ltda[1],1)} do ativo (vale 0) e a liquidez corrente caiu de ${nf(liq[0],2)} para ${nf(liq[1],2)} (vale 0). Sem emissão de capital no ano: vale 1. Subtotal: ${SIG.slice(4,7).filter(x=>x.ok).length} de 3.`,
      sym:[['ALAV','dívida de longo prazo sobre o ativo'],['LIQ','ativo circulante sobre passivo circulante']], ex:`\\Delta ALAV=${tp(ltda[1],1)}-${tp(ltda[0],1)}=+${tx((ltda[1]-ltda[0])*100,1)}\\ \\text{p.p.}\\Rightarrow F_5=0`},
    {t:'Eficiência', d:'$F_8,\\ F_9$', cap:`Dois sinais de eficiência. A margem bruta caiu de ${pp(gm[0],1)} para ${pp(gm[1],1)} e o giro do ativo, de ${nf(trn[0],3)} para ${nf(trn[1],3)}: os dois valem 0. A receita subiu, mas o lucro bruto, não, e o ativo cresceu mais do que a receita.`,
      sym:[['MARGEM','lucro bruto sobre receita'],['GIRO','receita sobre ativo do início do ano']], ex:`\\Delta MARGEM=${tp(gm[1],1)}-${tp(gm[0],1)}=${tx((gm[1]-gm[0])*100,1)}\\ \\text{p.p.}\\Rightarrow F_8=0`},
    {t:'F-score', d:'$F=\\sum_{j=1}^{9}F_j$', cap:`Somam-se os nove sinais: F = <b>${F} de 9</b> (ROA, CFO e ausência de emissão). Pela regra do Banco, F de 0 a 3 é faixa frágil, 4 a 6 neutra e 7 a 9 sólida. Piotroski usa F alto e baixo nas pontas da distribuição; os cortes aqui são do Banco, não do artigo.`,
      sym:[['F','soma dos nove sinais binários, de 0 a 9']], ex:`F=${SIG.map(x=>x.ok?1:0).join('+')}=${F}`},
    {t:'Carteira', d:'$F$ dos 150 tomadores', cap:`Na carteira sintética de ${NP} tomadores, ${nLow} (${pp(nLow/NP,0)}) têm F ≤ 3, ${nMid} ficam na faixa neutra e ${nHi} na sólida. A Tomadora (F = ${F}) está acima de ${below} tomadores e abaixo dos demais. O histograma serve para ver onde o F do tomador cai, não para estimar inadimplência.`,
      sym:[['n','tomadores na carteira sintética (150)']], ex:`P(F\\le3)=\\dfrac{${nLow}}{${NP}}=${tp(nLow/NP,1)}`},
    {t:'Preço do risco', d:'$PD^{aj}=PD_0\\cdot m(F)$', cap:`A PD-base do Banco é ${pp(PD0,1)}; na faixa frágil o multiplicador é ${nf(BANDS[0].m,1)}: PD de <b>${pp(E1.pd,1)}</b>. Com EAD de R$ ${EAD} mi e LGD de ${pp(LGD,0)}, a perda esperada vai de R$ ${nf(E0.elr,2)} mi a <b>R$ ${nf(E1.elr,2)} mi</b>. Com dívida de ${nf(lev,1)}× o EBITDA, acima do covenant de ${nf(COVL,1)}×, o comitê põe a Tomadora em observação.`,
      sym:[['PD_0','PD-base do Banco (2,5%)'],['m','multiplicador da faixa de F']], ex:`EL=${tp(E1.pd,1)}\\times${tp(LGD,0)}\\times${EAD}=${tx(E1.elr,2)}\\ (\\text{vs. }${tx(E0.elr,2)})`, ms:5400}
  ],
  fm:[
    {n:0, tex:'ROA_t=\\dfrac{LL_t}{A_{t-1}}', lbl:'rentabilidade sobre o ativo do início do ano (F1 = 1 se ROA > 0)'},
    {n:1, tex:'ACCRUAL_t=ROA_t-\\dfrac{CFO_t}{A_{t-1}}', lbl:'lucro sem caixa; F4 = 1 se ACCRUAL < 0', hot:[1]},
    {n:2, tex:'\\Delta ALAV_t=\\dfrac{LP_t}{A_t}-\\dfrac{LP_{t-1}}{A_{t-1}}', lbl:'F5 = 1 se a alavancagem de longo prazo cai'},
    {n:3, tex:'\\Delta MARGEM_t=\\dfrac{LB_t}{R_t}-\\dfrac{LB_{t-1}}{R_{t-1}}', lbl:'F8 = 1 se a margem bruta sobe'},
    {n:4, tex:'F=\\sum_{j=1}^{9}F_j,\\quad F_j\\in\\{0,1\\}', lbl:'F-score de Piotroski'},
    {n:5, tex:'PD^{aj}=PD_0\\cdot m(F)', lbl:'PD ajustada por faixa de F (regra ilustrativa do Banco)'},
    {n:6, tex:'EL=PD\\times LGD\\times EAD', lbl:'perda esperada anual'}
  ],
  charts:[
    {name:'F-score na carteira', prov:'sim', note:`Carteira <b>sintética</b> de ${NP} tomadores (semente fixa); cada sinal passa com probabilidade de 20% a 85%. A Tomadora (F = ${F}) está em laranja.`,
      fn: api => DL.C.bars({horiz:false, cats:cnt.map((_,i)=>String(i)), series:[{name:'Tomadores', vals:cnt, colf:i=>i===F?DL.SER[1]:DL.SER[0]}], dec:0, catHead:'F-score', yl:'nº de tomadores', ny:4, hl:[F]})(api)},
    {name:'Perda esperada por faixa', prov:'calc', note:`Contas exatas: EL = PD × LGD × EAD (PD-base ${pp(PD0,1)}, LGD ${pp(LGD,0)}, EAD R$ ${EAD} mi). Multiplicadores e cortes de F são <b>regra ilustrativa do Banco</b>.`,
      fn: api => DL.C.bars({horiz:false, cats:BANDS.map(x=>x.nm), series:[{name:'Perda esperada anual (R$ mi)', vals:ELB.map(e=>e.elr), colf:i=>i===band?DL.SER[1]:DL.SER[0]}], dec:2, catHead:'Faixa de F', yl:'R$ milhões por ano', ny:4, hl:[band]})(api)}
  ],
  cards:{
    oque:'Resume a saúde financeira de uma empresa em nove sinais de 0 ou 1: quatro de rentabilidade, três de alavancagem e liquidez, dois de eficiência. A soma, o F-score, vai de 0 a 9.',
    intuicao:'Em vez de prever um número, o F-score pergunta se o balanço melhorou ou piorou em cada frente. Poucos sinais positivos: o tomador piora em várias frentes.',
    quando:'Triagem rápida da carteira de crédito corporativo: ordenar tomadores por F, destacar os de F baixo e dívida alta e priorizar a revisão do comitê. Também em seleção de ações.',
    limite:'Sinais binários perdem a intensidade da mudança, e o corte de 0/1 é sensível a valores próximos de zero. Piotroski os aplicou a ações de alto valor contábil sobre preço; para crédito, as faixas e o multiplicador de PD precisam de calibração com a base do Banco.',
    custo:'Muito baixo: nove comparações entre dois balanços. O esforço está em obter demonstrações consistentes de dois anos e em calibrar a regra de PD contra a inadimplência observada.'
  },
  refs:[
    {k:'paper', t:'Piotroski, J. D. (2000). Value Investing: The Use of Historical Financial Statement Information to Separate Winners from Losers. Journal of Accounting Research, 38, 1–41.', u:'https://doi.org/10.2307/2672906'}
  ],
  books:[['penman','Qualidade do lucro, accruals e análise de demonstrações'],['bessis','PD, LGD, EAD e a perda esperada de uma exposição de crédito']]
});
})();
