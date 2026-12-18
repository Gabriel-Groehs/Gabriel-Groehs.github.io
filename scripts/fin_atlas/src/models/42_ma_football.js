/* Football field — Rosenbaum & Pearl (2020); Koller et al. (2020). Faixas de valor por método e a ponta baixa que o comitê de crédito usa.
   Exemplo: Alvo S.A., EBITDA 100, oferta de EV 790 (7,9×); dívida da aquisição 500 (sênior 350 do Banco + sub 150).
   Pares e transações são SINTÉTICOS. Todas as contas saem de run(): diagrama, fórmulas, legendas e gráficos usam os mesmos números. */
(function(){
/* ---------- modelo de cálculo (R$ milhões) ---------- */
const P = {E0:100, peers:[6.4,6.9,7.3,7.7,8.1,8.6], deals:[7.5,7.8,8.2,8.7,9.1], f1:56, gr:.06, w:.11, g:.03, wLo:.115, gLo:.025, wHi:.105, gHi:.035,
  gE:.06, mOut:8, D0:500, S0:350, D5:300, irrHi:.25, irrLo:.20, price:790, cov:.75, shock:.10};
const quant = (a,q)=>{ const s = a.slice().sort((x,y)=>x-y), p = q*(s.length-1), i = Math.floor(p); return i+1<s.length ? s[i]+(p-i)*(s[i+1]-s[i]) : s[i]; };
function dcf(w,g,o){
  o = o||P; const f = [0,1,2,3,4].map(i=>o.f1*Math.pow(1+o.gr,i));
  const pv = f.reduce((a,x,i)=>a+x/Math.pow(1+w,i+1),0), tv = f[4]*(1+g)/(w-g)/Math.pow(1+w,5);
  return {ev:pv+tv, tvs:tv/(pv+tv), f};
}
function run(){
  const q1c = quant(P.peers,.25), q3c = quant(P.peers,.75), q1t = quant(P.deals,.25), q3t = quant(P.deals,.75);
  const dMid = dcf(P.w,P.g), dLo = dcf(P.wLo,P.gLo), dHi = dcf(P.wHi,P.gHi);
  const E5 = P.E0*Math.pow(1+P.gE,5), EV5 = P.mOut*E5, Eq5 = EV5-P.D5;
  const lbo = r=>Eq5/Math.pow(1+r,5)+P.D0, lLo = lbo(P.irrHi), lHi = lbo(P.irrLo), lMid = lbo((P.irrHi+P.irrLo)/2);
  const M = [
    {nm:'Comparáveis', lo:q1c*P.E0, hi:q3c*P.E0, mid:quant(P.peers,.5)*P.E0},
    {nm:'Transações', lo:q1t*P.E0, hi:q3t*P.E0, mid:quant(P.deals,.5)*P.E0},
    {nm:'DCF', lo:dLo.ev, hi:dHi.ev, mid:dMid.ev},
    {nm:'LBO 20–25%', lo:lLo, hi:lHi, mid:lMid}];
  const zlo = Math.max(...M.map(m=>m.lo)), zhi = Math.min(...M.map(m=>m.hi));
  const vlow = Math.min(...M.map(m=>m.lo)), ref = M.reduce((a,m)=>a+m.mid,0)/M.length;
  const lowM = M.find(m=>m.lo===vlow);
  const rows = [{nm:'oferta (EV '+P.price+')', v:P.price}, {nm:'ponto médio das 4 faixas', v:ref}, {nm:'ponta baixa ('+lowM.nm+')', v:vlow}, {nm:'ponta baixa −10%', v:vlow*(1-P.shock)}]
    .map(r=>Object.assign(r,{ltvS:P.S0/r.v, ltvT:P.D0/r.v, cob:r.v/P.D0, br:P.D0/r.v>P.cov}));
  return {q1c,q3c,q1t,q3t,dMid,dLo,dHi,E5,EV5,Eq5,lLo,lHi,lMid,M,zlo,zhi,vlow,ref,lowM,rows,eLo:Eq5/Math.pow(1+P.irrHi,5),eHi:Eq5/Math.pow(1+P.irrLo,5)};
}
const R = run();
const nf = (v,d=1)=>{ const a = Math.abs(v).toFixed(d), p = a.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g,'.'); return (v<0?'−':'')+p[0]+(p[1]?','+p[1]:''); };
const tx = (v,d=1)=>nf(v,d).replace(',','{,}').replace(/\./g,'\\,').replace('−','-');
const pc = (v,d=1)=>nf(v*100,d)+'%', tp = (v,d=1)=>tx(v*100,d)+'\\%';
const HUE = ['#2f6db5','#d9822b','#13917f','#8a5cc7','#c2416b','#2a8bb0','#9a7420','#4b55b8'];
const RW = R.rows, W_LOW = RW[2], W_SH = RW[3];

DL.model({
  id:'football', name:'Football field', full:'Football field: faixas de valor por método e a ponta baixa que o crédito usa', year:2020,
  authors:'Joshua Rosenbaum & Joshua Pearl', venue:'Investment Banking: Valuation, LBOs, M&A, and IPOs (Wiley)',
  fam:'ma', tipo:'val', apps:['credito','transacao'],
  summary:`Comparáveis, transações, DCF e LBO dão quatro faixas de valor da Alvo S.A. A oferta de R$ ${nf(P.price)} mi cai na zona comum; o comitê de crédito mede a cobertura da dívida pela ponta baixa (R$ ${nf(R.vlow)} mi).`,
  diaTitle:'4 métodos → 4 faixas de EV → eixo único com a oferta → ponta baixa e LTV',
  vb:'0 0 960 600',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (x,y,t,n,o)=>D.txt(x,y,t,Object.assign({c:'tm',a:'middle',s:n,n,hot:[n],size:10.5},o||{}));
    const L = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'start'},o||{}));
    const Rr = (x,y,t,n,o)=>T(x,y,t,n,Object.assign({a:'end'},o||{}));
    const rc = (x,y,w,h,n,fill,op,hot)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill||HUE[n]}" fill-opacity="${op||.8}" ${D.dat({s:n,n,hot:hot||[n]})}/>`;
    const ln = (x1,y1,x2,y2,n,dash,col)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col||'#9aa7b5'}"${dash?` stroke-dasharray="${dash}"`:''} ${D.dat({s:n,n,hot:[]})}/>`;
    const x2 = v=>nf(v,2)+'×';
    let g = '';
    /* ---------- dot plots (comparáveis e transações) ---------- */
    const dotplot = (x0,n,vals,vmin,sc,q1,q3,ttl)=>{
      let o = L(x0+16,56,ttl,n,{c:'t2'});
      const px = v=>x0+22+(v-vmin)*sc, ay = 108;
      o += rc(px(q1),ay-14,px(q3)-px(q1),28,n,HUE[n],.18);
      o += ln(x0+14,ay,x0+272,ay,n);
      for (let v=Math.ceil(vmin); v<=vmin+(250/sc); v++) o += ln(px(v),ay,px(v),ay+4,n) + T(px(v),ay+17,v+'×',n,{c:'t2',size:10});
      vals.forEach(v=>{ o += `<circle cx="${px(v).toFixed(1)}" cy="${ay}" r="5" fill="${HUE[n]}" fill-opacity=".9" stroke="#fff" stroke-width="1.2" ${D.dat({s:n,n,hot:[n]})}/>`; });
      o += T(px(q1),ay-22,'Q1 '+x2(q1),n,{c:'tmb',size:10}) + T(px(q3)+6,ay-22,'Q3 '+x2(q3),n,{c:'tmb',size:10});
      return o;
    };
    /* 1. comparáveis */
    g += D.plate({x:18,y:18,w:300,h:196,label:'COMPARÁVEIS · EV/EBITDA',tw:196,s:0,n:0,hot:[0]});
    g += dotplot(18,0,P.peers,6,80,R.q1c,R.q3c,'6 pares listados (sim.) · faixa Q1–Q3');
    g += D.box({x:34,y:146,w:126,h:44,t:'EV '+nf(R.M[0].lo),sub:'100 × '+x2(R.q1c),s:0,n:0,badge:false,fs:13,fs2:10});
    g += D.box({x:176,y:146,w:126,h:44,t:'EV '+nf(R.M[0].hi),sub:'100 × '+x2(R.q3c),s:0,n:0,badge:false,c:'soft',fs:13,fs2:10});
    g += T(168,206,'sem prêmio de controle',0,{c:'t2',size:10});
    g += D.edge([[318,116],[330,116]],{s:1,n:1,flow:false});
    g += B(18,18,0);
    /* 2. transações */
    g += D.plate({x:330,y:18,w:300,h:196,label:'TRANSAÇÕES PRECEDENTES',tw:196,s:1,n:1,hot:[1]});
    g += dotplot(330,1,P.deals,7,100,R.q1t,R.q3t,'5 aquisições do setor (sim.) · faixa Q1–Q3');
    g += D.box({x:346,y:146,w:126,h:44,t:'EV '+nf(R.M[1].lo),sub:'100 × '+x2(R.q1t),s:1,n:1,badge:false,fs:13,fs2:10});
    g += D.box({x:488,y:146,w:126,h:44,t:'EV '+nf(R.M[1].hi),sub:'100 × '+x2(R.q3t),s:1,n:1,badge:false,c:'soft',fs:13,fs2:10});
    g += T(480,206,'inclui prêmio de controle e sinergias',1,{c:'t2',size:10});
    g += D.edge([[630,116],[644,116]],{s:2,n:2,flow:false});
    g += B(330,18,1);
    /* 3. DCF */
    g += D.plate({x:644,y:18,w:300,h:196,label:'DCF · EV POR WACC × g',tw:176,s:2,n:2,hot:[2]});
    g += L(660,54,'FCFF '+nf(P.f1,1)+' → '+nf(R.dMid.f[4],1)+' (5 anos, +6% a.a.) + perpetuidade',2,{c:'t2',size:10});
    const WS = [P.wHi,P.w,P.wLo], GS = [P.gLo,P.g,P.gHi], gx = 722, gy = 84, cw = 66, ch = 28;
    GS.forEach((gv,j)=>{ g += T(gx+j*cw+cw/2,gy-8,'g '+pc(gv),2,{c:'tmb',size:10}); });
    WS.forEach((wv,i)=>{ g += Rr(gx-8,gy+i*ch+ch/2+4,'WACC '+pc(wv),2,{c:'tmb',size:10});
      GS.forEach((gv,j)=>{ const v = dcf(wv,gv).ev, lo = (wv===P.wLo&&gv===P.gLo), hi = (wv===P.wHi&&gv===P.gHi), mi = (wv===P.w&&gv===P.g);
        g += `<rect x="${gx+j*cw+1}" y="${gy+i*ch+1}" width="${cw-2}" height="${ch-2}" rx="2" fill="${HUE[2]}" fill-opacity="${lo||hi?.34:mi?.2:.08}" ${lo||hi?`stroke="${HUE[2]}" stroke-width="1.4" `:''}${D.dat({s:2,n:2,hot:[2]})}/>`;
        g += T(gx+j*cw+cw/2,gy+i*ch+ch/2+4,nf(v,1),2,{c:lo||hi||mi?'tmb':'tm',size:10.5}); }); });
    g += L(660,gy+3*ch+20,'faixa = cantos destacados: '+nf(R.dLo.ev,1)+' a '+nf(R.dHi.ev,1),2,{c:'t2',size:10});
    g += L(660,gy+3*ch+35,'valor terminal ≈ '+pc(R.dMid.tvs,0)+' do EV (WACC 11%, g 3%)',2,{c:'t2',size:10});
    g += D.edge([[794,214],[794,234]],{s:4,n:4});
    g += B(644,18,2);
    /* 4. LBO */
    g += D.plate({x:18,y:234,w:300,h:196,label:'LBO · QUANTO O SPONSOR PAGA',tw:218,s:3,n:3,hot:[3]});
    [['EBITDA ano 5 = 100 × 1,06^5',nf(R.E5,1)],['EV de saída = 8,0 × EBITDA',nf(R.EV5,1)],['− dívida no ano 5',nf(P.D5,1)],['= equity na saída',nf(R.Eq5,1)]].forEach(([a,b],i)=>{
      g += L(34,266+i*19,a,3,{c:i==3?'t1':'t2'}) + Rr(302,266+i*19,b,3,{c:i==3?'tmb':'tm'}); });
    g += ln(34,330,302,330,3);
    g += D.box({x:34,y:342,w:128,h:50,t:'EV '+nf(R.lLo,1),sub:'TIR 25% · E₀ '+nf(R.eLo,1),s:3,n:3,badge:false,fs:13,fs2:10});
    g += D.box({x:174,y:342,w:128,h:50,t:'EV '+nf(R.lHi,1),sub:'TIR 20% · E₀ '+nf(R.eHi,1),s:3,n:3,badge:false,c:'soft',fs:13,fs2:10});
    g += T(168,412,'EV = E₀ + dívida de entrada '+nf(P.D0,1),3,{c:'t2',size:10});
    g += D.edge([[318,330],[330,330]],{s:4,n:4,flow:false});
    g += B(18,234,3);
    /* 5. football field */
    g += D.plate({x:330,y:234,w:614,h:196,label:'FOOTBALL FIELD · EV R$ MI',tw:200,s:4,n:4,hot:[4]});
    const ax0 = 450, sc = 1.6, fx = v=>ax0+(v-650)*sc, ry = [282,312,342,372], ay = 394;
    g += ln(ax0,ay,ax0+480,ay,4);
    [650,700,750,800,850,900,950].forEach(v=>{ g += ln(fx(v),ay,fx(v),ay+4,4) + (v%100===50?T(fx(v),ay+16,String(v),4,{c:'t2',size:10}):''); });
    g += rc(fx(R.zlo),268,fx(R.zhi)-fx(R.zlo),ay-268,4,'#d9b24c',.22,[4]);
    R.M.forEach((m,i)=>{ const hc = [0,1,2,3][i];
      g += L(346,ry[i]+4,m.nm,4,{c:'t1',size:11});
      g += rc(fx(m.lo),ry[i]-9,fx(m.hi)-fx(m.lo),18,hc,HUE[hc],.78,[4]);
      g += Rr(fx(m.lo)-5,ry[i]+4,nf(m.lo,1),4,{c:'tm',size:10}) + L(fx(m.hi)+5,ry[i]+4,nf(m.hi,1),4,{c:'tm',size:10});
      g += `<circle cx="${fx(m.mid).toFixed(1)}" cy="${ry[i]}" r="3.4" fill="#fff" ${D.dat({s:4,n:4,hot:[4]})}/>`; });
    g += ln(fx(P.price),262,fx(P.price),ay,4,'4 3','#b0413e');
    g += L(fx(P.price)+5,262,'oferta '+nf(P.price,1)+' (7,9×)',4,{c:'tmb',size:10});
    g += L(346,262,'zona comum '+nf(R.zlo,0)+'–'+nf(R.zhi,0),4,{c:'t2',size:10});
    g += ln(fx(R.vlow),ay-4,fx(R.vlow),ay+26,5,'2 2','#b0413e');
    g += L(fx(R.vlow)+5,ay+30,'ponta baixa '+nf(R.vlow,1)+' · '+R.lowM.nm,5,{c:'tmb',size:10});
    g += D.edge([[480,430],[480,446]],{s:5,n:5});
    g += B(330,234,4);
    /* 6. ponta baixa e LTV */
    g += D.plate({x:18,y:446,w:612,h:144,label:'PONTA BAIXA · COBERTURA DA DÍVIDA',tw:260,s:5,n:5,hot:[5]});
    const cx = [34,236,334,430,536], hd = ['valor de referência','EV','LTV sênior','LTV total','cobertura'];
    hd.forEach((h,i)=>{ g += T(cx[i],474,h,5,{c:'tmb',a:i?'middle':'start'}); });
    g += ln(30,481,614,481,5);
    RW.forEach((r,i)=>{ const y = 500+i*19, hl = i===2;
      if (hl) g += rc(28,y-13,590,18,5,'#d9b24c',.2,[5]);
      if (r.br) g += rc(28,y-13,590,18,5,HUE[4],.14,[5]);
      const c = (hl||r.br)?'tmb':'t2';
      g += L(cx[0],y,r.nm,5,{c}) + T(cx[1],y,nf(r.v,1),5,{c}) + T(cx[2],y,pc(r.ltvS),5,{c}) + T(cx[3],y,pc(r.ltvT),5,{c:r.br?'tmb':c}) + T(cx[4],y,nf(r.cob,2)+'×',5,{c});
      if (r.br) g += L(572,y,'rompe',5,{c:'tmb',size:10}); });
    g += L(34,583,'covenant: LTV total ≤ '+pc(P.cov,0)+' · sênior do Banco '+nf(P.S0,1)+' (3,5×) · dívida total '+nf(P.D0,1)+' (5,0×)',5,{c:'t2',size:10});
    g += B(18,446,5);
    /* legenda */
    g += D.plate({x:644,y:446,w:300,h:144,label:'LEGENDA',tw:70,s:0,n:0,hot:[]});
    g += rc(660,470,28,12,0,'#9aa7b5',.75,[]) + L(696,480,'faixa do método (Q1–Q3 ou cantos)',0,{c:'t2'});
    g += `<circle cx="674" cy="500" r="3.6" fill="#fff" stroke="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>` + L(696,504,'ponto médio do método',0,{c:'t2'});
    g += rc(660,514,28,10,4,'#d9b24c',.3,[]) + L(696,523,'zona comum a todas as faixas',0,{c:'t2'});
    g += `<line x1="660" y1="540" x2="688" y2="540" stroke="#b0413e" stroke-dasharray="4 3" ${D.dat({s:0,n:0,hot:[]})}/>` + L(696,544,'oferta e ponta baixa',0,{c:'t2'});
    g += L(660,566,'Pares e transações sintéticos; EV em R$ milhões.',0,{c:'t2',size:10});
    g += L(660,580,'Alvo S.A. e Banco fictícios.',0,{c:'t2',size:10});
    return g;
  },
  steps:[
    {t:'Comparáveis', d:'$EV=m\\cdot EBITDA$', cap:`A Alvo S.A. tem <b>EBITDA de R$ 100 mi</b>. Seis pares listados (dados sintéticos) negociam entre ${nf(Math.min(...P.peers),1)}× e ${nf(Math.max(...P.peers),1)}× o EBITDA. No intervalo interquartil, ${nf(R.q1c,2)}× a ${nf(R.q3c,2)}×, o <b>EV por comparáveis</b> fica entre R$ ${nf(R.M[0].lo,1)} e ${nf(R.M[0].hi,1)} mi. Reflete empresas parecidas, sem prêmio de controle.`,
      sym:[['m','múltiplo EV/EBITDA dos pares'],['Q_1,\\;Q_3','primeiro e terceiro quartis da amostra'],['EBITDA','R$ 100 mi, últimos 12 meses']], ex:`EV=100\\times${tx(R.q1c,2)}=${tx(R.M[0].lo,1)};\\;100\\times${tx(R.q3c,2)}=${tx(R.M[0].hi,1)}`},
    {t:'Transações', d:'$EV=m_{tr}\\cdot EBITDA$', cap:`Cinco aquisições recentes do setor (sintéticas) pagaram de ${nf(Math.min(...P.deals),1)}× a ${nf(Math.max(...P.deals),1)}× o EBITDA. No intervalo interquartil, ${nf(R.q1t,2)}× a ${nf(R.q3t,2)}×, o EV é de <b>R$ ${nf(R.M[1].lo,1)} a ${nf(R.M[1].hi,1)} mi</b>. A faixa fica acima da de comparáveis porque o preço pago por controle embute <b>prêmio de controle</b> e sinergias.`,
      sym:[['m_{tr}','múltiplo pago em transações comparáveis'],['\\text{prêmio}','ágio pago pelo controle e pelas sinergias']], ex:`EV=100\\times${tx(R.q1t,2)}=${tx(R.M[1].lo,1)};\\;100\\times${tx(R.q3t,2)}=${tx(R.M[1].hi,1)}`},
    {t:'DCF', d:'$EV=\\sum\\dfrac{FCFF_t}{(1+w)^t}+VT$', cap:`O FCFF é de R$ ${nf(P.f1,1)} mi no ano 1 e cresce 6% a.a. por cinco anos; depois, perpetuidade a g. Com WACC de ${pc(P.w)} e g de ${pc(P.g)}, o <b>EV é R$ ${nf(R.dMid.ev,1)} mi</b>. Variando WACC (${pc(P.wHi)} a ${pc(P.wLo)}) e g (${pc(P.gLo)} a ${pc(P.gHi)}), a faixa vai de ${nf(R.dLo.ev,1)} a ${nf(R.dHi.ev,1)}. O valor terminal pesa ${pc(R.dMid.tvs,0)} do EV, por isso a faixa é larga.`,
      sym:[['FCFF_t','fluxo de caixa livre da firma'],['w','WACC, custo médio ponderado de capital'],['g','crescimento na perpetuidade'],['VT','valor terminal de Gordon']], ex:`EV=${tx(R.dMid.ev,1)}\\;(w=11\\%,\\,g=3\\%);\\quad [${tx(R.dLo.ev,1)};\\,${tx(R.dHi.ev,1)}]`},
    {t:'LBO: capacidade', d:'$EV=\\dfrac{E_5}{(1+r)^5}+D_0$', cap:`Quanto um fundo pagaria? Vende no ano 5 a 8,0× o EBITDA de ${nf(R.E5,1)} (EV ${nf(R.EV5,1)}), quita a dívida de ${nf(P.D5,1)} e fica com <b>equity de ${nf(R.Eq5,1)}</b>. Para TIR de 25% e de 20% a.a., o equity de entrada é ${nf(R.eLo,1)} a ${nf(R.eHi,1)}; somando a dívida de ${nf(P.D0,1)} (5,0×), o <b>EV máximo</b> é R$ ${nf(R.lLo,1)} a ${nf(R.lHi,1)} mi.`,
      sym:[['E_5','equity do sponsor na saída'],['r','TIR exigida pelo sponsor'],['D_0','dívida de entrada (sênior + sub)']], ex:`\\dfrac{${tx(R.Eq5,1)}}{1{,}25^5}+500=${tx(R.lLo,1)};\\;\\dfrac{${tx(R.Eq5,1)}}{1{,}20^5}+500=${tx(R.lHi,1)}`, ms:5000},
    {t:'Football field', d:'$[\\max L_i,\\;\\min H_i]$', cap:`As quatro faixas vão ao mesmo eixo. A <b>zona comum</b> a todas vai de R$ ${nf(R.zlo,0)} a ${nf(R.zhi,0)} mi, e a oferta de <b>R$ ${nf(P.price,1)} mi (7,9×)</b> cai nela. Fica acima do ponto médio de comparáveis (${nf(R.M[0].mid,0)}) e abaixo do de transações (${nf(R.M[1].mid,1)}), compatível com um prêmio de controle moderado. O ponto médio das quatro faixas é ${nf(R.ref,1)}.`,
      sym:[['L_i,\\;H_i','limites inferior e superior da faixa do método i'],['\\text{zona comum}','interseção de todas as faixas']], ex:`[\\max(${tx(R.M[0].lo,0)},${tx(R.M[1].lo,0)},\\ldots);\\;\\min(${tx(R.M[0].hi,0)},\\ldots)]=[${tx(R.zlo,0)};\\,${tx(R.zhi,0)}]`},
    {t:'Ponta baixa e LTV', d:'$LTV=D/V_{baixo}$', cap:`O comitê de crédito não mede cobertura pelo preço, e sim pela <b>ponta baixa</b>: R$ ${nf(R.vlow,1)} mi (${R.lowM.nm}). A dívida total de R$ ${nf(P.D0,1)} mi tem LTV de <b>${pc(W_LOW.ltvT)}</b> nela, contra ${pc(RW[0].ltvT)} na oferta; o sênior do Banco (${nf(P.S0,1)}), ${pc(W_LOW.ltvS)}. Se a ponta baixa cair mais 10%, o LTV total vai a <b>${pc(W_SH.ltvT)}</b>, acima do covenant de ${pc(P.cov,0)}.`,
      sym:[['V_{baixo}','menor limite inferior entre as faixas'],['D','dívida da aquisição (sênior + sub)'],['LTV','dívida / valor de cobertura']], ex:`\\dfrac{500}{${tx(R.vlow,1)}}=${tp(W_LOW.ltvT)};\\;\\dfrac{500}{${tx(W_SH.v,1)}}=${tp(W_SH.ltvT)}>75\\%`, ms:5400}
  ],
  fm:[
    {n:0, tex:'EV^{cmp}=m\\cdot EBITDA,\\qquad m\\in[Q_1,\\,Q_3]', lbl:'EV por múltiplos de comparáveis'},
    {n:1, tex:'EV^{tr}=m_{tr}\\cdot EBITDA', lbl:'EV por múltiplos de transações: inclui o prêmio de controle'},
    {n:2, tex:'EV^{DCF}=\\sum_{t=1}^{5}\\dfrac{FCFF_t}{(1+w)^t}+\\dfrac{FCFF_5\\,(1+g)}{(w-g)\\,(1+w)^5}', lbl:'fluxos explícitos mais valor terminal de Gordon'},
    {n:3, tex:'E_5=m_s\\cdot EBITDA_5-D_5', lbl:'equity do sponsor na saída'},
    {n:3, tex:'EV^{LBO}=\\dfrac{E_5}{(1+r)^5}+D_0', lbl:'capacidade de pagar para a TIR exigida r'},
    {n:4, tex:'[\\max_i L_i,\\;\\min_i H_i]', lbl:'zona comum às faixas dos métodos'},
    {n:5, tex:'V_{baixo}=\\min_i L_i', lbl:'valor de cobertura do comitê de crédito'},
    {n:5, tex:'LTV=\\dfrac{D}{V_{baixo}}\\le\\kappa,\\qquad \\text{cobertura}=\\dfrac{V_{baixo}}{D}', lbl:'LTV contra o covenant κ (75%)'}
  ],
  charts:[
    {name:'DCF: WACC × g', prov:'calc', note:`<b>Cálculo exato</b> do EV por DCF (R$ mi) para o exemplo da Alvo S.A.: FCFF de ${nf(P.f1,1)} no ano 1, +6% a.a. por cinco anos, valor terminal de Gordon. Linhas: WACC de 10,0% a 12,0%; colunas: g de 2,0% a 4,0%. O centro do exemplo (11,0%; 3,0%) vale ${nf(R.dMid.ev,1)}. Uma variação de 1 p.p. no WACC move o EV mais de 10%: por isso o DCF desenha a faixa mais larga do football field e a ponta baixa costuma vir dele. A cor mais forte indica EV maior.`,
      fn: api => {
        const ws = [.10,.105,.11,.115,.12], gs = [.02,.025,.03,.035,.04];
        return DL.C.heat({rows:ws.map(w=>'WACC '+pc(w)), cols:gs.map(g=>'g '+pc(g)), vals:ws.map(w=>gs.map(g=>dcf(w,g).ev)), fmt:v=>nf(v,0), nums:true, vl:'EV (R$ mi)', col:DL.SER[2]})(api);
      }},
    {name:'LTV × valor de cobertura', prov:'calc', note:`<b>Cálculo exato</b>: LTV = dívida / valor, para a dívida total (${nf(P.D0,0)}) e o sênior do Banco (${nf(P.S0,0)}), com o valor de cobertura de R$ 550 a 900 mi. A linha tracejada é o covenant de LTV total de ${pc(P.cov,0)}: o valor mínimo aceito é ${nf(P.D0/P.cov,1)}. A ponta baixa (${nf(R.vlow,1)}) cumpre o covenant com ${pc(W_LOW.ltvT)}; a −10% (${nf(W_SH.v,1)}) já não cumpre. Mesmo no pior ponto o sênior fica em ${pc(W_SH.ltvS)} do valor.`,
      fn: api => {
        const xs = []; for (let v=550; v<=900.01; v+=25) xs.push(v);
        return DL.C.lines({series:[{name:'LTV total (dívida 500)', pts:xs.map(v=>[v,P.D0/v*100]), col:DL.SER[0]}, {name:'LTV sênior (Banco, 350)', pts:xs.map(v=>[v,P.S0/v*100]), col:DL.SER[1]}, {name:'covenant 75%', pts:[[550,P.cov*100],[900,P.cov*100]], col:'#8a96a3', dash:[5,4]}],
          xmin:550, xmax:900, ymin:30, ymax:95, xt:[550,600,650,700,750,800,850,900], yt:[30,50,70,90], xf:v=>nf(v,0), yf:v=>nf(v,0)+'%', tf:v=>nf(v,1)+'%', xl:'valor de cobertura (EV, R$ mi)', yl:'dívida / valor',
          marks:[{x:Math.round(R.vlow), label:'ponta baixa'}], points:[{x:R.vlow, y:W_LOW.ltvT*100, col:DL.SER[0], label:pc(W_LOW.ltvT), dx:8, dy:-8}]})(api);
      }}
  ],
  cards:{
    oque:'Gráfico de barras flutuantes que põe no mesmo eixo as faixas de valor de cada método (comparáveis, transações, DCF, LBO) e marca onde está o preço. Mostra de uma vez onde os métodos concordam e onde divergem.',
    intuicao:'Quatro réguas medem a mesma empresa e nenhuma é exata. Onde as faixas se cruzam o preço é defensável; para o crédito, a régua que importa é a de baixo.',
    quando:'Fusões e aquisições, fairness opinions e crédito de aquisição: comparar métodos, defender o preço diante do conselho e escolher a ponta baixa para medir a cobertura da dívida e o LTV.',
    limite:'Cada faixa depende de escolhas: seleção de pares e transações (aqui sintéticos), taxas do DCF, TIR do sponsor. Faixas amplas dão pouca informação, e um eixo comum não torna os métodos independentes. O LBO simplificado usa dívida de saída fixa e não modela covenants.',
    custo:'Esforço alto em dados (pares, transações, projeções) e médio em cálculo: cada barra é um modelo. A montagem do gráfico é rápida; o trabalho está em justificar premissas e atualizar o campo a cada nova informação.'
  },
  refs:[
    {k:'read', t:'Rosenbaum, J.; Pearl, J. (2020). Investment Banking: Valuation, LBOs, M&A, and IPOs (3rd ed.). Wiley.'},
    {k:'read', t:'Koller, T.; Goedhart, M.; Wessels, D. (2020). Valuation: Measuring and Managing the Value of Companies (7th ed.). Wiley.'}
  ],
  books:[['rosenbaum','Football field: comparáveis, transações precedentes, DCF e LBO como faixas de valor'],['koller','DCF, WACC, valor terminal e a reconciliação entre métodos'],['damodaran','Múltiplos e comparáveis: escolha de pares e ajustes de valor relativo']]
});
})();
