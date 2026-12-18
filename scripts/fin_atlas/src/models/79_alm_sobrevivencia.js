/* Horizonte de sobrevivência — BCBS (2008), Principles for Sound Liquidity Risk Management and Supervision (os testes de estresse e o
   plano de contingência de financiamento, CFP, são princípios do documento; o cálculo semana a semana é uma ilustração do autor).
   Exemplo: o mesmo Banco do LCR (R$ mi): colchão = HQLA com haircut (caixa 100, títulos públicos 260, nível 2A 80 × 0,85, nível 2B 40 × 0,50 = 448);
   saídas de captação com os saldos do LCR (varejo estável 800, menos estável 500, empresas não operacionais 600, operacionais 200,
   instituições financeiras 150, linhas não usadas 400). Saída acumulada de cada grupo: B · r · (1 − e^(−t/τ)), t em semanas.
   O PARÂMETRO r (fração máxima) e o tempo τ são ASSUMIDOS (cenário combinado, mais severo que o LCR); entradas: 235 do LCR (175 + 60), lineares em 8 semanas.
   Gatilhos do CFP: 50% e 80% do colchão consumido (limites internos ilustrativos). Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const HQ = [{nm:'Caixa e reservas no BC',sh:'Caixa e reservas',v:100,h:0},{nm:'Títulos públicos federais',sh:'Títulos públicos',v:260,h:0},
            {nm:'Títulos de nível 2A',sh:'Títulos nível 2A',v:80,h:.15},{nm:'Ativos de nível 2B',sh:'Ativos nível 2B',v:40,h:.5}];
const OUT = [{sh:'Inst. financeiras',v:150,r:1,tau:1.2},{sh:'Empresas não operac.',v:600,r:.6,tau:5},{sh:'Depósitos operacionais',v:200,r:.4,tau:6},
             {sh:'Varejo menos estável',v:500,r:.2,tau:6},{sh:'Varejo estável',v:800,r:.1,tau:8},{sh:'Linhas não usadas',v:400,r:.3,tau:4}];
const ENT = 235, TE = 8, Y1 = .5, Y2 = .8, WK = [1,2,3,4,6,8,12], LCRSL = 335, EXTRA = 41;
const CBC = HQ.reduce((s, x) => s + x.v * (1 - x.h), 0), GROSS = HQ.reduce((s, x) => s + x.v, 0);
const outF = (t, m = 1) => OUT.reduce((s, x) => s + x.v * Math.min(1, x.r * m) * (1 - Math.exp(-t / x.tau)), 0);
const inF = t => ENT * Math.min(t, TE) / TE;
const net = (t, m = 1) => outF(t, m) - inF(t);
function cross(L, m = 1) { let t = 0; const dt = .05; while (t < 52 && net(t + dt, m) < L) t += dt; if (t >= 52) return null; let a = t, b = t + dt; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (net(c, m) < L) a = c; else b = c; } return (a + b) / 2; }
const hor = (m = 1, c = CBC) => cross(c, m);
const T1 = cross(Y1 * CBC), T2 = cross(Y2 * CBC), H0 = hor(), H1 = hor(1.25), N4 = net(30 / 7);
const H8 = net(8), NEED = H8 - CBC;
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const OSUM = OUT.reduce((s, x) => s + x.v * x.r, 0);

DL.model({
  id:'sobrevivencia', name:'Sobrevivência', full:'Horizonte de sobrevivência: colchão de liquidez contra as saídas acumuladas do estresse, semana a semana', year:2008,
  authors:'Basel Committee on Banking Supervision (BCBS)', venue:'Principles for Sound Liquidity Risk Management and Supervision',
  fam:'alm', tipo:'bal', apps:['banco','supervisao'],
  summary:`O colchão do Banco é R$ ${nf(CBC,0)} mi após haircuts. No estresse combinado (premissas ilustrativas), as saídas líquidas acumuladas o esgotam em ${nf(H0,1)} semanas (${nf(H0*7,0)} dias); com saídas 25% maiores, em ${nf(H1,1)}.`,
  diaTitle:'Colchão com haircut → saídas e entradas acumuladas → horizonte → gatilhos do CFP → severidade',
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
    /* ---------- 1. colchão ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'COLCHÃO DE LIQUIDEZ',tw:tw('COLCHÃO DE LIQUIDEZ'),s:0,n:0,hot:[0]});
    g += L(34,50,'ativo',0,{c:'tmb'}) + ['valor','haircut','líquido'].map((h,i)=>Rr([180,240,306][i],50,h,0,{c:'tmb'})).join('');
    g += ln(30,56,306,56,0);
    HQ.forEach((x,i)=>{ const y = 76 + i * 20;
      g += L(34,y,x.sh,0,{c:'t1',size:10.5}) + Rr(180,y,nf(x.v,0),0) + Rr(240,y,nf(x.h*100,0)+'%',0,{c:'t2'}) + Rr(306,y,nf(x.v*(1-x.h),1),0) + rc(34,y+5,x.v*.5,5,0,HUE[i<2?0:i<3?5:1],.85); });
    g += ln(30,162,306,162,0);
    g += L(34,178,'colchão',0,{c:'tmb'}) + Rr(180,178,nf(GROSS,0),0,{c:'tmb'}) + Rr(306,178,nf(CBC,1),0,{c:'tmb'});
    g += L(34,204,'o mesmo HQLA do LCR; ativos vendáveis em estresse',0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. saídas ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'SAÍDAS NO ESTRESSE',tw:tw('SAÍDAS NO ESTRESSE'),s:1,n:1,hot:[1]});
    g += L(346,50,'captação',1,{c:'tmb'}) + ['saldo','r máx.','τ','R$'].map((h,i)=>Rr([470,522,568,618][i],50,h,1,{c:'tmb'})).join('');
    g += ln(342,56,618,56,1);
    OUT.forEach((x,i)=>{ const y = 72 + i * 16;
      g += L(346,y,x.sh,1,{c:'t1'}) + Rr(470,y,nf(x.v,0),1) + Rr(522,y,nf(x.r*100,0)+'%',1,{c:'t2'}) + Rr(568,y,nf(x.tau,1),1,{c:'t2'}) + Rr(618,y,nf(x.v*x.r,0),1); });
    g += ln(342,170,618,170,1);
    g += L(346,186,'saída máxima acumulada',1,{c:'tmb'}) + Rr(618,186,nf(OSUM,0),1,{c:'tmb'});
    g += L(346,206,'τ em semanas; r e τ são premissas assumidas',1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. entradas ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'ENTRADAS CONTRATUAIS',tw:tw('ENTRADAS CONTRATUAIS'),s:2,n:2,hot:[2]});
    g += L(660,56,'crédito em dia (350 × 50%)',2,{c:'t1'}) + Rr(928,56,nf(350*Y1,1),2);
    g += L(660,74,'aplicações interfinanceiras (60)',2,{c:'t1'}) + Rr(928,74,nf(60,1),2);
    g += ln(656,82,934,82,2);
    g += L(660,98,'entradas computáveis',2,{c:'tmb'}) + Rr(928,98,nf(ENT,1),2,{c:'tmb'});
    const px = 664, pw = 250, py = 172, ph = 52;
    g += ln(px,py,px+pw,py,2) + ln(px,py-ph,px,py,2);
    g += `<polyline points="${px},${py} ${px+pw*TE/12},${py-ph} ${px+pw},${py-ph}" fill="none" stroke="${HUE[2]}" stroke-width="2.2" ${D.dat({s:2,n:2,hot:[2]})}/>`;
    [0,4,8,12].forEach(w=>{ g += T(px+pw*w/12,py+11,String(w),2,{c:'t2',size:9}); });
    g += L(px+4,py-ph-5,`${nf(ENT,0)} em ${TE} semanas, linear`,2,{c:'t1',size:9.5});
    g += L(660,206,'sem teto de 75%: comparação com o LCR de 30 dias',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. saída líquida ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'SAÍDA LÍQUIDA ACUMULADA',tw:tw('SAÍDA LÍQUIDA ACUMULADA'),s:3,n:3,hot:[3]});
    g += L(34,264,'sem',3,{c:'tmb'}) + ['saídas','entradas','líquida','colchão'].map((h,i)=>Rr([112,176,236,302][i],264,h,3,{c:'tmb'})).join('');
    g += ln(30,270,306,270,3);
    WK.forEach((w,i)=>{ const y = 284 + i * 14, n = net(w), hl = n >= CBC;
      g += L(34,y,String(w),3,{c:'t1'}) + Rr(112,y,nf(outF(w),0),3) + Rr(176,y,nf(inF(w),0),3) + Rr(236,y,nf(n,0),3,{c:hl?'tmb':'tm'}) + Rr(302,y,nf(CBC-n,0),3,{c:hl?'tmb':'tm'}); });
    g += ln(30,380,306,380,3);
    g += L(34,396,`colchão ${nf(CBC,0)}: negativo = esgotado`,3,{c:'t1'});
    g += L(34,412,`semana 4,3 (30 dias): líquida ${nf(N4,0)} contra ${nf(LCRSL,0)} do LCR`,3,{c:'t2',size:9.5});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. horizonte ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'HORIZONTE DE SOBREVIVÊNCIA',tw:tw('HORIZONTE DE SOBREVIVÊNCIA'),s:4,n:4,hot:[4]});
    const qx = 366, qw = 248, qy = 346, qh = 70, xt = t => qx + qw * t / 8, yt = v => qy - qh * v / 560;
    g += ln(qx,qy,qx+qw,qy,4) + ln(qx,qy-qh,qx,qy,4);
    [0,2,4,6,8].forEach(w=>{ g += T(xt(w),qy+11,String(w),4,{c:'t2',size:9}); });
    g += ln(qx,yt(CBC),qx+qw,yt(CBC),4,'4 3','#6f7f90') + L(qx+4,yt(CBC)-4,`colchão ${nf(CBC,0)}`,4,{c:'t2',size:9});
    const pts = []; for (let w = 0; w <= 8.001; w += .25) pts.push(`${xt(w).toFixed(1)},${yt(net(w)).toFixed(1)}`);
    g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${HUE[4]}" stroke-width="2.2" ${D.dat({s:4,n:4,hot:[4]})}/>`;
    g += `<circle cx="${xt(H0)}" cy="${yt(CBC)}" r="4" fill="${HUE[4]}" ${D.dat({s:4,n:4,hot:[4]})}/>` + L(xt(H0)+8,yt(CBC)+16,`${nf(H0,1)} sem`,4,{c:'tmb',size:9.5});
    g += L(346,266,'saída líquida acumulada N(t) (R$ mi)',4,{c:'t2',size:9.5});
    g += D.box({x:346,y:376,w:268,h:44,t:`sobrevive ${nf(H0,1)} semanas`,sub:`N(t) = ${nf(CBC,0)} em ${nf(H0*7,0)} dias`,s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. gatilhos ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'GATILHOS DO PLANO DE CONTINGÊNCIA',tw:tw('GATILHOS DO PLANO DE CONTINGÊNCIA'),s:5,n:5,hot:[5]});
    [['amarelo',Y1,T1,HUE[1],'comitê de liquidez, vende títulos'],['vermelho',Y2,T2,HUE[4],'aciona o CFP: repo e linha do BC'],['esgotado',1,H0,'#444','colchão zerado']].forEach(([nm,f,t,c,a],i)=>{ const y = 270 + i * 34;
      g += rc(660,y-11,10,10,5,c,.9) + L(676,y-2,`${nm} · ${f<1?'uso ≥ '+pc(f,0):'uso 100%'}`,5,{c:'tmb'}) + Rr(928,y-2,`${nf(t,1)} sem · ${nf(t*7,0)} d`,5,{c:'tmb'});
      g += L(676,y+13,i<2?`${nf(f*CBC,0)} de ${nf(CBC,0)}: ${a}`:a,5,{c:'t2',size:9.5}); });
    g += L(660,372,'limites internos de 50% e 80%: ilustrativos',5,{c:'t2',size:9.5});
    g += D.box({x:660,y:380,w:268,h:40,t:`alerta em ${nf(T1*7,0)} dias`,sub:`${nf((H0-T1)*7,0)} dias de antecedência até o esgotamento`,s:5,n:5,badge:false,c:'gold',fs:13,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. severidade ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'SEVERIDADE · SAÍDAS × MULTIPLICADOR',tw:tw('SEVERIDADE · SAÍDAS × MULTIPLICADOR'),s:6,n:6,hot:[6]});
    g += L(34,478,'multiplicador das saídas',6,{c:'tmb'}) + Rr(330,478,'horizonte',6,{c:'tmb'});
    [.8,1,1.25,1.5].forEach((m,i)=>{ const y = 498 + i * 17, h = hor(m);
      g += L(34,y,`× ${nf(m,2)}`,6,{c:'t1'}) + rc(86,y-9,Math.min(h,17)*11,10,6,m===1?HUE[0]:m>1?HUE[4]:HUE[2],.85) + Rr(330,y,`${nf(h,1)} sem`,6,{c:m===1||m===1.25?'tmb':'tm'}); });
    g += L(392,478,'quanto colchão a mais?',6,{c:'tmb'});
    g += L(392,498,`N(8 sem) = ${nf(H8,1)} no cenário-base`,6,{c:'t1'}) + L(392,514,`− colchão ${nf(CBC,0)} = ${nf(NEED,0)} a mais`,6,{c:'t1'});
    g += L(392,534,`com +${nf(EXTRA,0)}: ${nf(hor(1,CBC+EXTRA),1)} semanas no base`,6,{c:'tmb'});
    g += L(392,552,`e ${nf(hor(1.25,CBC+EXTRA),1)} com saídas ×1,25`,6,{c:'t1'});
    g += L(392,574,'meta de 8 semanas exige mais HQLA ou captação estável',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'colchão  ativos líquidos após haircut',0,{c:'t2'}) + L(660,494,'N(t)  saídas − entradas acumuladas',0,{c:'t2'}) + L(660,510,'horizonte  semana em que N(t) = colchão',0,{c:'t2'}) + L(660,526,'CFP  plano de contingência de financiamento',0,{c:'t2'});
    g += L(660,545,'r, τ e gatilhos assumidos (ilustrativos).',0,{c:'t2',size:10}) + L(660,570,'Banco do LCR; R$ milhões.',0,{c:'t2',size:10}) + L(660,583,'Semanas contadas a partir do início do estresse.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Colchão de liquidez', d:'$C=\\sum V_i(1-h_i)$', cap:`O horizonte de sobrevivência mede quanto tempo o Banco paga suas saídas só com ativos líquidos. O <b>colchão</b> é o HQLA do LCR após os haircuts: caixa 100, títulos públicos 260, nível 2A ${nf(HQ[2].v*(1-HQ[2].h),0)} e nível 2B ${nf(HQ[3].v*(1-HQ[3].h),0)}, ou <b>R$ ${nf(CBC,0)} mi</b> sobre ${nf(GROSS,0)} de valor de mercado.`,
      sym:[['C','colchão de liquidez (capacidade de contrabalançar)'],['h_i','haircut do ativo i']], ex:`C=${tx(HQ[0].v+HQ[1].v,0)}+${tx(HQ[2].v,0)}\\times0{,}85+${tx(HQ[3].v,0)}\\times0{,}50=${tx(CBC,0)}`},
    {t:'Saídas no estresse', d:'$S(t)=\\sum B_jr_j(1-e^{-t/\\tau_j})$', cap:`No estresse combinado, cada captação sai ao longo do tempo: uma fração máxima <b>r</b> do saldo, a um ritmo <b>τ</b> (semanas). Instituições financeiras saem rápido (τ = 1,2); varejo estável, devagar (τ = 8). A saída máxima somaria R$ ${nf(OSUM,0)} mi. Fatores r e τ são <b>premissas ilustrativas</b>, mais severas que as do LCR.`,
      sym:[['B_j','saldo da captação j'],['r_j','fração máxima que sai'],['\\tau_j','tempo característico da saída (semanas)']], ex:`S_{emp}(4)=600\\times0{,}60\\,(1-e^{-4/5})=${tx(OUT[1].v*OUT[1].r*(1-Math.exp(-4/OUT[1].tau)),1)}`},
    {t:'Entradas', d:'$E(t)=E\\,\\min(t,8)/8$', cap:`Os recebimentos contratuais do LCR (crédito em dia de 350 a 50% e 60 de aplicações interfinanceiras) somam <b>R$ ${nf(ENT,0)} mi</b>. Aqui entram linearmente em ${TE} semanas, sem o teto de 75% do LCR, e só até esse total: o Banco não conta com renovação de crédito nem com novas captações.`,
      sym:[['E','entradas contratuais computadas'],['t','semana']], ex:`E(4)=${tx(ENT,0)}\\times\\dfrac{4}{8}=${tx(inF(4),1)}`},
    {t:'Saída líquida', d:'$N(t)=S(t)-E(t)$', cap:`A <b>saída líquida acumulada</b> N(t) é a saída bruta menos a entrada. Na semana 1 é ${nf(net(1),0)}; na 4, ${nf(net(4),0)}; na 8, ${nf(net(8),0)}. Em 30 dias (4,3 semanas) chega a ${nf(N4,0)}, acima das ${nf(LCRSL,0)} do LCR: o cenário é mais duro e sem o teto de entradas.`,
      sym:[['N(t)','saída líquida acumulada até a semana t'],['C-N(t)','colchão que resta']], ex:`N(4)=${tx(outF(4),1)}-${tx(inF(4),1)}=${tx(net(4),1)}`},
    {t:'Horizonte', d:'$H:\\;N(H)=C$', cap:`O <b>horizonte de sobrevivência</b> H é o primeiro instante em que N(t) alcança o colchão: ${nf(CBC,0)} = N(H). Resolvendo, <b>H = ${nf(H0,2)} semanas</b>, ${nf(H0*7,0)} dias. Depois disso o Banco não paga mais as saídas só com seus ativos líquidos e precisa de funding novo, do banco central ou de venda forçada de carteira.`,
      sym:[['H','horizonte de sobrevivência (semanas)'],['C','colchão de liquidez']], ex:`N(${tx(H0,2)})=${tx(net(H0),0)}=C`, ms:5200},
    {t:'Gatilhos do CFP', d:'$N(t_k)=\\theta_kC$', cap:`O plano de contingência (CFP) define gatilhos antes do esgotamento. Com limites internos ilustrativos de ${pc(Y1,0)} e ${pc(Y2,0)} do colchão consumido, o <b>amarelo</b> dispara em ${nf(T1*7,0)} dias e o <b>vermelho</b> em ${nf(T2*7,0)}: o Banco tem ${nf((H0-T1)*7,0)} dias entre o primeiro alerta e o zero para vender ativos e captar com garantia.`,
      sym:[['\\theta_k','fração do colchão consumida (50%, 80%)'],['t_k','dia do gatilho k']], ex:`N(t)=0{,}5\\times${tx(CBC,0)}=${tx(Y1*CBC,0)}\\Rightarrow t=${tx(T1*7,0)}\\text{ dias}`, ms:5200},
    {t:'Severidade', d:'$H(m)$ com saídas $m\\cdot r$', cap:`Com saídas 25% maiores (m = 1,25), o horizonte cai de ${nf(H0,1)} para <b>${nf(H1,1)} semanas</b>. Para aguentar 8 semanas no cenário-base, o Banco precisa de N(8) = ${nf(H8,1)}, ou <b>R$ ${nf(NEED,0)} mi a mais</b> de colchão. Com +${nf(EXTRA,0)}, o horizonte vai a ${nf(hor(1,CBC+EXTRA),1)} semanas no base.`,
      sym:[['m','multiplicador da fração r de saída'],['H(m)','horizonte sob severidade m']], ex:`N(8)-C=${tx(H8,1)}-${tx(CBC,0)}=${tx(NEED,1)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'C=\\sum_i V_i\\,(1-h_i)', lbl:'colchão: ativos líquidos após o haircut'},
    {n:1, tex:'S(t)=\\sum_j B_j\\,r_j\\,\\big(1-e^{-t/\\tau_j}\\big)', lbl:'saída acumulada: fração r a ritmo τ por captação'},
    {n:2, tex:'E(t)=E\\cdot\\min(t,\\,8)/8', lbl:'entradas contratuais, lineares em 8 semanas'},
    {n:3, tex:'N(t)=S(t)-E(t)', lbl:'saída líquida acumulada'},
    {n:4, tex:'H=\\min\\{t:\\;N(t)\\ge C\\}', lbl:'horizonte de sobrevivência'},
    {n:5, tex:'t_k=\\min\\{t:\\;N(t)\\ge\\theta_k\\,C\\},\\quad \\theta=50\\%,\\,80\\%', lbl:'gatilhos do plano de contingência'},
    {n:6, tex:'S_m(t)=\\sum_j B_j\\,\\min(1,\\,m\\,r_j)\\,(1-e^{-t/\\tau_j})', lbl:'estresse mais severo: m vezes a fração r'}
  ],
  charts:[
    {name:'Colchão × saída líquida', prov:'calc', note:`<b>Cálculo exato</b> com r, τ e entradas <b>assumidos</b>: N(t) no base e com saídas ×1,25 contra o colchão de ${nf(CBC,0)}. Cruzamentos: ${nf(H0,2)} e ${nf(H1,2)} sem.`,
      fn: api => { const xs = []; for (let t = 0; t <= 12.001; t += .5) xs.push(t);
        return DL.C.lines({series:[{name:'saída líquida · base', pts:xs.map(t=>[t, net(t)]), col:DL.SER[0], w:2.4},{name:'saída líquida · ×1,25', pts:xs.map(t=>[t, net(t,1.25)]), col:DL.SER[4], w:2.4},{name:'colchão', pts:[[0,CBC],[12,CBC]], col:'#8a96a3', dash:[5,4], w:1.4}],
          xmin:0, xmax:12, ymin:0, ymax:800, xt:[0,2,4,6,8,10,12], yt:[0,200,400,600,800], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,1), xl:'semanas desde o início do estresse', yl:'R$ mi',
          points:[{x:H0, y:CBC, col:DL.SER[0], label:nf(H0,1)+' sem', dx:8, dy:16},{x:H1, y:CBC, col:DL.SER[4], label:nf(H1,1)+' sem', dx:-8, dy:-8, align:'right'}]})(api); }},
    {name:'Horizonte × severidade', prov:'calc', note:`<b>Cálculo exato</b>: horizonte para saídas de 0,85 a 1,6 vezes o base, com colchão de ${nf(CBC,0)} e de ${nf(CBC+EXTRA,0)}. Em m = 1, ${nf(H0,2)} semanas (r e τ ilustrativos).`,
      fn: api => { const ms = []; for (let m = .85; m <= 1.601; m += .05) ms.push(Math.round(m * 100) / 100);
        return DL.C.lines({series:[{name:`colchão ${nf(CBC,0)}`, pts:ms.map(m=>[m, hor(m)]), col:DL.SER[0], w:2.4},{name:`colchão ${nf(CBC+EXTRA,0)}`, pts:ms.map(m=>[m, hor(m,CBC+EXTRA)]), col:DL.SER[2], w:2.4}],
          xmin:.85, xmax:1.6, ymin:0, ymax:20, xt:[1,1.2,1.4,1.6], yt:[0,5,10,15,20], xf:v=>nf(v,2), yf:v=>nf(v,0), tf:v=>nf(v,2)+' sem', xl:'multiplicador m das saídas', yl:'horizonte (semanas)',
          points:[{x:1, y:H0, col:DL.SER[0], label:nf(H0,1), dx:-8, dy:16, align:'right'}]})(api); }}
  ],
  cards:{
    oque:'Teste de estresse de liquidez que pergunta quantos dias o banco aguenta pagando as saídas só com o colchão de ativos líquidos, sem captar. O BCBS pede cenários combinados, vários horizontes e um plano de contingência com gatilhos.',
    intuicao:'É a autonomia de um tanque: o colchão é o combustível e o ritmo das saídas é o consumo. O horizonte diz quando o tanque zera; os gatilhos, quando acender a luz de reserva.',
    quando:'Gestão de liquidez e plano de contingência (CFP): dimensionar o colchão para uma meta de dias de sobrevivência, definir gatilhos de alerta e calibrar a mistura entre captação estável e ativos líquidos.',
    limite:'As frações r, os tempos τ e os gatilhos são <b>assumidos</b>; em crise real a corrida é irregular, os haircuts aumentam e o acesso ao banco central muda o resultado. Cenário único, entradas lineares e sem derivativos, margens ou moedas.',
    custo:'Baixo no cálculo (somas e uma exponencial por grupo); o trabalho está em calibrar o comportamento de cada tipo de captação com histórico próprio e em validar o cenário com o comitê de risco.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2008). Principles for Sound Liquidity Risk Management and Supervision. Bank for International Settlements.'}
  ],
  books:[['choudhry','Liquidez, plano de contingência e testes de estresse'],['bessis','Risco de liquidez e de funding do banco']]
});
})();
