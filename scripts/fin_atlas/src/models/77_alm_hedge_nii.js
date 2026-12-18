/* Hedge da margem financeira (NII) com swap DI × pré — Flannery & James (1984), Journal of Finance 39(4): a sensibilidade dos bancos ao juro
   está ligada ao descasamento de prazos entre ativos e passivos nominais. O artigo motiva o exemplo; as contas abaixo são do autor e NÃO reproduzem o estudo.
   Exemplo: o Banco do IRRBB (ativo 540, passivo 450, PL 90; R$ mi). Reprecificação em 12 meses: ativos 230 (faixas até 3m e 3m–1a) e passivos 350: gap −120.
   Premissas ILUSTRATIVAS: CDI 11,0%; ativo pós a CDI + 3,0% (14,0%); ativo pré de 310 a 15,0%; passivo pós de 350 a CDI − 0,5% (10,5%, repasse integral);
   passivo prefixado de 100 a 11,5%; PL sem custo. NII 12m = 78,70 − 48,25 = 30,45. Choque paralelo instantâneo no CDI, sem mudança de volume.
   Swap DI × pré de 12 meses: o Banco recebe CDI e paga o prefixado de 11,60%; carry = (CDI − pré) × N. Limite interno ilustrativo: perda de NII de até 10%.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const CDI = .11, SW = .116, LIM = .10, PL = 90;
const AP = {v:230, r:CDI + .03}, AF = {v:310, r:.15}, LP = {v:350, r:CDI - .005}, LF = {v:100, r:.115};
const GAP = AP.v - LP.v;
function run(o) {
  o = Object.assign({N:0, d:0}, o || {}); const d = o.d / 1e4;
  const inc = AP.v * AP.r + AF.v * AF.r, exp = LP.v * LP.r + LF.v * LF.r, nii0 = inc - exp;
  const carry = (CDI - SW) * o.N, sw = o.N * d;
  const nii = nii0 + GAP * d + sw + carry, dn = nii - nii0;
  return {inc, exp, nii0, carry, nii, dn, pct:dn / nii0, ia:AP.v * d, il:-LP.v * d, sw};
}
const R = run(), NG = -GAP, S0 = run({d:400}), S1 = run({d:-400});
const NH = 120, H = run({N:NH, d:400}), H0 = run({N:NH}), HM = run({N:NH, d:-400}), H60 = run({N:60, d:400}), H60m = run({N:60, d:-400});
const dstar = LIM * R.nii0 / -GAP * 1e4;                       /* choque (pb) que consome 10% do NII, sem hedge */
const nmin = (() => { for (let n = 0; n <= 300; n += .1) if (run({N:n, d:400}).pct >= -LIM) return n; return null; })();
const bpBE = (SW - CDI) * 1e4;                           /* alta do CDI em que o swap de 120 empata com não ter swap: −120·Δ = −0,72 */
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : '−') + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const DS = [-400, -200, 0, 200, 400];

DL.model({
  id:'hedge_nii', name:'Hedge da NII', full:'Hedge da margem financeira: gap de reprecificação, choque no CDI e swap DI × pré', year:1984,
  authors:'Flannery & James', venue:'Journal of Finance 39(4): The Effect of Interest Rate Changes on the Common Stock Returns of Financial Institutions',
  fam:'alm', tipo:'bal', apps:['banco'],
  summary:`Com R$ ${nf(AP.v,0)} mi de ativos e ${nf(LP.v,0)} de passivos reprecificando em 12 meses, +400 pb no CDI tiram ${nf(-S0.dn,2)} da NII de ${nf(R.nii0,2)} (${pc(-S0.pct)}). Um swap DI × pré de ${nf(NH,0)} fecha o gap por ${nf(-H0.carry,2)} de carry.`,
  diaTitle:'Balanço e NII → gap de 12 meses → choque no CDI → swap DI × pré → NII com hedge → quanto proteger',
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
    /* ---------- 1. balanço e NII ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'BALANÇO E NII · R$ MI',tw:tw('BALANÇO E NII · R$ MI'),s:0,n:0,hot:[0]});
    g += L(34,50,'posição (12 meses)',0,{c:'tmb'}) + ['saldo','taxa','R$'].map((h,i)=>Rr([210,256,306][i],50,h,0,{c:'tmb'})).join('');
    g += ln(30,56,306,56,0);
    [['Ativo pós (CDI+3%)',AP.v,AP.r,AP.v*AP.r,0],['Ativo pré',AF.v,AF.r,AF.v*AF.r,1],['Passivo pós (CDI−0,5%)',LP.v,LP.r,-LP.v*LP.r,4],['Passivo pré',LF.v,LF.r,-LF.v*LF.r,4]].forEach((r,i)=>{ const y = 72 + i * 16;
      g += L(34,y,r[0],0,{c:'t1'}) + Rr(210,y,nf(r[1],0),0) + Rr(256,y,nf(r[2]*100,1)+'%',0,{c:'t2'}) + Rr(306,y,nf(r[3],1),0); });
    g += L(34,136,'Patrimônio líquido',0,{c:'t1'}) + Rr(210,136,nf(PL,0),0) + Rr(256,136,'—',0,{c:'t2'}) + Rr(306,136,'0,0',0);
    g += ln(30,146,306,146,0);
    g += L(34,162,`receita ${nf(R.inc,1)} − despesa ${nf(R.exp,2)}`,0,{c:'t1'});
    g += D.box({x:34,y:170,w:268,h:38,t:'NII 12m '+nf(R.nii0,2),sub:'margem financeira de hoje, CDI 11,0%',s:0,n:0,badge:false,c:'gold',fs:14,fs2:10});
    g += B(18,18,0) + D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    /* ---------- 2. gap ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'GAP DE 12 MESES',tw:tw('GAP DE 12 MESES'),s:1,n:1,hot:[1]});
    const k = .45;
    g += L(346,52,'ativos pós',1,{c:'t1'}) + rc(420,43,AP.v*k,12,1,HUE[0],.85) + L(420+AP.v*k+5,52,nf(AP.v,0),1);
    g += L(346,76,'passivos pós',1,{c:'t1'}) + rc(420,67,LP.v*k,12,1,HUE[4],.85) + L(420+LP.v*k+5,76,nf(LP.v,0),1);
    g += ln(420,38,420,86,1) + ln(420+AP.v*k,38,420+AP.v*k,86,1,'3 3','#222');
    g += L(346,108,'gap = ativos − passivos',1,{c:'t1'}) + Rr(614,108,sg(GAP,0),1,{c:'tmb'});
    g += L(346,128,'mesmas faixas do IRRBB: até 3m e 3m a 1a',1,{c:'t2',size:9.5}) + L(346,142,'(ativos 120 + 110; passivos 200 + 150)',1,{c:'t2',size:9.5});
    g += L(346,160,'juro sobe: o passivo reprecifica mais que o ativo',1,{c:'t1'}) + L(346,176,'a margem cai; juro cai, a margem sobe',1,{c:'t1'});
    g += L(346,206,'prefixado de 310: não reprecifica em 12m',1,{c:'t2',size:9.5});
    g += B(330,18,1) + D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    /* ---------- 3. choque ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'CHOQUE NO CDI · ΔNII',tw:tw('CHOQUE NO CDI · ΔNII'),s:2,n:2,hot:[2]});
    g += L(660,50,'Δ CDI',2,{c:'tmb'}) + Rr(750,50,'ΔNII',2,{c:'tmb'}) + Rr(816,50,'% NII',2,{c:'tmb'});
    g += ln(654,56,934,56,2);
    DS.forEach((d,i)=>{ const r = run({d}), y = 76 + i * 20, w = Math.abs(r.dn) * 5;
      g += L(660,y,(d?sg(d,0):'0')+' pb',2,{c:'t1'}) + Rr(750,y,sg(r.dn,2),2,{c:d===400?'tmb':'tm'}) + Rr(816,y,sg(r.pct*100,1)+'%',2,{c:'t2'});
      if (r.dn) g += rc(r.dn<0?880-w:880,y-8,w,9,2,r.dn<0?HUE[4]:HUE[2],.85); });
    g += ln(880,62,880,172,2);
    g += L(660,190,`ΔNII = gap × Δ = ${nf(GAP,0)} × Δ`,2,{c:'tmb'});
    g += L(660,206,`limite de 10% da NII cai em ${sg(dstar,0)} pb`,2,{c:'t2',size:9.5});
    g += B(644,18,2) + D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    /* ---------- 4. swap ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'SWAP DI × PRÉ · N = '+nf(NH,0),tw:tw('SWAP DI × PRÉ · N = '+nf(NH,0)),s:3,n:3,hot:[3]});
    g += D.box({x:34,y:262,w:96,h:40,t:'Banco',s:3,n:3,badge:false,c:'dark',fs:13});
    g += D.box({x:206,y:262,w:96,h:40,t:'Contraparte',s:3,n:3,badge:false,c:'dark',fs:12});
    g += D.edge([[206,272],[130,272]],{s:3,n:3,flow:false}) + D.edge([[130,292],[206,292]],{s:3,n:3,flow:false});
    g += T(168,267,'CDI',3,{c:'tmb',size:10}) + T(168,306,'pré 11,60%',3,{c:'tmb',size:10});
    g += L(34,330,`nocional N = ${nf(NH,0)}: fecha o gap de ${nf(GAP,0)}`,3,{c:'t1'});
    g += L(34,348,`carry = (CDI − pré) × N = (${nf(CDI*100,2)}% − ${nf(SW*100,2)}%) × ${nf(NH,0)}`,3,{c:'t1'});
    g += L(34,366,`carry = ${nf(H0.carry,2)} a.a.: o custo do hedge`,3,{c:'tmb'});
    g += L(34,386,'o pré de 11,60% já embute alta esperada do CDI',3,{c:'t2',size:9.5});
    g += L(34,402,`o swap vale se o CDI subir mais de ${nf(bpBE,0)} pb`,3,{c:'t2',size:9.5});
    g += L(34,418,'valor de mercado do swap fora desta conta',3,{c:'t2',size:9.5});
    g += B(18,234,3) + D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    /* ---------- 5. NII com hedge ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'NII COM HEDGE · R$ MI',tw:tw('NII COM HEDGE · R$ MI'),s:4,n:4,hot:[4]});
    g += L(346,266,'Δ CDI',4,{c:'tmb'}) + ['sem swap','N = 60','N = 120'].map((h,i)=>Rr([470,544,616][i],266,h,4,{c:'tmb'})).join('');
    g += ln(342,272,618,272,4);
    [-400,0,400].forEach((d,i)=>{ const y = 290 + i * 18;
      g += L(346,y,(d?sg(d,0):'0')+' pb',4,{c:'t1'}) + Rr(470,y,nf(run({d}).nii,2),4) + Rr(544,y,nf(run({d,N:60}).nii,2),4) + Rr(616,y,nf(run({d,N:NH}).nii,2),4,{c:'tmb'}); });
    g += ln(342,344,618,344,4);
    g += L(346,360,'ΔNII = (N − 120) × Δ + carry',4,{c:'tmb'});
    g += L(346,378,`com N = 120: ${nf(HM.nii,2)} a ${nf(H.nii,2)}, igual nos dois choques`,4,{c:'t1'});
    g += L(346,396,`sem swap, ${sg(-400,0)} a ${sg(400,0)} pb: ${nf(S1.nii,2)} a ${nf(S0.nii,2)}`,4,{c:'t1'});
    g += L(346,414,`NII fixada em ${nf(H0.nii,2)} (${pc(H0.pct)} sobre hoje)`,4,{c:'t2',size:9.5});
    g += B(330,234,4) + D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    /* ---------- 6. quanto proteger ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'QUANTO PROTEGER',tw:tw('QUANTO PROTEGER'),s:5,n:5,hot:[5]});
    g += L(660,266,'proteção',5,{c:'tmb'}) + ['carry','NII +400','vs. NII'].map((h,i)=>Rr([784,860,934][i],266,h,5,{c:'tmb'})).join('');
    g += ln(654,272,934,272,5);
    [[0,'0%'],[60,'50%'],[120,'100%']].forEach(([n,lb],i)=>{ const r = run({N:n,d:400}), y = 290 + i * 18;
      g += L(660,y,lb+' (N = '+nf(n,0)+')',5,{c:'t1'}) + Rr(784,y,nf(r.carry,2),5,{c:'t2'}) + Rr(860,y,nf(r.nii,2),5) + Rr(934,y,sg(r.pct*100,1)+'%',5,{c:'tmb'}); });
    g += ln(654,344,934,344,5);
    g += L(660,360,`NII ≥ ${nf((1-LIM)*R.nii0,2)} (−10%) em +400 pb:`,5,{c:'t1'});
    g += D.box({x:660,y:372,w:268,h:48,t:'N mínimo ≈ '+nf(nmin,0),sub:`protege ${pc(nmin/NG,0)} do gap; carry ${nf(run({N:nmin}).carry,2)}`,s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += B(644,234,5);
    /* ---------- 7. gráfico ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'NII 12 MESES × CHOQUE NO CDI',tw:tw('NII 12 MESES × CHOQUE NO CDI'),s:4,n:4,hot:[4]});
    const sx = d => 78 + (d + 400) * .45, sy = v => 556 - (v - 22) * 6;
    g += ln(70,556,530,556,4) + ln(70,466,70,556,4) + ln(70,sy((1-LIM)*R.nii0),530,sy((1-LIM)*R.nii0),4,'3 3','#6f7f90');
    [24,28,32,36].forEach(v=>{ g += Rr(64,sy(v)+3,nf(v,0),4,{c:'t2',size:9}); });
    [-400,-200,0,200,400,600].forEach(d=>{ g += T(sx(d),569,sg(d,0).replace('+0','0'),4,{c:'t2',size:9}); });
    const ser = (N,col,w)=>{ const p = []; for (let d = -400; d <= 600; d += 50) p.push(`${sx(d).toFixed(1)},${sy(run({N,d}).nii).toFixed(1)}`); return `<polyline points="${p.join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" ${D.dat({s:4,n:4,hot:[4]})}/>`; };
    g += ser(0,HUE[4],2.4) + ser(60,HUE[1],2) + ser(NH,HUE[2],2.4);
    g += L(sx(600)+6,sy(run({N:0,d:600}).nii)+3,'sem swap',4,{c:'t1',size:9.5}) + L(sx(600)+6,sy(run({N:60,d:600}).nii)+3,'N = 60',4,{c:'t1',size:9.5}) + L(sx(600)+6,sy(run({N:NH,d:600}).nii)+3,'N = 120',4,{c:'t1',size:9.5});
    g += L(76,sy((1-LIM)*R.nii0)-4,`limite −10% = ${nf((1-LIM)*R.nii0,2)}`,4,{c:'t2',size:9.5});
    g += `<circle cx="${sx(0)}" cy="${sy(R.nii0)}" r="4" fill="${HUE[3]}" ${D.dat({s:4,n:4,hot:[4]})}/>` + L(sx(0)+8,sy(R.nii0)-8,'hoje '+nf(R.nii0,2),4,{c:'tmb',size:9.5});
    g += L(590,490,'pontos a cada 50 pb',4,{c:'t2',size:9.5}).replace('x="590"','x="540"');
    g += B(18,446,4);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'NII  margem financeira de 12 meses',0,{c:'t2'}) + L(660,494,'gap  ativos − passivos que reprecificam',0,{c:'t2'}) + L(660,510,'DI × pré  recebe CDI, paga taxa prefixada',0,{c:'t2'}) + L(660,526,'carry  (CDI − pré) × nocional',0,{c:'t2'});
    g += L(660,545,'Taxas e limite ilustrativos; Banco fictício.',0,{c:'t2',size:10}) + L(660,563,'Choque paralelo, sem mudança de volume.',0,{c:'t2',size:10}) + L(660,581,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Balanço e NII', d:'$NII=\\sum A_i r_i-\\sum L_j c_j$', cap:`O Banco do IRRBB (ativo R$ 540 mi) tem ${nf(AP.v,0)} de ativos pós a CDI + 3% e ${nf(AF.v,0)} prefixados a 15,0%; no passivo, ${nf(LP.v,0)} pós a CDI − 0,5% e ${nf(LF.v,0)} prefixados a 11,5%. Com CDI de ${nf(CDI*100,1)}%, a receita é ${nf(R.inc,1)}, a despesa ${nf(R.exp,2)} e a <b>NII de 12 meses, ${nf(R.nii0,2)}</b>.`,
      sym:[['A_i,L_j','saldos de ativos e passivos'],['r_i,c_j','taxas (ilustrativas)']], ex:`NII=${tx(R.inc,1)}-${tx(R.exp,2)}=${tx(R.nii0,2)}`},
    {t:'Gap de 12 meses', d:'$G=A_{rs}-L_{rs}$', cap:`Em 12 meses reprecificam ${nf(AP.v,0)} de ativos e <b>${nf(LP.v,0)} de passivos</b>: o gap é de <b>${nf(GAP,0)}</b>, como nas faixas até 3 meses e de 3 meses a 1 ano do IRRBB. O passivo pós-fixado é maior que o ativo pós-fixado, e o prefixado de ${nf(AF.v,0)} segura a taxa por mais tempo.`,
      sym:[['A_{rs},L_{rs}','ativos e passivos sensíveis em 12 meses'],['G','gap de reprecificação']], ex:`G=${tx(AP.v,0)}-${tx(LP.v,0)}=${tx(GAP,0)}`},
    {t:'Choque no CDI', d:'$\\Delta NII=G\\,\\Delta r$', cap:`Num choque paralelo de Δ no CDI, a NII muda em G × Δ: com <b>+400 pb</b>, ${nf(GAP,0)} × 4% = <b>${nf(S0.dn,2)}</b> (${pc(S0.pct)} da NII); com −400 pb, ${sg(S1.dn,2)}. Um limite interno de 10% da NII cai com ${sg(dstar,0)} pb.`,
      sym:[['\\Delta r','choque paralelo no CDI'],['\\Delta NII','variação da NII em 12 meses']], ex:`\\Delta NII=${tx(GAP,0)}\\times0{,}04=${tx(S0.dn,2)};\\ \\dfrac{${tx(S0.dn,2)}}{${tx(R.nii0,2)}}=${tx(S0.pct*100,1)}\\%`, ms:4800},
    {t:'Swap DI × pré', d:'$carry=(CDI-S)\\,N$', cap:`Num swap DI × pré de 12 meses, o Banco <b>recebe CDI e paga o pré de ${nf(SW*100,2)}%</b> sobre o nocional N. Com N = ${nf(NH,0)}, a perna ativa reprecifica ${nf(NH,0)} a mais e fecha o gap. O custo, o carry, é (${nf(CDI*100,2)}% − ${nf(SW*100,2)}%) × ${nf(NH,0)} = <b>${nf(H0.carry,2)}</b> por ano.`,
      sym:[['N','nocional do swap'],['S','taxa prefixada paga no swap (11,60%, ilustrativa)'],['carry','custo do swap com CDI estável']], ex:`carry=(${tx(CDI*100,2)}\\%-${tx(SW*100,2)}\\%)\\times${tx(NH,0)}=${tx(H0.carry,2)}`},
    {t:'NII com hedge', d:'$\\Delta NII=(N+G)\\Delta r+carry$', cap:`Com o swap, ΔNII = (N + G) × Δ + carry. Com <b>N = ${nf(NH,0)}</b>, N + G = 0: a NII fica em <b>${nf(H0.nii,2)}</b> para qualquer choque, ${nf(-H0.carry,2)} abaixo de hoje. Em +400 pb, a NII é ${nf(H.nii,2)} contra ${nf(S0.nii,2)} sem o swap; em −400 pb, ${nf(HM.nii,2)} contra ${nf(S1.nii,2)}: o swap também abre mão do ganho.`,
      sym:[['N+G','gap residual após o swap']], ex:`\\Delta NII=(${tx(NH,0)}-${tx(NG,0)})\\times\\Delta+(${tx(H0.carry,2)})=${tx(H0.carry,2)}`, ms:5200},
    {t:'Quanto proteger', d:'$N_{min}:\\ NII(+400)\\ge0{,}9\\,NII_0$', cap:`Proteger tudo é caro e abre mão do ganho com juro em queda. Para o limite de −10% da NII em +400 pb, basta N = <b>${nf(nmin,0)}</b> (${pc(nmin/NG,0)} do gap), com carry de ${nf(run({N:nmin}).carry,2)}. N = 60 deixa a NII em ${nf(H60.nii,2)} em +400 e em ${nf(H60m.nii,2)} em −400. O swap de 120 empata com não ter swap se o CDI subir ${nf(bpBE,0)} pb.`,
      sym:[['N_{min}','menor nocional que respeita o limite em +400 pb']], ex:`N_{min}=\\dfrac{0{,}9\\times${tx(R.nii0,2)}-(${tx(R.nii0,2)}-4{,}80)}{0{,}04-0{,}006}\\approx${tx(nmin,0)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'NII=\\sum_i A_i\\,r_i-\\sum_j L_j\\,c_j', lbl:'margem financeira de 12 meses'},
    {n:1, tex:'G=A_{rs}-L_{rs}', lbl:'gap de reprecificação em 12 meses (ativos − passivos sensíveis)'},
    {n:2, tex:'\\Delta NII=G\\,\\Delta r', lbl:'choque paralelo no CDI, sem mudança de volume'},
    {n:3, tex:'carry=(CDI-S)\\,N', lbl:'custo do swap (recebe CDI, paga o pré S)'},
    {n:4, tex:'\\Delta NII=(N+G)\\,\\Delta r+carry', lbl:'NII após o swap de nocional N'},
    {n:5, tex:'N_{min}:\\;NII(+400)\\ge(1-0{,}10)\\,NII_0', lbl:'nocional mínimo para o limite de −10%'}
  ],
  charts:[
    {name:'NII × choque no CDI', prov:'calc', note:`<b>Cálculo exato</b> do exemplo: NII de 12 meses para choques paralelos de −400 a +600 pb, sem swap, com N = 60 e com N = ${nf(NH,0)}. Premissas ilustrativas: CDI ${nf(CDI*100,1)}%, pré do swap ${nf(SW*100,2)}%, repasse integral nos passivos pós, volumes constantes. Limite de −10%: NII ${nf((1-LIM)*R.nii0,2)}.`,
      fn: api => { const mk = N => { const p = []; for (let d = -400; d <= 600; d += 50) p.push([d, run({N,d}).nii]); return p; };
        return DL.C.lines({series:[{name:'sem swap', pts:mk(0), col:DL.SER[4], w:2.4},{name:'N = 60', pts:mk(60), col:DL.SER[1], w:2},{name:'N = 120', pts:mk(NH), col:DL.SER[2], w:2.4},{name:'limite −10%', pts:[[-400,(1-LIM)*R.nii0],[600,(1-LIM)*R.nii0]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:-400, xmax:600, ymin:22, ymax:37, xt:[-400,-200,0,200,400,600], yt:[24,28,32,36], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2), xl:'choque paralelo no CDI (pb)', yl:'NII 12m (R$ mi)',
          points:[{x:0, y:R.nii0, col:DL.SER[3], label:'hoje '+nf(R.nii0,2), dx:8, dy:-10}]})(api); }},
    {name:'NII × nocional do swap', prov:'calc', note:`<b>Cálculo exato</b>: NII em +400 e em −400 pb conforme o nocional N do swap. Em N = ${nf(NH,0)}, as duas curvas se encontram em ${nf(H0.nii,2)}: o gap fecha e só resta o carry. Passar de ${nf(NH,0)} inverte a exposição: o Banco passa a perder com juro em queda.`,
      fn: api => { const mk = d => { const p = []; for (let n = 0; n <= 240; n += 20) p.push([n, run({N:n,d}).nii]); return p; };
        return DL.C.lines({series:[{name:'+400 pb', pts:mk(400), col:DL.SER[4], w:2.4},{name:'−400 pb', pts:mk(-400), col:DL.SER[0], w:2.4},{name:'limite −10%', pts:[[0,(1-LIM)*R.nii0],[240,(1-LIM)*R.nii0]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:0, xmax:240, ymin:24, ymax:36, xt:[0,60,120,180,240], yt:[24,28,32,36], xf:v=>nf(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2), xl:'nocional do swap N (R$ mi)', yl:'NII 12m (R$ mi)',
          points:[{x:NH, y:H0.nii, col:DL.SER[2], label:'N = 120: '+nf(H0.nii,2), dx:8, dy:-10},{x:nmin, y:run({N:nmin,d:400}).nii, col:DL.SER[4], label:'N mín. '+nf(nmin,0), dx:-8, dy:14}]})(api); }}
  ],
  cards:{
    oque:'Mede e controla quanto a margem financeira de 12 meses muda quando o juro muda. O gap de reprecificação mostra o descasamento, e o swap DI × pré troca a perna pós-fixada pela prefixada para fechá-lo.',
    intuicao:'Quem capta a CDI e empresta a taxa fixa aposta que o juro não sobe. O swap desfaz a aposta: o Banco passa a receber CDI e pagar fixo, e a margem deixa de depender do juro.',
    quando:'Gestão de margem pela tesouraria e pelo comitê de ativos e passivos: dimensionar o hedge, comparar custo (carry) e proteção, e checar limites de perda de NII. Complementa o ΔEVE do IRRBB, que olha o valor, não o resultado.',
    limite:'O gap supõe choque paralelo e instantâneo, repasse integral, volumes constantes e nenhuma opção (resgates, pré-pagamentos). O swap tem valor de mercado e risco de contraparte, fora da conta. Taxas, spreads e limite são ilustrativos. O artigo de 1984 liga a sensibilidade dos bancos ao descasamento de prazos; aqui não se reproduz o estudo.',
    custo:'Baixo para o gap: duas somas por faixa de prazo. O trabalho está em separar o que reprecifica em 12 meses (inclusive depósitos sem vencimento) e em escolher a razão de hedge; o swap em si é padronizado.'
  },
  refs:[
    {k:'paper', t:'Flannery, M. J.; James, C. M. (1984). The Effect of Interest Rate Changes on the Common Stock Returns of Financial Institutions. Journal of Finance, 39(4), 1141–1153. https://doi.org/10.1111/j.1540-6261.1984.tb03898.x'},
    {k:'read', t:'Choudhry, M. (2007). Bank Asset and Liability Management: Strategy, Trading, Analysis. Wiley.'}
  ],
  books:[['choudhry','Gap de reprecificação, NII e hedge com swaps'],['bessis','Gestão de ativos e passivos e risco de taxa de juro']]
});
})();
