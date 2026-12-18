/* Pré-pagamento: SMM/CPR e curva de incentivo de refinanciamento — Schwartz & Torous (1989), Journal of Finance 44(2); Richard & Roll (1989), JPM 15(3).
   Os artigos modelam o pré-pagamento de hipotecas como função do incentivo de refinanciamento (taxa do contrato contra a taxa de mercado), além de outros fatores.
   Este exemplo usa um modelo SIMPLIFICADO do autor: CPR = rotatividade + refinanciamento × curva logística do incentivo. Os COEFICIENTES (6%, 40%, k = 1,5 por p.p., centro 2 p.p.)
   são ILUSTRATIVOS e não vêm dos artigos; não há sazonalidade, maturação (seasoning) nem burnout.
   Exemplo: carteira de crédito imobiliário do mesmo Banco (R$ 500 mi; premissa própria, maior que a linha imobiliária ≥ 1 ano do NSFR), prefixada a 13,0% a.a. nominal (juros mensais de c/12), 120 meses a vencer, parcela Price.
   Pré-pagamento do mês t = SMM × (saldo − amortização programada). Preço = VP do fluxo à taxa de mercado nominal a.a. com capitalização mensal. Mercado hoje: 12,5%.
   Tudo sai de run(); contas conferidas em Python. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const B0 = 500, NM = 120, C = .13, M0 = .125, TURN = .06, REFI = .40, K = 1.5, I0 = 2;     /* K por p.p.; I0 em p.p. */
const cpr = inc => TURN + REFI / (1 + Math.exp(-K * (inc * 100 - I0)));
const smm = cp => 1 - Math.pow(1 - cp, 1 / 12);
const pmt = B0 * (C / 12) / (1 - Math.pow(1 + C / 12, -NM));
function flows(cp) {
  const i = C / 12, s = smm(cp), out = []; let bal = B0;
  for (let t = 1; t <= NM; t++) { const it = bal * i, sp = bal * i / (Math.pow(1 + i, NM - t + 1) - 1), pre = s * (bal - sp);
    out.push({t, b:bal, it, sp, pre, cf:it + sp + pre, e:bal - sp - pre}); bal -= sp + pre; }
  return out;
}
function run(o) {
  o = Object.assign({m:M0, cp:null}, o || {});
  const inc = C - o.m, cp = o.cp === null ? cpr(inc) : o.cp, f = flows(cp), y = o.m / 12;
  let pv = 0, dp = 0, wal = 0, half = null;
  f.forEach(x => { const d = x.cf / Math.pow(1 + y, x.t); pv += d; dp += d * x.t / 12; wal += x.t / 12 * (x.sp + x.pre); if (half === null && x.e <= B0 / 2) half = x.t; });
  return {m:o.m, inc, cp, smm:smm(cp), f, price:pv / B0, dur:dp / pv, wal:wal / B0, half, pre1:f[0].pre};
}
const SC = [{d:200,nm:'+200 pb'},{d:0,nm:'hoje'},{d:-200,nm:'−200 pb'},{d:-400,nm:'−400 pb'}].map(s => Object.assign(s, run({m:M0 + s.d / 1e4})));
const R = SC[1], NP = run({cp:0}), ST = d => run({m:M0 + d / 1e4, cp:R.cp});      /* sem pré-pagamento e CPR fixa na do dia de hoje */
const opt = (ST(-200).price - SC[2].price) * B0;                                  /* custo da opção em −200 pb, R$ mi */
const nf = (v, d = 1) => { const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (v < 0 && +a !== 0 ? '−' : '') + p[0] + (p[1] ? ',' + p[1] : ''); };
const pc = (v, d = 1) => nf(v * 100, d) + '%';
const sg = (v, d = 1) => (v >= 0 ? '+' : '−') + nf(Math.abs(v), d);
const tx = (v, d = 1) => nf(v, d).replace(',', '{,}').replace(/\./g, '\\,').replace('−', '-');
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const tw = s => Math.round(7.2 * s.length + 24);
const f60 = NP.f[59], F1 = NP.f[0];

DL.model({
  id:'prepag', name:'Pré-pagamento', full:'Pré-pagamento de carteira prefixada: SMM, CPR e a curva de incentivo de refinanciamento', year:1989,
  authors:'Schwartz & Torous', venue:'Journal of Finance 44(2): Prepayment and the Valuation of Mortgage-Backed Securities',
  fam:'alm', tipo:'bal', apps:['banco'],
  summary:`A carteira imobiliária do Banco (R$ ${nf(B0,0)} mi a ${nf(C*100,1)}%) tem CPR de ${pc(R.cp)} com o mercado a ${nf(M0*100,1)}%. Se o juro cai 200 pb, a CPR vai a ${pc(SC[2].cp)} e a duration, de ${nf(R.dur,2)} a ${nf(SC[2].dur,2)} anos.`,
  diaTitle:'Parcela e saldo → CPR e SMM → incentivo c − m → fluxo com pré-pagamento → vida média e duration → preço',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start',size:10},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end',size:10},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const pl = (pts,n,col,w)=>`<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${w||2}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const dot = (x,y,n,col)=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${col}" ${D.dat({s:n,n,hot:[n]})}/>`;
    const SCOL = [HUE[5],HUE[3],HUE[1],HUE[4]];
    let g = '';
    /* ---------- 1. carteira contratual ---------- */
    g += D.plate({x:18,y:18,w:300,h:200,label:'CARTEIRA CONTRATUAL',tw:tw('CARTEIRA CONTRATUAL'),s:0,n:0,hot:[0]});
    [['saldo devedor (crédito imobiliário)',nf(B0,0)],['taxa do contrato c, nominal',nf(C*100,1)+'% a.a.'],['prazo restante',nf(NM,0)+' meses'],['parcela fixa (Price)',nf(pmt,2)+' por mês']].forEach((r,i)=>{ const y = 52 + i * 16;
      g += L(34,y,r[0],0,{c:'t1'}) + Rr(306,y,r[1],0,{c:'tmb'}); });
    g += ln(30,112,306,112,0);
    const kb = 190 / pmt;
    g += L(34,130,'mês 1',0,{c:'t1'}) + rc(82,121,F1.it*kb*.98,12,0,HUE[1],.85) + rc(82+F1.it*kb*.98,121,F1.sp*kb*.98,12,0,HUE[0],.85) + L(82+pmt*kb*.98+5,130,nf(pmt,2),0);
    g += L(34,154,'mês 60',0,{c:'t1'}) + rc(82,145,f60.it*kb*.98,12,0,HUE[1],.85) + rc(82+f60.it*kb*.98,145,f60.sp*kb*.98,12,0,HUE[0],.85) + L(82+pmt*kb*.98+5,154,nf(pmt,2),0);
    g += L(34,176,`juros ${nf(F1.it,2)} + amort. ${nf(F1.sp,2)} no mês 1; ${nf(f60.it,2)} + ${nf(f60.sp,2)} no 60`,0,{c:'t2',size:9.5});
    g += L(34,194,`sem pré-pag.: vida ${nf(NP.wal,1)} anos, duration ${nf(NP.dur,2)}`,0,{c:'tmb',size:10});
    g += L(34,210,'laranja = juros; azul = amortização',0,{c:'t2',size:9.5});
    g += B(18,18,0) + D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    /* ---------- 2. CPR e SMM ---------- */
    g += D.plate({x:330,y:18,w:300,h:200,label:'CPR E SMM',tw:tw('CPR E SMM'),s:1,n:1,hot:[1]});
    g += L(346,50,'CPR (por ano)',1,{c:'tmb'}) + Rr(520,50,'SMM (por mês)',1,{c:'tmb'}) + Rr(614,50,'1º mês',1,{c:'tmb'});
    g += ln(342,56,618,56,1);
    [.05,.1,.2,.4].forEach((c,i)=>{ const y = 74 + i * 16;
      g += L(346,y,pc(c,0),1,{c:'t1'}) + Rr(520,y,nf(smm(c)*100,3)+'%',1) + Rr(614,y,nf(smm(c)*(B0-F1.sp),1),1,{c:'t2'}); });
    g += ln(342,134,618,134,1);
    g += L(346,152,'SMM = 1 − (1 − CPR)^(1/12)',1,{c:'tmb'});
    g += L(346,170,`hoje: CPR ${pc(R.cp)} → SMM ${nf(R.smm*100,3)}%`,1,{c:'t1'});
    g += L(346,186,`pré-pagamento do mês 1 = ${nf(R.smm*100,3)}% × (500 − ${nf(F1.sp,2)}) = ${nf(R.pre1,2)}`,1,{c:'t1'});
    g += L(346,206,'coluna 1º mês: R$ mi pré-pagos no mês 1',1,{c:'t2',size:9.5});
    g += B(330,18,1) + D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    /* ---------- 3. incentivo e curva ---------- */
    g += D.plate({x:644,y:18,w:300,h:200,label:'INCENTIVO c − m → CPR',tw:tw('INCENTIVO c − m → CPR'),s:2,n:2,hot:[2]});
    const sx = v => 676 + (v + 2) * 31, sy = p => 184 - p * 250;
    g += ln(672,184,934,184,2) + ln(672,sy(.5),672,184,2);
    [.1,.3,.5].forEach(p=>{ g += Rr(668,sy(p)+3,pc(p,0),2,{c:'t2',size:9}); });
    [-2,0,2,4,6].forEach(v=>{ g += T(sx(v),197,sg(v,0).replace('+0','0'),2,{c:'t2',size:9}); });
    const cp = []; for (let v = -2; v <= 6.01; v += .25) cp.push(`${sx(v).toFixed(1)},${sy(cpr(v / 100)).toFixed(1)}`);
    g += pl(cp,2,HUE[6],2.2);
    g += ln(sx(I0),184,sx(I0),sy(cpr(I0/100)),2,'3 3','#8a96a3');
    SC.forEach((s,i)=>{ g += dot(sx(s.inc*100),sy(s.cp),2,SCOL[i]); });
    g += L(sx(SC[1].inc*100)+8,sy(SC[1].cp)+14,'hoje '+pc(SC[1].cp),2,{c:'tmb',size:9.5});
    g += Rr(sx(SC[2].inc*100)-7,sy(SC[2].cp)-4,pc(SC[2].cp),2,{c:'tmb',size:9.5}) + Rr(sx(SC[3].inc*100)-7,sy(SC[3].cp)-4,pc(SC[3].cp),2,{c:'tmb',size:9.5});
    g += L(sx(SC[0].inc*100)+4,sy(SC[0].cp)-8,pc(SC[0].cp),2,{c:'tmb',size:9.5});
    g += L(680,64,`CPR = ${nf(TURN*100,0)}% + ${nf(REFI*100,0)}% × S(c − m)`,2,{c:'tmb',size:10}) + L(680,78,`S: curva em S, centro ${nf(I0,0)} p.p.`,2,{c:'t2',size:9.5});
    g += T(800,209,'incentivo c − m (p.p.)',2,{c:'t2',size:9});
    g += B(644,18,2) + D.edge([[794,218],[794,226],[168,226],[168,234]],{s:3,n:3});
    /* ---------- 4. cenários ---------- */
    g += D.plate({x:18,y:234,w:300,h:196,label:'FLUXO POR CENÁRIO DE JURO',tw:tw('FLUXO POR CENÁRIO DE JURO'),s:3,n:3,hot:[3]});
    g += L(34,266,'juro de mercado',3,{c:'tmb'}) + ['m','c − m','CPR'].map((h,i)=>Rr([188,240,306][i],266,h,3,{c:'tmb'})).join('');
    g += ln(30,272,306,272,3);
    SC.forEach((s,i)=>{ const y = 290 + i * 18;
      g += `<circle cx="38" cy="${y-3.5}" r="3.6" fill="${SCOL[i]}" ${D.dat({s:3,n:3,hot:[3]})}/>` + L(46,y,s.nm,3,{c:'t1'}) + Rr(188,y,nf(s.m*100,1)+'%',3) + Rr(240,y,sg(s.inc*100,1),3,{c:'t2'}) + Rr(306,y,pc(s.cp),3,{c:'tmb'}); });
    g += ln(30,362,306,362,3);
    g += L(34,378,'incentivo = taxa do contrato − taxa de mercado',3,{c:'t1'});
    g += L(34,394,`1º mês pré-pago: ${nf(SC[0].pre1,1)} (+200) a ${nf(SC[3].pre1,1)} (−400)`,3,{c:'t1'});
    g += L(34,410,'cada CPR gera o seu fluxo e o seu saldo',3,{c:'t2',size:9.5});
    g += L(34,424,'Em pb, juro de mercado sobre 12,5% de hoje.',3,{c:'t2',size:9.5});
    g += B(18,234,3) + D.edge([[318,332],[330,332]],{s:4,n:4,flow:false});
    /* ---------- 5. saldo ---------- */
    g += D.plate({x:330,y:234,w:300,h:196,label:'SALDO DA CARTEIRA × MÊS',tw:tw('SALDO DA CARTEIRA × MÊS'),s:3,n:3,hot:[3]});
    const bx = t => 366 + t * 2.1, by = v => 400 - v * .28;
    g += ln(362,400,624,400,3) + ln(362,by(B0),362,400,3);
    [0,30,60,90,120].forEach(t=>{ g += T(bx(t),414,nf(t,0),3,{c:'t2',size:9}); });
    [0,250,500].forEach(v=>{ g += Rr(358,by(v)+3,nf(v,0),3,{c:'t2',size:9}); });
    g += ln(362,by(B0/2),624,by(B0/2),3,'3 3','#8a96a3');
    const bl = (f,col,w)=>[`${bx(0)},${by(B0)}`].concat(f.map(x=>`${bx(x.t).toFixed(1)},${by(x.e).toFixed(1)}`));
    g += pl(bl(NP.f),3,'#8a96a3',1.6);
    SC.forEach((s,i)=>{ g += pl(bl(s.f),3,SCOL[i],2); });
    g += T(496,427,'meses a partir de hoje',3,{c:'t2',size:9});
    g += B(330,234,3) + D.edge([[630,332],[644,332]],{s:4,n:4,flow:false});
    /* ---------- 6. vida média e duration ---------- */
    g += D.plate({x:644,y:234,w:300,h:196,label:'VIDA MÉDIA E DURATION',tw:tw('VIDA MÉDIA E DURATION'),s:4,n:4,hot:[4]});
    g += L(660,266,'cenário',4,{c:'tmb'}) + ['vida (a)','duration','meia-vida'].map((h,i)=>Rr([802,864,934][i],266,h,4,{c:'tmb'})).join('');
    g += ln(654,272,934,272,4);
    [['sem pré-pag.',NP],['+200 pb',SC[0]],['hoje',SC[1]],['−200 pb',SC[2]],['−400 pb',SC[3]]].forEach(([nm,s],i)=>{ const y = 290 + i * 17;
      g += L(660,y,nm,4,{c:i===2?'tmb':'t1'}) + Rr(802,y,nf(s.wal,2),4) + Rr(864,y,nf(s.dur,2),4,{c:i===2?'tmb':'tm'}) + Rr(934,y,s.half?nf(s.half,0)+' m':'> 120',4,{c:'t2'}); });
    g += ln(654,378,934,378,4);
    g += L(660,394,`−200 pb: duration ${nf(R.dur,2)} → ${nf(SC[2].dur,2)} (${nf((SC[2].dur/R.dur-1)*100,0)}%)`,4,{c:'tmb'});
    g += L(660,410,'duration de Macaulay, em anos, ao juro de mercado;',4,{c:'t2',size:9.5}) + L(660,424,'vida = prazo médio ponderado da amortização',4,{c:'t2',size:9.5});
    g += B(644,234,4);
    /* ---------- 7. preço e convexidade ---------- */
    g += D.plate({x:18,y:446,w:612,h:144,label:'PREÇO × JURO · CONVEXIDADE NEGATIVA',tw:tw('PREÇO × JURO · CONVEXIDADE NEGATIVA'),s:5,n:5,hot:[5]});
    const px = d => 80 + (d + 400) * .56, py = p => 560 - (p - .94) * 380;
    g += ln(70,560,420,560,5) + ln(70,470,70,560,5) + ln(70,py(1),420,py(1),5,'3 3','#8a96a3');
    [1,1.1].forEach(p=>{ g += Rr(64,py(p)+3,pc(p,0),5,{c:'t2',size:9}); });
    [-400,-200,0,200].forEach(d=>{ g += T(px(d),573,sg(d,0).replace('+0','0'),5,{c:'t2',size:9}); });
    const ds = [-400,-300,-200,-100,0,100,200], lp = fn => ds.map(d=>`${px(d).toFixed(1)},${py(fn(d)).toFixed(1)}`);
    g += pl(lp(d=>ST(d).price),5,HUE[0],2.2) + pl(lp(d=>run({m:M0+d/1e4}).price),5,HUE[4],2.4);
    g += dot(px(0),py(R.price),5,HUE[3]) + L(px(0)+8,py(R.price)-9,'hoje '+pc(R.price),5,{c:'tmb',size:9.5});
    g += L(84,py(ST(-400).price)-8,'CPR fixa em '+pc(R.cp),5,{c:'t1',size:9.5}) + L(84,py(SC[3].price)+16,'CPR reage ao incentivo',5,{c:'t1',size:9.5});
    g += ln(px(-200),py(ST(-200).price),px(-200),py(SC[2].price),5,null,'#222');
    g += Rr(px(-200)-6,(py(ST(-250).price)+py(run({m:M0-.025}).price))/2+3,`opção: ${nf(opt,0)} mi`,5,{c:'tmb',size:9.5});
    g += L(440,490,'preço de 100% = saldo devedor',5,{c:'t2',size:9.5}) + L(440,508,`hoje: ${pc(R.price)} do par`,5,{c:'t1',size:10});
    g += L(440,526,`−200 pb: CPR fixa ${pc(ST(-200).price)}`,5,{c:'t1',size:10}) + L(440,544,`com reação ${pc(SC[2].price)}`,5,{c:'t1',size:10});
    g += L(440,562,'queda de juros vale menos que o ganho',5,{c:'t2',size:9.5});
    g += B(18,446,5);
    /* ---------- legenda ---------- */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += L(660,478,'CPR  taxa de pré-pagamento condicional, anual',0,{c:'t2'}) + L(660,494,'SMM  mortalidade mensal: CPR convertida em mês',0,{c:'t2'}) + L(660,510,'incentivo  taxa do contrato − taxa de mercado',0,{c:'t2'}) + L(660,526,'preço  VP do fluxo ao juro de mercado ÷ saldo',0,{c:'t2'});
    g += L(660,545,'Coeficientes do modelo ilustrativos.',0,{c:'t2',size:10}) + L(660,563,'Carteira imobiliária de R$ 500 mi; Banco fictício.',0,{c:'t2',size:10}) + L(660,581,'Valores em R$ milhões.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Carteira contratual', d:'$PMT=\\dfrac{B\\,i}{1-(1+i)^{-n}}$', cap:`O Banco tem R$ ${nf(B0,0)} mi de crédito imobiliário prefixado a ${nf(C*100,1)}% a.a., ${nf(NM,0)} meses a vencer e parcela fixa (Price) de <b>R$ ${nf(pmt,2)} mi por mês</b>. No mês 1, só ${nf(F1.sp,2)} amortiza e ${nf(F1.it,2)} é juro. Sem pré-pagamento, a vida média é de ${nf(NP.wal,1)} anos.`,
      sym:[['B','saldo devedor (R$ 500 mi)'],['i','taxa mensal do contrato = c/12'],['n','meses a vencer (120)']], ex:`PMT=\\dfrac{${tx(B0,0)}\\times${tx(C/12*100,3)}\\%}{1-(1+${tx(C/12*100,3)}\\%)^{-120}}=${tx(pmt,2)}`},
    {t:'SMM e CPR', d:'$SMM=1-(1-CPR)^{1/12}$', cap:`O pré-pagamento é medido pela <b>CPR</b>, fração do saldo paga antes do prazo em um ano, e pela <b>SMM</b>, a taxa mensal equivalente. Com CPR de ${pc(R.cp)}, a SMM é ${nf(R.smm*100,3)}% e o Banco recebe ${nf(R.pre1,2)} mi a mais já no mês 1, além da parcela.`,
      sym:[['CPR','conditional prepayment rate, anual'],['SMM','single monthly mortality: pré-pagamento do mês ÷ saldo após a amortização']], ex:`SMM=1-(1-${tx(R.cp,4)})^{1/12}=${tx(R.smm*100,3)}\\%;\\ ${tx(R.smm*100,3)}\\%\\times${tx(B0-F1.sp,2)}=${tx(R.pre1,2)}`},
    {t:'Incentivo e CPR', d:'$CPR=T+R\\,S(c-m)$', cap:`Quem paga ${nf(C*100,1)}% e vê o mercado a ${nf(SC[2].m*100,1)}% refinancia. O incentivo é <b>c − m</b>; a CPR sobe em curva de S: ${pc(SC[0].cp)} com o mercado a ${nf(SC[0].m*100,1)}%, ${pc(R.cp)} hoje e ${pc(SC[3].cp)} com o mercado a ${nf(SC[3].m*100,1)}%. A forma segue Schwartz e Torous e Richard e Roll; os coeficientes são ilustrativos.`,
      sym:[['T','rotatividade: 6% (mudança, venda, quitação)'],['R','teto do refinanciamento: 40%'],['S','logística do incentivo em p.p., k = 1,5 e centro em 2 p.p.']], ex:`CPR(${tx(SC[2].inc*100,1)}\\text{ p.p.})=6\\%+\\dfrac{40\\%}{1+e^{-1{,}5\\,(${tx(SC[2].inc*100,1)}-2)}}=${tx(SC[2].cp*100,1)}\\%`, ms:4800},
    {t:'Fluxo por cenário', d:'$B_t=B_{t-1}-sp_t-pre_t$', cap:`Cada juro de mercado dá uma CPR e um saldo. Com o mercado a ${nf(M0*100,1)}%, metade da carteira some em ${nf(R.half,0)} meses; com −200 pb, em ${nf(SC[2].half,0)}; com −400 pb, em ${nf(SC[3].half,0)}. Em cada mês, pré-pagamento = SMM × (saldo − amortização programada).`,
      sym:[['sp_t','amortização programada do mês t'],['pre_t','pré-pagamento do mês t = SMM(saldo − sp_t)']], ex:`pre_1=${tx(R.smm*100,3)}\\%\\times(${tx(B0,0)}-${tx(F1.sp,2)})=${tx(R.pre1,2)};\\ B_1=${tx(R.f[0].e,2)}`},
    {t:'Vida e duration', d:'$D=\\dfrac{\\sum t\\,VP(F_t)}{\\sum VP(F_t)}$', cap:`Pré-pagar encurta o ativo: a vida média cai de ${nf(R.wal,1)} para ${nf(SC[2].wal,1)} anos e a duration de Macaulay, de ${nf(R.dur,2)} para <b>${nf(SC[2].dur,2)} anos</b> com −200 pb. O passivo que financiava a carteira fica mais longo que o ativo, um descasamento que o gap do IRRBB não vê sem a opção.`,
      sym:[['F_t','fluxo do mês t (juros + amortização + pré-pagamento)'],['VP','valor presente ao juro de mercado']], ex:`D_{hoje}=${tx(R.dur,2)}\\text{ a};\\ D_{-200}=${tx(SC[2].dur,2)}\\text{ a};\\ D_{sem\\ pré}=${tx(NP.dur,2)}\\text{ a}`, ms:5200},
    {t:'Convexidade negativa', d:'$P(m)=\\dfrac{1}{B}\\sum\\dfrac{F_t}{(1+m/12)^t}$', cap:`O preço (VP ÷ saldo) está em ${pc(R.price)} hoje. Com −200 pb, subiria a ${pc(ST(-200).price)} se a CPR ficasse fixa, mas o pré-pagamento limita a <b>${pc(SC[2].price)}</b>: a opção do tomador custa ${nf(opt,0)} mi ao Banco. Com +200 pb a CPR cai e o preço, a ${pc(SC[0].price)}.`,
      sym:[['m','juro de mercado nominal a.a.'],['P','preço = VP ÷ saldo devedor']], ex:`P_{-200}=${tx(SC[2].price*100,1)}\\%\\ \\text{contra}\\ ${tx(ST(-200).price*100,1)}\\%\\ \\Rightarrow\\ ${tx(opt,1)}\\text{ mi}`, ms:5400}
  ],
  fm:[
    {n:0, tex:'PMT=\\dfrac{B\\,i}{1-(1+i)^{-n}},\\qquad i=\\dfrac{c}{12}', lbl:'parcela fixa do contrato (tabela Price)'},
    {n:1, tex:'SMM=1-(1-CPR)^{1/12}', lbl:'taxa mensal equivalente à CPR anual'},
    {n:2, tex:'CPR=T+\\dfrac{R}{1+e^{-k\\,(100\\,(c-m)-i_0)}}', lbl:'CPR pelo incentivo c − m (curva em S, ilustrativa)'},
    {n:3, tex:'pre_t=SMM\\,(B_{t-1}-sp_t)', lbl:'pré-pagamento do mês t sobre o saldo após a amortização'},
    {n:3, tex:'B_t=B_{t-1}-sp_t-pre_t', lbl:'saldo ao fim do mês t'},
    {n:4, tex:'D=\\dfrac{\\sum_t (t/12)\\,F_t/(1+m/12)^t}{\\sum_t F_t/(1+m/12)^t}', lbl:'duration de Macaulay do fluxo com pré-pagamento'},
    {n:5, tex:'P(m)=\\dfrac{1}{B_0}\\sum_t\\dfrac{F_t}{(1+m/12)^t}', lbl:'preço da carteira ao juro de mercado m'}
  ],
  charts:[
    {name:'CPR × incentivo', prov:'calc', note:`<b>Cálculo exato</b> do modelo ilustrativo do autor: CPR = 6% + 40% × curva em S do incentivo (c − m), com k = 1,5 por p.p. e centro em 2 p.p. Os coeficientes <b>não vêm dos artigos</b> de Schwartz e Torous nem de Richard e Roll: servem só para mostrar o formato. Os pontos são os quatro cenários de juro.`,
      fn: api => { const pts = []; for (let v = -2; v <= 6.01; v += .25) pts.push([v, cpr(v / 100) * 100]);
        return DL.C.lines({series:[{name:'CPR (%)', pts, col:DL.SER[0], w:2.4}], xmin:-2, xmax:6, ymin:0, ymax:50, xt:[-2,0,2,4,6], yt:[0,10,20,30,40,50], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'incentivo c − m (p.p.)', yl:'CPR',
          points:SC.map((s,i)=>({x:s.inc*100, y:s.cp*100, col:DL.SER[[1,2,4,5][i]], label:s.nm+': '+pc(s.cp), dx:i<2?8:-8, dy:i<2?14:-6}))})(api); }},
    {name:'Preço × juro', prov:'calc', note:`<b>Cálculo exato</b> do modelo ilustrativo: preço (VP do fluxo ÷ saldo) para o juro de mercado de 8,5% a 14,5%, com a CPR fixa em ${pc(R.cp)} e com a CPR reagindo ao incentivo. A diferença é a opção do tomador: ${nf(opt,0)} mi em −200 pb, e preço menor também com juro em alta (negative convexity).`,
      fn: api => { const ds = []; for (let d = -400; d <= 200; d += 50) ds.push(d);
        return DL.C.lines({series:[{name:'CPR fixa', pts:ds.map(d=>[d, ST(d).price*100]), col:DL.SER[0], w:2.2},{name:'CPR reage ao incentivo', pts:ds.map(d=>[d, run({m:M0+d/1e4}).price*100]), col:DL.SER[4], w:2.4},{name:'par', pts:[[-400,100],[200,100]], col:'#8a96a3', dash:[5,4], w:1.3}],
          xmin:-400, xmax:200, ymin:90, ymax:118, xt:[-400,-300,-200,-100,0,100,200], yt:[90,100,110], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'variação do juro de mercado (pb)', yl:'preço (% do saldo)',
          points:[{x:0, y:R.price*100, col:DL.SER[3], label:'hoje '+pc(R.price), dx:8, dy:-10},{x:-200, y:SC[2].price*100, col:DL.SER[4], label:pc(SC[2].price), dx:8, dy:14}]})(api); }}
  ],
  cards:{
    oque:'Estima quanto do saldo de uma carteira de crédito o tomador paga antes do prazo. A CPR (anual) e a SMM (mensal) dependem do incentivo de refinanciamento: quanto mais o juro de mercado fica abaixo da taxa do contrato, mais rápido a carteira se liquida.',
    intuicao:'Quem toma crédito a 13% com o mercado a 10,5% quita ou troca de banco. O Banco recebe o dinheiro de volta quando só reaplica mais barato: o ativo encurta com juro em queda.',
    quando:'Em ALM, para projetar o fluxo comportamental de crédito imobiliário e consignado antes do gap, da duration e do NII/EVE; também para precificar a opção do tomador e decidir quanto de captação longa casar com a carteira.',
    limite:'O exemplo usa uma curva em S simples, sem sazonalidade, maturação, burnout nem mobilidade do tomador, e seus coeficientes são ilustrativos, não estimados nem tirados dos artigos de 1989. Taxa de mercado única e plana, sem risco de crédito, sem multas ou tarifas de quitação.',
    custo:'Moderado: a conta é uma tabela de fluxo mês a mês. O custo real está em estimar a curva de CPR com o histórico da própria carteira (por safra, taxa e prazo) e em recalibrá-la quando muda o comportamento dos tomadores.'
  },
  refs:[
    {k:'paper', t:'Schwartz, E. S.; Torous, W. N. (1989). Prepayment and the Valuation of Mortgage-Backed Securities. Journal of Finance, 44(2), 375–392. https://doi.org/10.1111/j.1540-6261.1989.tb05062.x'},
    {k:'paper', t:'Richard, S. F.; Roll, R. (1989). Prepayments on Fixed-Rate Mortgage-Backed Securities. Journal of Portfolio Management, 15(3), 73–82.'}
  ],
  books:[['bessis','Opções embutidas e risco de taxa no balanço do banco'],['choudhry','Fluxo comportamental e gestão de ativos e passivos']]
});
})();
