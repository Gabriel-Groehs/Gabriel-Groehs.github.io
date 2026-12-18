/* Colchões de capital e limite de distribuição (MDA) — BCBS (2010, rev. 2011), Basel III: A Global Regulatory Framework for More Resilient Banks and Banking Systems (bcbs189).
   Padrão: CET1 mínimo de 4,5% do RWA + colchão de conservação de 2,5% + colchão contracíclico de 0% a 2,5%; dentro do colchão (entre 4,5% e a pilha), o banco retém uma parte
   do lucro por QUARTIL do colchão: 100%, 80%, 60% e 40% (quartil mais baixo ao mais alto); acima da pilha, sem restrição. Fatores como o autor os conhece: confira o bcbs189 (tabela de
   padrões de conservação). Simplificação: o CET1 usado para cumprir Nível I (6%) e capital total (8%) não é descontado (supõe-se AT1 e Nível II suficientes).
   Exemplo: o Banco do modelo de Capital: CET1 260, RWA 2.000 (13,0%). Contracíclico de 2,0% = hipótese ILUSTRATIVA (o regulador o aciona em fase de expansão).
   Estresse do ICAAP: o ponto mais baixo do modelo de Capital (CET1 ≈ 164 sobre RWA ≈ 2.186 = 7,50%, arredondado). Estresse severo: CET1/RWA de 6,0% (premissa).
   Lucro do ano seguinte de 40 e payout planejado de 40% (como no modelo de Capital) são ilustrativos; RWA constante na reconstrução.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const CET = 260, RWA = 2000, MIN = .045, CONS = .025, CCY = .02, RWAS = 2186, CETS = 164, SEV = .06, LUC = 40, PAY = .40;
const RET = [1, .8, .6, .4];
const STACK = MIN + CONS + CCY, BUF = CONS + CCY, W = BUF / 4;
function quart(r) { if (r > STACK) return -1; const x = (r - MIN) / W; return Math.min(3, Math.max(0, Math.ceil(x - 1e-9) - 1)); }
const maxPay = r => { const q = quart(r); return q < 0 ? 1 : 1 - RET[q]; };
function rebuild(r0, n) { const out = []; let cet = r0 * RWAS; for (let t = 0; t <= n; t++) { const r = cet / RWAS, mp = maxPay(r), pay = Math.min(PAY, mp); out.push({t, cet, r, q:quart(r), mp, pay}); cet += LUC * (1 - pay); } return out; }
const K1 = MIN * RWA, K2 = CONS * RWA, K3 = CCY * RWA, KS = STACK * RWA, R0 = CET / RWA, SL = CET - KS;
const rI = CETS / RWAS, qI = quart(rI), mI = maxPay(rI);
const qS = quart(SEV), mS = maxPay(SEV), cS = SEV * RWAS, dPlan = PAY * LUC, dMax = mS * LUC, dCut = dPlan - Math.min(dPlan, dMax);
const PATH = rebuild(SEV, 6); let NY = 0; while (PATH[NY].r <= STACK) NY++;
const QB = [0,1,2,3].map(i => ({lo:MIN + i * W, hi:MIN + (i + 1) * W, ret:RET[i], pay:1 - RET[i]}));
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);

DL.model({
  id:'colchoes', name:'Colchões', full:'Colchões de capital: conservação, contracíclico e o limite de distribuição de lucros (MDA) por quartil', year:2010,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Basel III: A Global Regulatory Framework for More Resilient Banks and Banking Systems (bcbs189, rev. 2011)',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`A pilha de CET1 do Banco é ${pc(STACK)} do RWA (4,5% + 2,5% + contracíclico ilustrativo de 2,0%); hoje tem ${pc(R0)}. A 6,0%, o MDA limita o payout a ${pc(mS,0)} do lucro, e a pilha volta em ${NY} anos.`,
  diaTitle:'Mínimo + conservação + contracíclico → quartis do MDA → estresse → limite de payout → reconstrução do capital',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    let g = '';
    /* ---------- 1-3. pilha de capital ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'PILHA DE CET1 · % DO RWA',tw:tw('PILHA DE CET1 · % DO RWA'),s:0,n:0,hot:[0]});
    const ps = 10.2, base = 198, tx0 = 50, tw0 = 64;
    const seg = [[MIN,0,HUE[0],'mínimo 4,5%'],[CONS,1,HUE[1],'conservação 2,5%'],[CCY,2,HUE[3],'contracíclico 2,0%']];
    let acc = 0;
    seg.forEach(([v,n,c,nm])=>{ const h = v * 100 * ps, y = base - acc - h; g += rc(tx0,y,tw0,h,n,c,.85) + L(tx0+tw0+10,y+h/2+4,nm,n,{c:'t1',size:10.5}); acc += h; });
    const hf = SL / RWA * 100 * ps;
    g += `<rect x="${tx0}" y="${base-acc-hf}" width="${tw0}" height="${hf}" rx="2" fill="#13917f" fill-opacity=".25" stroke="#13917f" stroke-dasharray="3 3" ${D.dat({s:2,n:2,hot:[2]})}/>`;
    g += L(tx0+tw0+10,base-acc-hf/2+4,`folga ${nf(SL/RWA*100,1)} p.p.`,2,{c:'tmb',size:10.5});
    g += T(tx0+tw0/2,base-acc-hf/2+4,pc(R0),2,{c:'tmb',size:10});
    g += ln(tx0-4,base-acc,tx0+tw0+4,base-acc,2,'3 3','#444') + L(tx0+tw0+10,base-acc-hf-6,`CET1 hoje ${pc(R0)}`,2,{c:'t2',size:9.5});
    g += L(34,212,`pilha = 4,5 + 2,5 + 2,0 = ${pc(STACK)} do RWA`,2,{c:'tmb',size:10});
    g += ln(tx0,base,tx0+tw0,base,0);
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- exigência em R$ ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'EXIGÊNCIA EM R$ MI',tw:tw('EXIGÊNCIA EM R$ MI'),s:0,n:0,hot:[0]});
    g += L(346,50,'RWA',0,{c:'t1'}) + Rr(618,50,nf(RWA,0),0);
    g += ln(342,56,618,56,0);
    [['mínimo de CET1 · 4,5%',K1,0],['conservação · 2,5%',K2,1],['contracíclico · 2,0%',K3,2]].forEach(([nm,v,n],i)=>{ const y = 74 + i * 18;
      g += L(346,y,nm,n,{c:'t1',size:10.5}) + Rr(618,y,nf(v,1),n) + rc(346,y+4,v*.9,3,n,HUE[[0,1,3][i]],.85); });
    g += ln(342,134,618,134,2);
    g += L(346,150,`pilha = ${pc(STACK)} × RWA`,2,{c:'tmb'}) + Rr(618,150,nf(KS,1),2,{c:'tmb'});
    g += L(346,168,'CET1 do Banco',2,{c:'t1'}) + Rr(618,168,nf(CET,1),2);
    g += L(346,186,'folga sobre a pilha',2,{c:'t1'}) + Rr(618,186,nf(SL,1),2,{c:'tmb'});
    g += L(346,208,'RWA do modelo de Capital; contracíclico ilustrativo',2,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:3,n:3,flow:false});
    g += B(330,18,1);
    /* ---------- 4. degraus do MDA ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'QUARTIS DO COLCHÃO · MDA',tw:tw('QUARTIS DO COLCHÃO · MDA'),s:3,n:3,hot:[3]});
    const sx = r => 662 + (r - .045) / .055 * 262, sy = p => 170 - p * .85;
    g += L(660,50,'payout máximo (% do lucro) por faixa de CET1',3,{c:'t1',size:9.5});
    QB.forEach((q,i)=>{ g += rc(sx(q.lo),sy(q.pay*100),sx(q.hi)-sx(q.lo),q.pay*100*.85,3,HUE[3],.18+i*.1,[3]) + T((sx(q.lo)+sx(q.hi))/2,sy(q.pay*100)-4,nf(q.pay*100,0)+'%',3,{size:9.5,c:'tmb'}); });
    g += rc(sx(STACK),sy(100),sx(.055)-sx(STACK),100*.85,3,'#13917f',.2) + T((sx(STACK)+sx(.055))/2,sy(100)-4,'livre',3,{size:9.5,c:'tmb'});
    g += ln(662,170,926,170,3);
    [MIN,QB[1].lo,QB[2].lo,QB[3].lo,STACK].forEach(r=>{ g += T(sx(r),183,nf(r*100,2),3,{c:'t2',size:9}); });
    g += L(660,200,'CET1 / RWA (%); retenção 100/80/60/40% nos quartis',3,{c:'t2',size:9.5});
    g += `<circle cx="${sx(rI)}" cy="${sy(mI*100)}" r="4" fill="${HUE[4]}" ${D.dat({s:4,n:4,hot:[4]})}/>` + `<circle cx="${sx(SEV)}" cy="${sy(mS*100)}" r="4" fill="${HUE[6]}" ${D.dat({s:5,n:5,hot:[5]})}/>`;
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:4,n:4});
    g += B(644,18,3);
    /* ---------- 5. estresse do ICAAP ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'ESTRESSE DO ICAAP',tw:tw('ESTRESSE DO ICAAP'),s:4,n:4,hot:[4]});
    g += L(34,268,'CET1 / RWA',4,{c:'t1'}) + Rr(302,268,`${nf(CETS,0)} / ${nf(RWAS,0)} = ${pc(rI,2)}`,4,{c:'tmb'});
    g += L(34,286,'pilha exigida',4,{c:'t1'}) + Rr(302,286,pc(STACK),4);
    g += L(34,304,'dentro do colchão: quartil',4,{c:'t1'}) + Rr(302,304,`${qI+1}º (${nf(QB[qI].lo*100,2)} a ${nf(QB[qI].hi*100,2)})`,4);
    g += L(34,322,'retenção mínima do lucro',4,{c:'t1'}) + Rr(302,322,pc(RET[qI],0),4);
    g += L(34,340,'payout máximo',4,{c:'tmb'}) + Rr(302,340,pc(mI,0),4,{c:'tmb'});
    g += L(34,358,'ponto mais baixo do estresse do modelo de Capital',4,{c:'t2',size:9.5});
    g += D.box({x:34,y:372,w:268,h:48,t:`payout ≤ ${pc(mI,0)} · planejado ${pc(PAY,0)}`,sub:'no limite: o dividendo planejado cabe, sem folga',s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:5,n:5,flow:false});
    g += B(18,234,4);
    /* ---------- 6. estresse severo ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'ESTRESSE SEVERO · MDA',tw:tw('ESTRESSE SEVERO · MDA'),s:5,n:5,hot:[5]});
    g += L(346,268,'CET1 / RWA',5,{c:'t1'}) + Rr(614,268,`${nf(cS,1)} / ${nf(RWAS,0)} = ${pc(SEV)}`,5,{c:'tmb'});
    g += L(346,286,'quartil do colchão',5,{c:'t1'}) + Rr(614,286,`${qS+1}º (${nf(QB[qS].lo*100,2)} a ${nf(QB[qS].hi*100,2)})`,5);
    g += L(346,304,'retenção mínima · payout máximo',5,{c:'t1'}) + Rr(614,304,`${pc(RET[qS],0)} · ${pc(mS,0)}`,5,{c:'tmb'});
    g += ln(342,312,618,312,5);
    g += L(346,328,`lucro do ano ${nf(LUC,0)}; dividendo planejado ${pc(PAY,0)}`,5,{c:'t1'}) + Rr(614,328,nf(dPlan,1),5);
    g += L(346,344,`limite do MDA: ${pc(mS,0)} × ${nf(LUC,0)}`,5,{c:'t1'}) + Rr(614,344,nf(dMax,1),5,{c:'tmb'});
    g += L(346,360,'dividendo retido a mais',5,{c:'t1'}) + Rr(614,360,nf(dCut,1),5);
    g += D.box({x:346,y:372,w:268,h:48,t:`dividendo ${nf(dPlan,0)} → ${nf(dMax,0)}`,sub:`corte de ${nf(dCut,0)}: o capital fica no banco`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:6,n:6,flow:false});
    g += B(330,234,5);
    /* ---------- 7. reconstrução ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'RECONSTRUÇÃO DO CET1',tw:tw('RECONSTRUÇÃO DO CET1'),s:6,n:6,hot:[6]});
    g += L(660,264,'ano',6,{c:'tmb'}) + ['CET1','% RWA','payout'].map((h,i)=>Rr([756,836,926][i],264,h,6,{c:'tmb'})).join('');
    g += ln(656,270,934,270,6);
    PATH.slice(0,NY + 1).forEach((x,i)=>{ const y = 286 + i * 17, ok = x.r > STACK;
      g += L(660,y,String(x.t),6,{c:'t1'}) + Rr(756,y,nf(x.cet,1),6) + Rr(836,y,pc(x.r,2),6,{c:ok?'tmb':'tm'}) + Rr(926,y,ok?'livre':pc(x.pay,0),6,{c:'t2'}); });
    g += L(660,356,`sem corte de capital: ${NY} anos até acima de ${pc(STACK)}`,6,{c:'t1',size:9.5});
    g += D.box({x:660,y:372,w:268,h:48,t:`pilha de volta em ${NY} anos`,sub:`lucro ${nf(LUC,0)}/ano, payout ${pc(PAY,0)}, RWA constante`,s:6,n:6,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,6);
    /* ---------- trajetória ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'CET1 / RWA · SEVERO ATÉ A PILHA',tw:tw('CET1 / RWA · SEVERO ATÉ A PILHA'),s:6,n:6,hot:[6]});
    const tx1 = t => 74 + t * 54, ty = r => 572 - (r * 100 - 5) * 12.5;
    g += ln(66,572,400,572,6) + ln(66,484,66,572,6);
    [QB[1].lo,QB[2].lo,QB[3].lo].forEach(r=>{ g += ln(66,ty(r),400,ty(r),6,'1 3','#b9c3ce'); });
    g += ln(66,ty(STACK),400,ty(STACK),6,'4 3','#13917f') + L(330,ty(STACK)-4,`pilha ${pc(STACK)}`,6,{c:'t2',size:9.5});
    g += Rr(60,ty(STACK)+3,'9%',6,{c:'t2',size:9}) + Rr(60,ty(.075)+3,'7,5%',6,{c:'t2',size:9}) + Rr(60,ty(.06)+3,'6%',6,{c:'t2',size:9});
    for (let t = 0; t <= 5; t++) g += T(tx1(t),584,String(t),6,{c:'t2',size:9});
    const pp = []; for (let t = 0; t <= 5; t++) pp.push(`${tx1(t).toFixed(1)},${ty(PATH[t].r).toFixed(1)}`);
    g += `<polyline points="${pp.join(' ')}" fill="none" stroke="${HUE[6]}" stroke-width="2.2" ${D.dat({s:6,n:6,hot:[6]})}/>`;
    PATH.slice(0,NY + 1).forEach((x,i)=>{ g += `<circle cx="${tx1(i)}" cy="${ty(x.r)}" r="3.6" fill="${i===NY?HUE[2]:HUE[4]}" ${D.dat({s:6,n:6,hot:[6]})}/>`; });
    g += L(420,478,'payout limitado pelo quartil',6,{c:'tmb'});
    g += L(420,498,`ano 0 (${pc(SEV)}): payout ${pc(PATH[0].pay,0)}; retém ${nf(LUC*(1-PATH[0].pay),0)}`,6,{c:'t1'});
    g += L(420,514,`ano 1 (${pc(PATH[1].r,1)}): payout ${pc(PATH[1].pay,0)}; retém ${nf(LUC*(1-PATH[1].pay),0)}`,6,{c:'t1'});
    g += L(420,530,`ano 2 (${pc(PATH[2].r,1)}): payout ${pc(PATH[2].pay,0)}; retém ${nf(LUC*(1-PATH[2].pay),0)}`,6,{c:'t1'});
    g += L(420,550,`ano ${NY}: ${pc(PATH[NY].r,1)} > ${pc(STACK)}, sem restrição`,6,{c:'tmb'});
    g += L(420,570,'RWA e lucro constantes: ilustração',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'MDA  maximum distributable amount',0,{c:'t2'}) + L(660,494,'conservação  colchão de 2,5% de CET1',0,{c:'t2'}) + L(660,510,'contracíclico  0 a 2,5%, definido pelo regulador',0,{c:'t2'}) + L(660,526,'quartil  quarto do colchão (retenção 100/80/60/40%)',0,{c:'t2'});
    g += L(660,545,'Contracíclico de 2,0% e lucro ilustrativos.',0,{c:'t2',size:10}) + L(660,570,'Banco do modelo de Capital; R$ milhões.',0,{c:'t2',size:10}) + L(660,583,'AT1 e Nível II supostos suficientes.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Mínimo de CET1', d:'$K_1=4{,}5\\%\\cdot RWA$', cap:`O Basileia III exige capital principal (CET1) de pelo menos <b>4,5% do RWA</b>. Com RWA de R$ ${nf(RWA,0)} mi (o do modelo de Capital do atlas), o mínimo é <b>${nf(K1,0)}</b>. O CET1 do Banco é ${nf(CET,0)}, ou ${pc(R0)}: bem acima, mas o mínimo é só a primeira camada da pilha.`,
      sym:[['K_1','CET1 mínimo exigido'],['RWA','ativos ponderados pelo risco']], ex:`K_1=0{,}045\\times${tx(RWA,0)}=${tx(K1,0)}`},
    {t:'Conservação', d:'$K_2=2{,}5\\%\\cdot RWA$', cap:`Sobre o mínimo, o padrão cria o <b>colchão de conservação de 2,5%</b>, também em CET1: ${nf(K2,0)}. Ele pode ser usado em tempos ruins, mas ao entrar nele o banco passa a ter limites à distribuição de lucros (dividendos, recompras, bônus). Com mínimo e conservação, a pilha é 7,0% do RWA, ou ${nf(K1+K2,0)}.`,
      sym:[['K_2','colchão de conservação']], ex:`K_2=0{,}025\\times${tx(RWA,0)}=${tx(K2,0)}`},
    {t:'Contracíclico', d:'$K_3=CCyB\\cdot RWA$', cap:`O <b>colchão contracíclico</b> vai de 0 a 2,5% e é definido pelo regulador conforme o ciclo de crédito. Aqui, por hipótese ilustrativa, está em ${pc(CCY)}: ${nf(K3,0)}. A pilha chega a <b>${pc(STACK)}</b> do RWA (${nf(KS,0)}). Com CET1 de ${nf(CET,0)}, a folga é de ${nf(SL,0)}, ${nf(SL/RWA*100,1)} p.p.`,
      sym:[['CCyB','colchão contracíclico (0 a 2,5%)'],['K_3','CET1 exigido pelo contracíclico']], ex:`K_1+K_2+K_3=${tx(K1,0)}+${tx(K2,0)}+${tx(K3,0)}=${tx(KS,0)}`},
    {t:'Quartis do MDA', d:'$q=\\lceil (r-4{,}5\\%)/w\\rceil$', cap:`Entre 4,5% e a pilha, o colchão (${pc(BUF)}) se divide em <b>quatro quartis</b> de ${nf(W*100,3)} p.p. Em cada um, o banco precisa reter uma parte do lucro: 100% no mais baixo, 80%, 60% e 40% no mais alto; acima da pilha, nenhuma restrição. O limite de payout é o complemento: 0%, 20%, 40% e 60%. É o MDA (valor máximo distribuível).`,
      sym:[['r','CET1 / RWA'],['w','largura do quartil = colchão / 4'],['ret_q','retenção mínima do quartil q']], ex:`w=\\dfrac{4{,}5\\%}{4}=${tx(W*100,3)}\\%;\\ ret=100,\\,80,\\,60,\\,40\\%`},
    {t:'Estresse do ICAAP', d:'$r=CET1/RWA$', cap:`No ponto mais baixo do estresse do modelo de Capital, o CET1 é ${nf(CETS,0)} sobre RWA de ${nf(RWAS,0)}: <b>${pc(rI,2)}</b>, acima dos 7,0% de mínimo mais conservação, mas dentro do colchão (pilha de ${pc(STACK)}). Cai no ${qI+1}º quartil, com retenção de ${pc(RET[qI],0)}: o payout fica em até <b>${pc(mI,0)}</b>, justo o planejado.`,
      sym:[['r','CET1 sobre RWA no estresse'],['q','quartil em que r cai']], ex:`r=\\dfrac{${tx(CETS,0)}}{${tx(RWAS,0)}}=${tx(rI*100,2)}\\%\\Rightarrow q=${qI+1},\\ D_{max}=${tx(mI*100,0)}\\%`, ms:5200},
    {t:'Estresse severo', d:'$D=\\min(d,\\,1-ret_q)\\,L$', cap:`Num estresse mais severo, o CET1 vai a <b>${pc(SEV)}</b> do RWA (${nf(cS,0)}), no ${qS+1}º quartil: retenção de ${pc(RET[qS],0)} e payout de no máximo <b>${pc(mS,0)}</b>. Sobre o lucro de ${nf(LUC,0)}, o MDA permite ${nf(dMax,0)} de dividendos, contra ${nf(dPlan,0)} planejados: o Banco retém <b>${nf(dCut,0)}</b> a mais.`,
      sym:[['d','payout planejado (40%)'],['L','lucro do ano (assumido)'],['D','dividendo permitido']], ex:`D=\\min(0{,}40,\\,${tx(mS,2)})\\times${tx(LUC,0)}=${tx(Math.min(dPlan,dMax),0)}`, ms:5200},
    {t:'Reconstrução', d:'$\\Delta CET1=L-D_t$', cap:`A cada ano, o capital retido reconstrói o CET1, e o quartil sobe. Do ${pc(SEV)}: payout ${pc(PATH[0].pay,0)}, CET1 ${pc(PATH[1].r,2)}; depois ${pc(PATH[2].r,2)}; no ano ${NY}, <b>${pc(PATH[NY].r,2)}</b>, acima da pilha de ${pc(STACK)}. Com lucro de ${nf(LUC,0)} e RWA constante, o banco passa <b>${NY} anos</b> com distribuição limitada.`,
      sym:[['D_t','payout permitido no ano t'],['L','lucro do ano']], ex:`CET1_1=${tx(cS,1)}+${tx(LUC,0)}\\times(1-${tx(PATH[0].pay,2)})=${tx(PATH[1].cet,1)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'K_1=4{,}5\\%\\cdot RWA', lbl:'CET1 mínimo'},
    {n:1, tex:'K_2=2{,}5\\%\\cdot RWA', lbl:'colchão de conservação'},
    {n:2, tex:'K_3=CCyB\\cdot RWA,\\quad CCyB\\in[0;\\,2{,}5\\%]', lbl:'colchão contracíclico, definido pelo regulador'},
    {n:3, tex:'q=\\Big\\lceil\\dfrac{r-4{,}5\\%}{(2{,}5\\%+CCyB)/4}\\Big\\rceil,\\quad ret_q\\in\\{100,80,60,40\\}\\%', lbl:'quartil do colchão e retenção mínima do lucro'},
    {n:4, tex:'r=\\dfrac{CET1}{RWA}', lbl:'CET1 no estresse e quartil'},
    {n:5, tex:'D=\\min\\big(d,\\;1-ret_q\\big)\\cdot L', lbl:'dividendo permitido (MDA)'},
    {n:6, tex:'CET1_{t+1}=CET1_t+L-D_t', lbl:'reconstrução do capital pelo lucro retido'}
  ],
  charts:[
    {name:'Payout máximo × CET1', prov:'calc', note:`<b>Cálculo exato</b> do limite de payout por quartil, com pilha de ${pc(STACK)} (contracíclico ilustrativo). Marcos: ICAAP (${pc(rI,2)}: ${pc(mI,0)}) e severo (${pc(SEV)}: ${pc(mS,0)}).`,
      fn: api => { const st = [[4.5,0],[QB[0].hi*100,0],[QB[0].hi*100,20],[QB[1].hi*100,20],[QB[1].hi*100,40],[QB[2].hi*100,40],[QB[2].hi*100,60],[STACK*100,60],[STACK*100,100],[11,100]];
        return DL.C.lines({series:[{name:'payout máximo', pts:st, col:DL.SER[3], w:2.4}],
          xmin:4.5, xmax:11, ymin:0, ymax:110, xt:[4.5,6,7.5,9,10.5], yt:[0,20,40,60,100], xf:v=>nf(v,1)+'%', yf:v=>nf(v,0)+'%', tf:v=>nf(v,0)+'%', xl:'CET1 / RWA', yl:'payout máximo',
          points:[{x:rI*100, y:mI*100, col:DL.SER[4], label:'ICAAP '+pc(rI,1), dx:-8, dy:-10, align:'right'},{x:SEV*100, y:mS*100, col:DL.SER[6], label:'severo '+pc(SEV,1), dx:-8, dy:-10, align:'right'}]})(api); }},
    {name:'Reconstrução do CET1', prov:'calc', note:`<b>Cálculo exato</b>: CET1/RWA desde ${pc(SEV)}, com lucro de ${nf(LUC,0)}/ano, payout de ${pc(PAY,0)} limitado pelo MDA. Cruza a pilha de ${pc(STACK)} no ano ${NY} (ilustrativo).`,
      fn: api => { const ps = PATH.map(x=>[x.t, x.r*100]);
        return DL.C.lines({series:[{name:'CET1 / RWA', pts:ps, col:DL.SER[0], w:2.4},{name:`pilha ${pc(STACK)}`, pts:[[0,STACK*100],[6,STACK*100]], col:'#8a96a3', dash:[5,4], w:1.4}],
          xmin:0, xmax:6, ymin:5, ymax:13, xt:[0,1,2,3,4,5,6], yt:[5,7,9,11,13], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,2)+'%', xl:'anos desde o estresse severo', yl:'CET1 / RWA',
          points:[{x:0, y:SEV*100, col:DL.SER[4], label:pc(SEV,1), dx:8, dy:14},{x:NY, y:PATH[NY].r*100, col:DL.SER[2], label:pc(PATH[NY].r,1), dx:-8, dy:-10, align:'right'}]})(api); }}
  ],
  cards:{
    oque:'Camadas de CET1 acima do mínimo de 4,5%: o colchão de conservação (2,5%) e o contracíclico (0 a 2,5%). Quem entra no colchão não é proibido de operar, mas tem a distribuição de lucros limitada por quartil (MDA).',
    intuicao:'É um reservatório de emergência com trava: pode ser usado na crise, mas quanto mais baixo o nível, mais água o banco é obrigado a guardar em vez de pagar a quem espera dividendos.',
    quando:'Planejamento de capital e política de dividendos: definir a meta de CET1 acima da pilha, antecipar o efeito de um estresse sobre dividendos e bônus, e acompanhar o contracíclico definido pelo regulador.',
    limite:'Os fatores de quartil seguem o padrão como o autor os conhece (confira o bcbs189); o contracíclico de 2,0%, o lucro e o payout são ilustrativos; AT1 e Nível II são supostos suficientes, sem os colchões de importância sistêmica. A regra local do BCB pode diferir.',
    custo:'Baixo no cálculo (um quartil por ano); o custo real é o capital extra mantido acima do mínimo e os dividendos retidos quando o CET1 cai para dentro do colchão.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2010, rev. 2011). Basel III: A Global Regulatory Framework for More Resilient Banks and Banking Systems. bcbs189. Bank for International Settlements.'}
  ],
  books:[['bessis','Capital regulatório, solvência e distribuição de lucros'],['choudhry','Gestão de capital e do balanço']]
});
})();
