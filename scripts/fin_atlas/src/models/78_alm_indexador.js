/* Risco de indexador (base) — Bessis (2015), Risk Management in Banking; Choudhry (2007), Bank Asset and Liability Management.
   Exemplo: o Banco de médio porte do LCR/NSFR (balanço de R$ 2.810 mi; capital 260). Tudo ILUSTRATIVO.
   Ativos: pré 1.000 a 15,0%; CDI 1.100 a CDI+3,0%; IPCA 400 a IPCA+7,0%; sem retorno 310 (caixa, imobilizado).
   Passivos: CDI 1.300 a 98% do CDI; poupança 500; pré 300 a 12,0%; IPCA 150 a IPCA+5,5%; sem custo 560 (à vista 300 e PL 260).
   Poupança (Lei 12.703/2012, como o autor a conhece): Selic acima de 8,5% a.a. rende 0,5% a.m. (6,17% a.a.) + TR; com Selic até 8,5%, 70% da Selic + TR.
   TR omitida (ilustrativo). Selic = CDI. Horizonte de 12 meses: contratos pré não reprecificam; CDI e IPCA sim; spreads aditivos.
   EVE: durations ilustrativas (pré ativo 2,0a; pré passivo 0,8a; poupança tratada como funding fixo de 1,0a): ΔEVE ≈ −ΔCDI · Σ D·g.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const A0 = {pre:{v:1000, r:.15}, cdi:{v:1100, s:.03}, ipca:{v:400, s:.07}, zero:{v:310}};
const P0 = {cdi:{v:1300, k:.98}, poup:{v:500}, pre:{v:300, r:.12}, ipca:{v:150, s:.055}, zero:{v:560}};
const CDI0 = .11, IPCA0 = .045, SELT = .085, PFIX = .0617, PPCT = .70, CAP = 260;
const DUR = {pre:2.0, prePas:.8, poup:1.0};
function run(o){
  o = Object.assign({cdi:CDI0, ipca:IPCA0, rule:true}, o || {});
  const cp = (o.rule && o.cdi <= SELT) ? PPCT * o.cdi : PFIX;
  const a = {pre:A0.pre.v * A0.pre.r, cdi:A0.cdi.v * (o.cdi + A0.cdi.s), ipca:A0.ipca.v * (o.ipca + A0.ipca.s), zero:0};
  const l = {cdi:P0.cdi.v * P0.cdi.k * o.cdi, poup:P0.poup.v * cp, pre:P0.pre.v * P0.pre.r, ipca:P0.ipca.v * (o.ipca + P0.ipca.s), zero:0};
  const rec = a.pre + a.cdi + a.ipca, cus = l.cdi + l.poup + l.pre + l.ipca;
  return {a, l, rec, cus, nii:rec - cus, cp, ra:{pre:A0.pre.r, cdi:o.cdi + A0.cdi.s, ipca:o.ipca + A0.ipca.s}, rl:{cdi:P0.cdi.k * o.cdi, poup:cp, pre:P0.pre.r, ipca:o.ipca + P0.ipca.s}};
}
const R = run();
const dC = x => run({cdi:CDI0 + x}), dI = (x, b) => run({ipca:IPCA0 + x, cdi:CDI0 + (b || 0) * x});
const dn = (x, y) => y.nii - x.nii;
const TA = A0.pre.v + A0.cdi.v + A0.ipca.v + A0.zero.v, TL = P0.cdi.v + P0.poup.v + P0.pre.v + P0.ipca.v + P0.zero.v;
const GAP = [{nm:'Pré', A:A0.pre.v, P:P0.pre.v}, {nm:'CDI', A:A0.cdi.v, P:P0.cdi.v}, {nm:'IPCA', A:A0.ipca.v, P:P0.ipca.v}, {nm:'Poupança', A:0, P:P0.poup.v}, {nm:'Sem remuneração', A:A0.zero.v, P:P0.zero.v}].map(x => Object.assign(x, {g:x.A - x.P}));
const EV = [{nm:'Pré ativo', v:A0.pre.v, d:DUR.pre, w:A0.pre.v * DUR.pre}, {nm:'Pré passivo', v:P0.pre.v, d:DUR.prePas, w:-P0.pre.v * DUR.prePas}, {nm:'Poupança', v:P0.poup.v, d:DUR.poup, w:-P0.poup.v * DUR.poup}];
const GE = EV.reduce((s, x) => s + x.w, 0), eve = x => -x * GE;
const betaStar = (A0.ipca.v - P0.ipca.v) / (P0.cdi.v * P0.cdi.k - A0.cdi.v);
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v > 0 ? '+' : '') + nf(v, d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const X2 = dn(R, dC(.02)), Xm4 = dn(R, dC(-.04)), I2 = dn(R, dI(.02, 0)), I2b1 = dn(R, dI(.02, 1)), I2b2 = dn(R, dI(.02, 2)), E2 = eve(.02);

DL.model({
  id:'indexador', name:'Indexador', full:'Risco de indexador: ativos e passivos em pré, CDI, IPCA e poupança, e o efeito do descasamento na margem e no EVE', year:2015,
  authors:'Joël Bessis', venue:'Risk Management in Banking (4ª ed.), Wiley',
  fam:'alm', tipo:'bal', apps:['banco'],
  summary:`Ativos e passivos do Banco seguem indexadores diferentes; a margem base é R$ ${nf(R.nii)} mi. Com o CDI +2 p.p., ΔNII = ${sg(X2)}; com o IPCA +2 p.p., ${sg(I2)}. O gap pré tira ${nf(-E2)} mi do EVE.`,
  diaTitle:'Ativos e passivos por indexador → matriz de gaps → margem → choques no CDI e no IPCA → EVE',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const IC = [HUE[0], HUE[1], HUE[2], HUE[3], '#b9c3ce'];
    const stack = (x, y, w, vals, tot, n) => { let cx = x; return vals.map((v, i) => { const ww = w * v / tot, r = rc(cx, y, ww, 9, n, IC[i], .85); cx += ww; return r; }).join(''); };
    let g = '';
    /* ---------- 1. ativos ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'ATIVOS POR INDEXADOR',tw:tw('ATIVOS POR INDEXADOR'),s:0,n:0,hot:[0]});
    g += L(34,50,'indexador',0,{c:'tmb'}) + ['saldo','taxa','receita'].map((h,i)=>Rr([170,236,306][i],50,h,0,{c:'tmb'})).join('');
    g += ln(30,56,306,56,0);
    const ar = [['Pré', A0.pre.v, pc(R.ra.pre), R.a.pre], ['CDI + 3,0%', A0.cdi.v, pc(R.ra.cdi), R.a.cdi], ['IPCA + 7,0%', A0.ipca.v, pc(R.ra.ipca), R.a.ipca], ['Sem retorno', A0.zero.v, '—', 0]];
    ar.forEach((x,i)=>{ const y = 74 + i * 18;
      g += rc(34,y-9,6,10,0,IC[i],.9) + L(46,y,x[0],0,{c:'t1',size:10.5}) + Rr(170,y,nf(x[1],0),0) + Rr(236,y,x[2],0,{c:'t2'}) + Rr(306,y,nf(x[3],1),0); });
    g += ln(30,146,306,146,0);
    g += L(34,162,'total',0,{c:'tmb'}) + Rr(170,162,nf(TA,0),0,{c:'tmb'}) + Rr(306,162,nf(R.rec,1),0,{c:'tmb'});
    g += stack(34,174,268,[A0.pre.v,A0.cdi.v,A0.ipca.v,A0.zero.v],TA,0);
    g += L(34,203,'barra: composição do ativo por indexador',0,{c:'t2',size:9.5});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* ---------- 2. passivos ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'PASSIVOS POR INDEXADOR',tw:tw('PASSIVOS POR INDEXADOR'),s:1,n:1,hot:[1]});
    g += L(346,50,'indexador',1,{c:'tmb'}) + ['saldo','taxa','custo'].map((h,i)=>Rr([482,548,618][i],50,h,1,{c:'tmb'})).join('');
    g += ln(342,56,618,56,1);
    const pr = [['CDI (98%)', P0.cdi.v, pc(R.rl.cdi,2), R.l.cdi, 0], ['Poupança', P0.poup.v, pc(R.rl.poup,2), R.l.poup, 3], ['Pré', P0.pre.v, pc(R.rl.pre), R.l.pre, 1], ['IPCA + 5,5%', P0.ipca.v, pc(R.rl.ipca), R.l.ipca, 2], ['Sem custo', P0.zero.v, '—', 0, 4]];
    pr.forEach((x,i)=>{ const y = 72 + i * 16;
      g += rc(346,y-9,6,10,1,IC[x[4]],.9) + L(358,y,x[0],1,{c:'t1',size:10.5}) + Rr(482,y,nf(x[1],0),1) + Rr(548,y,x[2],1,{c:'t2'}) + Rr(618,y,nf(x[3],1),1); });
    g += ln(342,148,618,148,1);
    g += L(346,164,'total',1,{c:'tmb'}) + Rr(482,164,nf(TL,0),1,{c:'tmb'}) + Rr(618,164,nf(R.cus,1),1,{c:'tmb'});
    g += stack(346,174,268,[P0.cdi.v,P0.poup.v,P0.pre.v,P0.ipca.v,P0.zero.v],TL,1);
    g += L(346,203,`poupança: Selic > 8,5% ⇒ ${pc(PFIX,2)} fixa; senão 70% da Selic`,1,{c:'t2',size:9.5});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* ---------- 3. matriz de gaps ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'MATRIZ DE DESCASAMENTO',tw:tw('MATRIZ DE DESCASAMENTO'),s:2,n:2,hot:[2]});
    g += L(658,50,'indexador',2,{c:'tmb'}) + ['ativo','passivo','gap'].map((h,i)=>Rr([762,816,868][i],50,h,2,{c:'tmb'})).join('');
    g += ln(654,56,934,56,2);
    GAP.forEach((x,i)=>{ const y = 72 + i * 20, c = 904, k = .04;
      g += L(658,y,x.nm,2,{c:'t1',size:10.5}) + Rr(762,y,nf(x.A,0),2) + Rr(816,y,nf(x.P,0),2) + Rr(868,y,sg(x.g,0),2,{c:'tmb'});
      g += rc(x.g < 0 ? c + x.g * k : c, y - 8, Math.abs(x.g) * k, 9, 2, x.g < 0 ? HUE[4] : HUE[2], .85); });
    g += ln(904,60,904,170,2,'2 2');
    g += ln(654,172,934,172,2);
    g += L(658,188,'total',2,{c:'tmb'}) + Rr(762,188,nf(TA,0),2,{c:'tmb'}) + Rr(816,188,nf(TL,0),2,{c:'tmb'}) + Rr(868,188,sg(TA - TL,0),2,{c:'tmb'});
    g += L(658,208,'gap = ativo − passivo: o balanço fecha, os indexadores não',2,{c:'t2',size:9.5});
    g += D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    g += B(644,18,2);
    /* ---------- 4. margem base ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'MARGEM BASE · 12 MESES',tw:tw('MARGEM BASE · 12 MESES'),s:3,n:3,hot:[3]});
    g += L(34,270,'receita dos ativos',3,{c:'t1'}) + Rr(302,270,nf(R.rec,1),3) + L(34,286,'− custo dos passivos',3,{c:'t1'}) + Rr(302,286,nf(R.cus,1),3);
    g += ln(30,293,306,293,3);
    g += L(34,308,'margem financeira (NII)',3,{c:'tmb'}) + Rr(302,308,nf(R.nii,1),3,{c:'tmb'});
    g += rc(34,322,R.rec*.4,9,3,HUE[0],.85) + rc(34,334,R.cus*.4,9,3,HUE[4],.85) + rc(34+R.cus*.4,334,R.nii*.4,9,3,HUE[3],.4);
    g += L(34,358,`NII / ativo = ${nf(R.nii,1)} / ${nf(TA,0)} = ${pc(R.nii/TA,2)}`,3,{c:'t1'});
    g += D.box({x:34,y:372,w:268,h:48,t:'NII '+nf(R.nii,1),sub:'CDI 11,0% · IPCA 4,5% · hoje',s:3,n:3,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* ---------- 5. choque no CDI ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'CHOQUE NO CDI',tw:tw('CHOQUE NO CDI'),s:4,n:4,hot:[4]});
    g += L(346,266,'ΔCDI',4,{c:'tmb'}) + ['ativos','passivos','poup.','ΔNII'].map((h,i)=>Rr([420,478,534,614][i],266,h,4,{c:'tmb'})).join('');
    g += ln(342,272,618,272,4);
    [-.04,-.02,.02,.04].forEach((x,i)=>{ const q = dC(x), y = 288 + i * 16, hl = i === 2;
      if (hl) g += rc(340,y-11,282,15,4,HUE[4],.13);
      g += L(346,y,sg(x*100,0)+' p.p.',4,{c:'t1'}) + Rr(420,y,sg(q.a.cdi-R.a.cdi,1),4) + Rr(478,y,sg(-(q.l.cdi-R.l.cdi),1),4) + Rr(534,y,sg(-(q.l.poup-R.l.poup),1),4) + Rr(614,y,sg(dn(R,q),1),4,{c:'tmb'}); });
    g += L(346,362,`CDI 7,0%: poupança a 70% da Selic (${pc(dC(-.04).cp,2)}), não ${pc(PFIX,2)}`,4,{c:'t2',size:9.5});
    g += D.box({x:346,y:372,w:268,h:48,t:'CDI +2 p.p.: ΔNII '+sg(X2,1),sub:'passivo CDI > ativo CDI',s:4,n:4,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[630,332],[644,332]],{s:5,n:5,flow:false});
    g += B(330,234,4);
    /* ---------- 6. choque no IPCA ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'CHOQUE NO IPCA · +2 P.P.',tw:tw('CHOQUE NO IPCA · +2 P.P.'),s:5,n:5,hot:[5]});
    g += L(660,268,'ativos IPCA',5,{c:'t1'}) + Rr(928,268,sg(dI(.02,0).a.ipca-R.a.ipca,1),5) + L(660,284,'passivos IPCA',5,{c:'t1'}) + Rr(928,284,sg(-(dI(.02,0).l.ipca-R.l.ipca),1),5);
    g += ln(656,291,934,291,5);
    g += L(660,306,'ΔNII com CDI fixo',5,{c:'tmb'}) + Rr(928,306,sg(I2,1),5,{c:'tmb'});
    g += L(660,326,'Selic reage 1:1 ao IPCA',5,{c:'t1'}) + Rr(928,326,sg(I2b1,1),5) + L(660,342,'Selic reage 2:1 ao IPCA',5,{c:'t1'}) + Rr(928,342,sg(I2b2,1),5);
    g += L(660,358,`zera quando a Selic reage ${nf(betaStar,2)}:1`,5,{c:'t2',size:9.5});
    g += D.box({x:660,y:372,w:268,h:48,t:'IPCA +2 p.p.: ΔNII '+sg(I2,1),sub:'ativo IPCA > passivo IPCA',s:5,n:5,badge:false,c:'gold',fs:14,fs2:10});
    g += D.edge([[794,430],[794,438],[324,438],[324,446]],{s:6,n:6});
    g += B(644,234,5);
    /* ---------- 7. EVE ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'EVE · GAP DE PRAZO DO PRÉ',tw:tw('EVE · GAP DE PRAZO DO PRÉ'),s:6,n:6,hot:[6]});
    g += L(34,478,'posição',6,{c:'tmb'}) + ['saldo','duration','R$·ano'].map((h,i)=>Rr([220,282,350][i],478,h,6,{c:'tmb'})).join('');
    g += ln(30,484,360,484,6);
    EV.forEach((x,i)=>{ const y = 500 + i * 16;
      g += L(34,y,x.nm,6,{c:'t1'}) + Rr(220,y,nf(x.v,0),6) + Rr(282,y,nf(x.d,1)+' a',6,{c:'t2'}) + Rr(350,y,sg(x.w,0),6); });
    g += ln(30,550,360,550,6);
    g += L(34,566,'gap de prazo (Σ D·g)',6,{c:'tmb'}) + Rr(350,566,nf(GE,0),6,{c:'tmb'});
    g += L(34,582,'CDI e IPCA reprecificam: duration ≈ 0',6,{c:'t2',size:9.5});
    g += L(392,478,'CDI +2 p.p. (mesmo choque)',6,{c:'tmb'});
    const kb = 5.2;
    g += L(392,502,'ΔNII',6,{c:'t1'}) + rc(440,493,Math.abs(X2)*kb,11,6,HUE[4],.85) + L(440+Math.abs(X2)*kb+5,502,sg(X2,1),6);
    g += L(392,524,'ΔEVE',6,{c:'t1'}) + rc(440,515,Math.abs(E2)*kb,11,6,HUE[4],.85) + L(440+Math.abs(E2)*kb+5,524,sg(E2,1),6);
    g += L(392,548,`ΔEVE = −0,02 × ${nf(GE,0)} = ${nf(E2,1)}`,6,{c:'tmb'});
    g += L(392,564,`${pc(-E2/CAP)} do capital (${nf(CAP,0)})`,6,{c:'t1'});
    g += L(392,580,'a margem de 12 meses esconde o valor',6,{c:'t2',size:9.5});
    g += B(18,446,6);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'pré  taxa fixada na contratação',0,{c:'t2'}) + L(660,494,'CDI  juro pós-fixado do interbancário',0,{c:'t2'}) + L(660,510,'IPCA  inflação + spread real',0,{c:'t2'}) + L(660,526,'poupança  regra de 70% da Selic ou 0,5% a.m.',0,{c:'t2'});
    g += L(660,545,'Taxas, saldos e durations ilustrativos.',0,{c:'t2',size:10}) + L(660,570,'Balanço do Banco do LCR; R$ milhões.',0,{c:'t2',size:10}) + L(660,583,'TR omitida; Selic = CDI.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Ativos indexados', d:'$A_i,\\;r_i$', cap:`O Banco de R$ ${nf(TA,0)} mi tem ativos em quatro grupos: <b>pré</b> (${nf(A0.pre.v,0)} a ${pc(A0.pre.r)}), <b>CDI</b> (${nf(A0.cdi.v,0)} a CDI + 3,0%), <b>IPCA</b> (${nf(A0.ipca.v,0)} a IPCA + 7,0%) e ${nf(A0.zero.v,0)} sem retorno. Com CDI de 11,0% e IPCA de 4,5%, a receita é <b>${nf(R.rec,1)}</b>.`,
      sym:[['A_i','saldo do ativo no indexador i'],['r_i','taxa do ativo (pré; CDI + spread; IPCA + spread)']], ex:`${tx(R.a.pre,1)}+${tx(R.a.cdi,1)}+${tx(R.a.ipca,1)}=${tx(R.rec,1)}`},
    {t:'Passivos indexados', d:'$P_j,\\;c_j$', cap:`O funding tem outra mistura: <b>CDI</b> a 98% (${nf(P0.cdi.v,0)}), <b>poupança</b> (${nf(P0.poup.v,0)}), <b>pré</b> (${nf(P0.pre.v,0)} a 12,0%), <b>IPCA</b> (${nf(P0.ipca.v,0)} a IPCA + 5,5%) e ${nf(P0.zero.v,0)} sem custo (à vista e PL). O custo soma <b>${nf(R.cus,1)}</b>. Com Selic acima de 8,5%, a poupança rende 6,17% a.a. fixos: age como funding pré.`,
      sym:[['P_j','saldo do passivo no indexador j'],['c_j','custo (% do CDI; pré; IPCA + spread; regra da poupança)']], ex:`${tx(R.l.cdi,1)}+${tx(R.l.poup,1)}+${tx(R.l.pre,1)}+${tx(R.l.ipca,1)}=${tx(R.cus,1)}`},
    {t:'Matriz de gaps', d:'$g_k=A_k-P_k$', cap:`Por indexador, o gap é ativo menos passivo: pré <b>${sg(GAP[0].g,0)}</b>, CDI <b>${sg(GAP[1].g,0)}</b>, IPCA ${sg(GAP[2].g,0)}, poupança ${sg(GAP[3].g,0)}, sem remuneração ${sg(GAP[4].g,0)}. O total é zero (o balanço fecha), mas o risco está na <b>distribuição</b>: o Banco aplica em pré e IPCA e se financia em CDI e poupança.`,
      sym:[['g_k','gap do indexador k (ativo − passivo)'],['\\sum_k g_k','zero: balanço fechado']], ex:`g_{pre}=${tx(A0.pre.v,0)}-${tx(P0.pre.v,0)}=${tx(GAP[0].g,0)};\\ g_{CDI}=${tx(A0.cdi.v,0)}-${tx(P0.cdi.v,0)}=${tx(GAP[1].g,0)}`},
    {t:'Margem base', d:'$NII=\\sum A r-\\sum P c$', cap:`A margem financeira em 12 meses é a receita menos o custo: ${nf(R.rec,1)} − ${nf(R.cus,1)} = <b>R$ ${nf(R.nii,1)} mi</b>, ou ${pc(R.nii/TA,2)} do ativo. É a margem de partida: cada choque de indexador é medido contra ela, mantendo os contratos pré inalterados no horizonte.`,
      sym:[['NII','margem financeira (net interest income)']], ex:`NII=${tx(R.rec,1)}-${tx(R.cus,1)}=${tx(R.nii,1)}`, ms:5000},
    {t:'Choque no CDI', d:'$\\Delta NII_{CDI}$', cap:`Com o CDI +2 p.p., os ativos em CDI rendem ${sg(dC(.02).a.cdi-R.a.cdi,1)}, mas os passivos em CDI custam ${sg(dC(.02).l.cdi-R.l.cdi,1)}: <b>ΔNII = ${sg(X2,1)}</b>. A poupança é fixa e amortece. Se o CDI cair 4 p.p. (para 7,0%), a poupança vira 70% da Selic e o ganho sobe a <b>${sg(Xm4,1)}</b>.`,
      sym:[['\\Delta r','choque paralelo no CDI e na Selic'],['k','98%: custo do passivo como fração do CDI']], ex:`\\Delta NII=0{,}02\\,(${tx(A0.cdi.v,0)}-0{,}98\\times${tx(P0.cdi.v,0)})=${tx(X2,2)}`, ms:5200},
    {t:'Choque no IPCA', d:'$\\Delta NII_{IPCA}$', cap:`Com o IPCA +2 p.p. e o CDI parado, os R$ ${nf(A0.ipca.v,0)} de ativos em IPCA rendem ${sg(dI(.02,0).a.ipca-R.a.ipca,1)} e os ${nf(P0.ipca.v,0)} de passivos custam ${sg(dI(.02,0).l.ipca-R.l.ipca,1)}: <b>ΔNII = ${sg(I2,1)}</b>. Se a Selic reagir 1:1, o ganho cai a ${sg(I2b1,1)}; com 2:1, vira ${sg(I2b2,1)}. O ganho zera quando a Selic reage ${nf(betaStar,2)}:1.`,
      sym:[['\\Delta\\pi','choque no IPCA'],['\\beta','reação da Selic ao IPCA (ΔCDI = β·Δπ)']], ex:`0{,}02\\times(${tx(A0.ipca.v,0)}-${tx(P0.ipca.v,0)})=${tx(I2,1)};\\ \\beta=1:\\ ${tx(I2,1)}${tx(X2,1)}=${tx(I2b1,1)}`, ms:5400},
    {t:'Efeito no EVE', d:'$\\Delta EVE\\approx-\\Delta r\\sum D\\,g$', cap:`O NII de 12 meses mostra só parte do risco. O pré ativo (${nf(A0.pre.v,0)}, duration 2,0 ano) é financiado por pré (0,8 ano) e poupança (1,0): o gap de prazo é <b>${nf(GE,0)} R$·ano</b>. Com o CDI +2 p.p., o valor econômico cai <b>${nf(-E2,1)}</b>, ${pc(-E2/CAP)} do capital de ${nf(CAP,0)}, contra ${nf(-X2,1)} na margem.`,
      sym:[['D','duration (anos), ilustrativa'],['\\sum D\\,g','gap de prazo dos itens de taxa fixa (R$·ano)']], ex:`\\Delta EVE=-0{,}02\\times${tx(GE,0)}=${tx(E2,1)}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'R=\\sum_i A_i\\,r_i', lbl:'receita: saldo de cada ativo × taxa do indexador'},
    {n:1, tex:'C=\\sum_j P_j\\,c_j,\\quad c_{poup}=\\begin{cases}6{,}17\\%&Selic>8{,}5\\%\\\\0{,}7\\,Selic&\\text{caso contrário}\\end{cases}', lbl:'custo, com a regra da poupança'},
    {n:2, tex:'g_k=A_k-P_k', lbl:'gap por indexador (pré, CDI, IPCA, poupança)'},
    {n:3, tex:'NII=R-C', lbl:'margem financeira de 12 meses'},
    {n:4, tex:'\\Delta NII_{CDI}=\\Delta r\\,(A_{CDI}-k\\,P_{CDI})+\\Delta C_{poup}', lbl:'choque no CDI (k = 98%)'},
    {n:5, tex:'\\Delta NII_{IPCA}=\\Delta\\pi\\,(A_{IPCA}-P_{IPCA})-\\beta\\Delta\\pi\\,(kP_{CDI}-A_{CDI})', lbl:'choque no IPCA, com reação β da Selic'},
    {n:6, tex:'\\Delta EVE\\approx-\\Delta r\\sum_k D_k\\,g_k', lbl:'efeito no valor econômico dos itens de taxa fixa'}
  ],
  charts:[
    {name:'ΔNII × CDI', prov:'calc', note:`<b>Cálculo exato</b> do exemplo: ΔNII para ΔCDI de −6 a +4 p.p., com a regra da poupança e com ela fixa em ${pc(PFIX,2)}. A quebra em −2,5 p.p. (CDI de 8,5%) é a regra dos 70% da Selic.`,
      fn: api => { const xs = []; for (let x = -6; x <= 4.001; x += .5) xs.push(Math.round(x * 10) / 10);
        return DL.C.lines({series:[{name:'regra da poupança', pts:xs.map(x=>[x, dn(R,dC(x/100))]), col:DL.SER[0], w:2.4},{name:'poupança fixa', pts:xs.map(x=>[x, dn(R,run({cdi:CDI0+x/100,rule:false}))]), col:'#8a96a3', dash:[5,4], w:1.6}],
          xmin:-6, xmax:4, ymin:-10, ymax:26, xt:[-6,-4,-2,0,2,4], yt:[-10,0,10,20], xf:v=>sg(v,0), yf:v=>nf(v,0), tf:v=>nf(v,2), xl:'ΔCDI (p.p.)', yl:'ΔNII (R$ mi)',
          points:[{x:2, y:X2, col:DL.SER[4], label:sg(X2,1), dx:8, dy:-8},{x:-4, y:Xm4, col:DL.SER[0], label:sg(Xm4,1), dx:-8, dy:-8, align:'right'}]})(api); }},
    {name:'ΔNII × IPCA', prov:'calc', note:`<b>Cálculo exato</b>: ΔNII para IPCA de 0 a +4 p.p. conforme a reação da Selic (β p.p. de CDI por 1 p.p. de IPCA). A reação de ${nf(betaStar,2)}:1 zera o ganho.`,
      fn: api => { const xs = [0,.5,1,1.5,2,2.5,3,3.5,4], f = b => xs.map(x=>[x, dn(R,dI(x/100,b))]);
        return DL.C.lines({series:[{name:'Selic parada', pts:f(0), col:DL.SER[2], w:2.2},{name:'Selic reage 1:1', pts:f(1), col:DL.SER[0], w:2.2},{name:'Selic reage 2:1', pts:f(2), col:DL.SER[4], w:2.2}],
          xmin:0, xmax:4, ymin:-14, ymax:12, xt:[0,1,2,3,4], yt:[-10,-5,0,5,10], xf:v=>sg(v,0).replace('+',''), yf:v=>nf(v,0), tf:v=>nf(v,2), xl:'ΔIPCA (p.p.)', yl:'ΔNII (R$ mi)',
          points:[{x:2, y:I2, col:DL.SER[2], label:sg(I2,1), dx:-8, dy:-8, align:'right'},{x:2, y:I2b2, col:DL.SER[4], label:sg(I2b2,1), dx:8, dy:14}]})(api); }}
  ],
  cards:{
    oque:'O risco de indexador aparece quando ativos e passivos seguem referências diferentes (pré, CDI, IPCA, poupança). A margem e o valor econômico mudam quando essas referências se movem em ritmos distintos.',
    intuicao:'É um barco com duas velas em ventos diferentes: se o CDI sopra forte e o IPCA fica parado, só o lado do funding acelera e a margem encolhe.',
    quando:'Planejamento da margem, definição de limites por indexador, decisão de hedge (swap DI × pré, DI × IPCA) e precificação de produtos novos que mudam o mix entre pré, pós e inflação.',
    limite:'Horizonte único de 12 meses, spreads aditivos, Selic igual ao CDI, TR omitida e choques paralelos e instantâneos; sem pré-pagamento, sem comportamento dos depósitos e sem correlação realista entre IPCA e Selic. As durations do EVE são ilustrativas.',
    custo:'Baixo: uma matriz de saldos e taxas por indexador e algumas somas. O trabalho está em mapear cada contrato ao indexador certo e em estimar o comportamento da poupança e dos depósitos à vista.'
  },
  refs:[
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'},
    {k:'read', t:'Choudhry, M. (2007). Bank Asset and Liability Management: Strategy, Trading, Analysis. Wiley.'}
  ],
  books:[['bessis','Descasamento de taxas e indexadores na margem e no valor econômico'],['choudhry','Gestão do balanço e da margem por indexador']]
});
})();
