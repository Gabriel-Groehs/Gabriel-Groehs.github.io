/* Ponte preço × volume × mix — Shank & Churchill (1977), "Variance Analysis: A Management-Oriented Approach", The Accounting Review.
   Exemplo bancário (cooperativa): orçado × realizado da carteira de crédito de um ano, 4 produtos, saldos médios em R$ mi e spreads em % a.a.
   PD e LGD iguais no orçado e no realizado (a pior qualidade vem do MIX, não de piora de PD): PDD = saldo × PD × LGD.
   Contas conferidas em Python: 74,00 + 7,40 + 13,00 − 3,96 = 90,44; PDD 24,00 → 41,84; margem após risco 50,00 → 48,60. */
(function(){
const P = [
  {n:'Consignado',        bo:400, br:380, so:6.0,  sr:5.8,  pd:2.0,  lgd:40},
  {n:'Cartão de crédito', bo:100, br:220, so:18.0, sr:17.0, pd:20.0, lgd:75},
  {n:'Giro PJ',           bo:300, br:300, so:8.0,  sr:7.8,  pd:3.0,  lgd:45},
  {n:'Crédito rural',     bo:200, br:200, so:4.0,  sr:3.8,  pd:2.5,  lgd:35}
];
const tO = P.reduce((a,p)=>a+p.bo,0), tR = P.reduce((a,p)=>a+p.br,0);
const nO = P.reduce((a,p)=>a+p.bo*p.so/100,0), nR = P.reduce((a,p)=>a+p.br*p.sr/100,0);
const sbar = nO/tO*100;
const vol = (tR-tO)*sbar/100;
const mix = tR*P.reduce((a,p)=>a+(p.br/tR-p.bo/tO)*p.so,0)/100;
const rate = P.reduce((a,p)=>a+p.br*(p.sr-p.so)/100,0);
const pO = P.map(p=>p.bo*p.pd*p.lgd/1e4), pR = P.map(p=>p.br*p.pd*p.lgd/1e4);
const pddO = pO.reduce((a,b)=>a+b,0), pddR = pR.reduce((a,b)=>a+b,0), dPdd = pddR-pddO;
const mO = nO-pddO, mR = nR-pddR;
const f = (v,d=2)=>v.toFixed(d).replace('.',','), sg = (v,d=2)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const dMix = P.reduce((a,p)=>a+(p.br/tR-p.bo/tO)*p.so,0);

DL.model({
  id:'pvm', name:'Ponte preço × volume × mix', full:'Análise de variações da margem financeira: volume, mix, taxa e custo de crédito', year:1977,
  authors:'John K. Shank & Neil C. Churchill', venue:'The Accounting Review',
  fam:'fpa', tipo:'plan', apps:['banco'],
  summary:'Separa orçado × realizado da margem em volume, mix e taxa, com soma exata, e soma o custo de crédito (PD × LGD × saldo): crescer em mix mais arriscado vence na margem bruta e perde depois das provisões.',
  diaTitle:'carteira de 4 produtos · orçado × realizado · ponte da margem após risco',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const K = .36, B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    let g = '';
    /* ---------- placa A: a carteira ---------- */
    g += D.plate({x:18,y:30,w:540,h:272,label:'CARTEIRA DE CRÉDITO · ORÇADO × REALIZADO',tw:330,s:0,n:0});
    g += D.txt(34,60,'Produto',{c:'tm',a:'start',s:0,n:0,size:10.5});
    g += D.txt(142,60,'saldo médio, R$ mi',{c:'tm',a:'start',s:0,n:0,size:10.5});
    g += D.txt(296,60,'saldo · peso',{c:'tm',a:'start',s:0,n:0,size:10.5});
    g += D.txt(384,60,'spread % a.a.',{c:'tm',a:'start',s:0,n:0,size:10.5});
    g += D.txt(462,60,'PD · LGD',{c:'tm',a:'start',s:0,n:0,size:10.5});
    P.forEach((p,i)=>{
      const y = 72+i*40;
      g += D.txt(34,y+20,p.n,{c:'t1',a:'start',s:0,n:0,size:11.5});
      g += `<rect class="gr" x="142" y="${y+4}" width="${p.bo*K}" height="12" rx="2" fill="#9aa7b5" fill-opacity=".8" ${D.dat({s:0,n:0,hot:[0]})}/>`;
      g += `<rect class="gr" x="142" y="${y+18}" width="${p.br*K}" height="12" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:0,n:1,hot:[1,2]})}/>`;
      g += D.txt(296,y+15,`${p.bo} → ${p.br}`,{c:'tm',a:'start',s:0,n:1,hot:[1],size:10.5});
      g += D.txt(296,y+29,`${f(p.bo/tO*100,1)} → ${f(p.br/tR*100,1)} %`,{c:'tm',a:'start',s:0,n:2,hot:[2],size:10.5});
      g += D.txt(384,y+20,`${f(p.so,1)} → ${f(p.sr,1)}`,{c:'tm',a:'start',s:0,n:3,hot:[3],size:10.5});
      g += D.txt(462,y+20,`${f(p.pd,1)} % · ${p.lgd} %`,{c:'tm',a:'start',s:0,n:4,hot:[4],size:10.5});
    });
    g += `<line x1="34" y1="232" x2="542" y2="232" stroke="#9aa7b5" ${D.dat({s:0,n:0,hot:[]})}/>`;
    g += D.txt(34,248,'Total',{c:'t1',a:'start',s:0,n:0,size:11.5});
    g += D.txt(296,248,`${mil(tO)} → ${mil(tR)}`,{c:'tmb',a:'start',s:0,n:1,hot:[1],size:10.5});
    g += D.txt(384,248,`NII ${f(nO)} → ${f(nR)}`,{c:'tmb',a:'start',s:0,n:3,hot:[3],size:10.5});
    g += D.txt(34,266,`PDD ${f(pddO)} → ${f(pddR)}  ·  margem após risco ${f(mO)} → ${f(mR)}`,{c:'tmb',a:'start',s:0,n:4,hot:[4],size:10.5});
    g += `<rect x="34" y="278" width="12" height="9" rx="2" fill="#9aa7b5" fill-opacity=".8" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(50,286,'orçado',{c:'t2',a:'start',s:0,n:0,size:10});
    g += `<rect x="106" y="278" width="12" height="9" rx="2" fill="${DL.hue(1)}" fill-opacity=".85" ${D.dat({s:0,n:0,hot:[]})}/>` + D.txt(122,286,'realizado',{c:'t2',a:'start',s:0,n:0,size:10});
    g += D.txt(190,286,'saldo em R$ mi · spread e PD em % a.a. · NII e PDD em R$ mi',{c:'t2',a:'start',s:0,n:0,size:10});
    g += B(18,30,0);
    /* ---------- placa B: decomposição ---------- */
    g += D.edge([[558,166],[590,166]],{s:1,n:1,flow:false});
    g += D.plate({x:590,y:30,w:352,h:272,label:'DECOMPOSIÇÃO EXATA DO NII',tw:206,s:1,n:1});
    const blk = (y,n,t,sub)=>D.box({x:606,y,w:320,h:46,t,sub,s:n,n,fs:13.5,fs2:10.5});
    g += blk(52,1,`Volume  ${sg(vol)}`,`(Bᴿ − Bᴼ) · s̄ᴼ = ${mil(tR-tO)} × ${f(sbar)} %`);
    g += blk(106,2,`Mix  ${sg(mix)}`,`Bᴿ · Σ Δw · sᴼ = ${mil(tR)} × ${f(dMix)} %`);
    g += blk(160,3,`Taxa (spread)  ${sg(rate)}`,`Σ Bᴿ · Δs = ${sg(rate)}`);
    g += blk(214,4,`Custo de crédito  ${sg(-dPdd)}`,`−ΔPDD = −(${f(pddR)} − ${f(pddO)})`);
    g += D.txt(606,286,`Orç. ${f(nO)} ${sg(vol)} ${sg(mix)} ${sg(rate)} = real. ${f(nR)}`,{c:'tmb',a:'start',s:3,n:3,hot:[3,5],size:11});
    g += B(590,30,1);
    /* ---------- placa C: ponte (mini cascata) ---------- */
    g += D.plate({x:18,y:322,w:440,h:218,label:'PONTE DA MARGEM APÓS RISCO',tw:240,s:0,n:5,hot:[5]});
    const Y = v=>500-v*1.8, X0 = 44, PT = 66, BW = 44;
    g += D.txt(34,346,`Após risco: ${f(mO)} → ${f(mR)} (${sg(mR-mO)})`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:11});
    g += `<line x1="30" y1="500" x2="442" y2="500" stroke="#9aa7b5" ${D.dat({s:1,n:5,hot:[]})}/>`;
    const seq = [['Orç.','após risco',0,mO,0],['Volume','',mO,mO+vol,1],['Mix','',mO+vol,mO+vol+mix,2],['Taxa','',mO+vol+mix,mO+vol+mix+rate,3],['PDD','',mO+vol+mix+rate,mR,4],['Real.','após risco',0,mR,5]];
    seq.forEach(([l1,l2,a,b,n],i)=>{
      const x = X0+i*PT, top = Math.max(a,b), hh = Math.abs(b-a)*1.8;
      const fill = (i===0) ? '#9aa7b5' : 'var(--bc)';
      g += `<rect class="gr" x="${x}" y="${(Y(top)).toFixed(1)}" width="${BW}" height="${hh.toFixed(1)}" rx="2" fill="${fill}" fill-opacity="${i===0?.8:.85}" ${D.dat({s:Math.max(n,i?n:0),n:i===0?0:n,hot:i===0?[0]:[n]})}/>`;
      const val = (i===0||i===5) ? f(b) : sg(b-a);
      g += D.txt(x+BW/2,(Y(top)-5).toFixed(1),val,{c:'tmb',s:n,n:i===0?0:n,hot:[n],size:10.5});
      g += D.txt(x+BW/2,516,l1,{c:'tm',s:n,n:i===0?0:n,hot:[n],size:10});
      if (l2) g += D.txt(x+BW/2,529,l2,{c:'t2',s:n,n:i===0?0:n,hot:[n],size:10});
      if (i<5 && i>0) g += `<line x1="${x+BW}" y1="${Y(b).toFixed(1)}" x2="${x+PT}" y2="${Y(b).toFixed(1)}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:n,n,hot:[]})}/>`;
    });
    g += `<line x1="${X0+BW}" y1="${Y(mO).toFixed(1)}" x2="${X0+PT}" y2="${Y(mO).toFixed(1)}" stroke="#9aa7b5" stroke-dasharray="3 3" ${D.dat({s:1,n:1,hot:[]})}/>`;
    g += B(18,322,5);
    /* ---------- placa D: custo de crédito (sub-painel) ---------- */
    g += D.edge([[900,260],[900,322]],{s:4,n:4,dash:true,flow:false});
    g += D.plate({x:478,y:322,w:464,h:218,label:'CUSTO DE CRÉDITO · PDD = SALDO × PD × LGD',tw:326,s:4,n:4});
    const C = {p:494, s:640, pd:690, lg:738, o:822, r:924};
    g += D.txt(C.p,354,'Produto',{c:'tm',a:'start',s:4,n:4,size:10.5}) + D.txt(C.s,354,'saldo real.',{c:'tm',a:'end',s:4,n:4,size:10.5}) + D.txt(C.pd,354,'PD',{c:'tm',a:'end',s:4,n:4,size:10.5}) + D.txt(C.lg,354,'LGD',{c:'tm',a:'end',s:4,n:4,size:10.5}) + D.txt(C.o,354,'PDD orç.',{c:'tm',a:'end',s:4,n:4,size:10.5}) + D.txt(C.r,354,'PDD real.',{c:'tm',a:'end',s:4,n:4,size:10.5});
    P.forEach((p,i)=>{
      const y = 380+i*26;
      if (i===1) g += `<rect x="488" y="${y-16}" width="446" height="22" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:4,n:4,hot:[4]})}/>`;
      g += D.txt(C.p,y,p.n,{c:'t1',a:'start',s:4,n:4,hot:[4],size:11});
      g += D.txt(C.s,y,String(p.br),{c:'tm',a:'end',s:4,n:4,size:11}) + D.txt(C.pd,y,f(p.pd,1)+' %',{c:'tm',a:'end',s:4,n:4,size:11}) + D.txt(C.lg,y,p.lgd+' %',{c:'tm',a:'end',s:4,n:4,size:11});
      g += D.txt(C.o,y,f(pO[i]),{c:'tm',a:'end',s:4,n:4,size:11}) + D.txt(C.r,y,f(pR[i]),{c:i===1?'tmb':'tm',a:'end',s:4,n:4,hot:[4],size:11});
    });
    g += `<line x1="494" y1="484" x2="926" y2="484" stroke="#9aa7b5" ${D.dat({s:4,n:4,hot:[]})}/>`;
    g += D.txt(C.p,502,'Total',{c:'t1',a:'start',s:4,n:4,size:11}) + D.txt(C.s,502,String(tR),{c:'tmb',a:'end',s:4,n:4,size:11}) + D.txt(C.o,502,f(pddO),{c:'tmb',a:'end',s:4,n:4,size:11}) + D.txt(C.r,502,f(pddR),{c:'tmb',a:'end',s:4,n:4,hot:[4],size:11});
    g += D.txt(494,525,`ΔPDD = ${f(pddR)} − ${f(pddO)} = ${sg(dPdd)} · cartão ${sg(pR[1]-pO[1])}, consignado ${sg(pR[0]-pO[0])}`,{c:'tmb',a:'start',s:5,n:5,hot:[5],size:10.5});
    g += B(478,322,4);
    return g;
  },
  steps:[
    {t:'Orçado × realizado', d:'$NII=\\sum_i B_i\\,s_i$', cap:`A cooperativa orçou uma carteira de <b>R$ ${mil(tO)} mi</b> em quatro produtos e rendeu <b>R$ ${f(nO)} mi</b> de margem financeira (NII, net interest income, aqui spread × saldo médio). O realizado fechou em <b>R$ ${mil(tR)} mi</b> e <b>R$ ${f(nR)} mi</b>. Cada produto tem seu saldo (B), seu spread (s), sua PD e sua LGD. A ponte explica os <b>+${f(nR-nO)}</b> em quatro efeitos que somam exatamente.`,
      sym:[['B_i^{O},\\,B_i^{R}','saldo médio do produto i, orçado e realizado'],['s_i^{O},\\,s_i^{R}','spread a.a. do produto i'],['w_i=B_i/B','peso do produto na carteira'],['\\bar s^{O}=NII^{O}/B^{O}','spread médio orçado']], ex:`NII^{O}=24{,}00+18{,}00+24{,}00+8{,}00=${f(nO).replace(',','{,}')}\\;;\\;\\;\\bar s^{O}=${f(sbar).replace(',','{,}')}\\,\\%`},
    {t:'Efeito volume', d:'$\\Delta V=(B^R-B^O)\\,\\bar s^O$', cap:`A carteira cresceu <b>R$ ${mil(tR-tO)} mi (+${f((tR/tO-1)*100,0)} %)</b>. O efeito volume valora esse crescimento como se o <b>mix e os spreads do orçamento</b> tivessem sido mantidos: saldo a mais vezes o spread médio orçado. É o efeito “bom”, mas só se o saldo novo tiver o risco do saldo velho.`,
      sym:[['B^R-B^O','variação do saldo total'],['\\bar s^O','spread médio orçado (ponderado)']], ex:`\\Delta V=(1\\,100-1\\,000)\\times${f(sbar).replace(',','{,}')}\\%=${sg(vol).replace(',','{,}')}`},
    {t:'Efeito mix', d:'$\\Delta M=B^R\\sum_i(w_i^R-w_i^O)\\,s_i^O$', cap:`O saldo mudou de lugar: o <b>cartão</b> foi de 10,0 % para 20,0 % da carteira, enquanto consignado, giro e rural perderam peso. Como o cartão tem spread orçado de 18 % a.a. contra 7,4 % da média, o mix puxa a margem para cima em <b>${sg(mix)}</b>, o maior dos efeitos. Mas é exatamente o produto de maior PD.`,
      sym:[['w_i^R-w_i^O','mudança de peso do produto i'],['s_i^O','spread orçado do produto (mantido fixo)'],['\\textstyle\\sum_i\\Delta w_i=0','o mix só redistribui']], ex:`\\sum\\Delta w_i s_i^O=${f(dMix).replace(',','{,}')}\\%\\;\\Rightarrow\\;\\Delta M=1\\,100\\times${f(dMix).replace(',','{,}')}\\%=${sg(mix).replace(',','{,}')}`},
    {t:'Efeito taxa (spread)', d:'$\\Delta T=\\sum_i B_i^R\\,(s_i^R-s_i^O)$', cap:`Todos os spreads comprimiram uns 0,2 ponto percentual, e o cartão perdeu 1,0 ponto. Aplicados aos saldos realizados, isso custa <b>${sg(rate)}</b>. Com isso o NII fecha em <b>R$ ${f(nR)} mi</b>, acima dos R$ ${f(nO)} mi orçados: na linha da margem financeira a gestão parece ter batido a meta.`,
      sym:[['s_i^R-s_i^O','variação do spread do produto'],['B_i^R','saldo realizado (peso do efeito)']], ex:`\\Delta T=380(-0{,}2)+220(-1{,}0)+300(-0{,}2)+200(-0{,}2)\\%=${sg(rate).replace(',','{,}')}`},
    {t:'Custo de crédito', d:'$PDD_i=B_i\\,PD_i\\,LGD_i$', cap:`O orçamento do banco é feito na margem <b>após risco</b>. A perda esperada de cada produto é saldo × PD × LGD: cartão com PD de 20 % e LGD de 75 % perde <b>15 %</b> do saldo ao ano em perda esperada, e seu spread líquido de risco cai de 18 − 15 = 3 % (orçado) para 17 − 15 = 2 % (realizado). A PDD sobe de R$ ${f(pddO)} mi para <b>R$ ${f(pddR)} mi</b>, quase tudo no cartão.`,
      sym:[['PD_i','probabilidade de inadimplência em 12 meses'],['LGD_i','perda dado o default'],['EL_i=PD_i\\,LGD_i','perda esperada, em % do saldo'],['\\Delta PDD','variação da provisão esperada']], ex:`PDD_{cart}=220\\times20\\%\\times75\\%=33{,}00\\;;\\;\\;\\Delta PDD=${f(pddR).replace(',','{,}')}-${f(pddO).replace(',','{,}')}=${sg(dPdd).replace(',','{,}')}`},
    {t:'Ponte e leitura', d:'margem após risco $M=NII-PDD$', cap:`Somando tudo: a margem bruta ficou <b>${sg(nR-nO)}</b> acima do orçado, mas o custo de crédito subiu <b>${f(dPdd)}</b> e a margem <b>após risco</b> fechou em <b>R$ ${f(mR)} mi contra ${f(mO)} orçados (${sg(mR-mO)})</b>. A ponte acusa onde nasceu: o mix. Crescer empurrando o produto de maior PD melhora o NII e piora o resultado depois das provisões. A leitura de risco é olhar spread líquido (spread − PD × LGD) e não só spread.`,
      sym:[['M=NII-PDD','margem após risco'],['\\Delta V+\\Delta M+\\Delta T','efeitos sobre o NII'],['-\\Delta PDD','efeito do custo de crédito']], ex:`${sg(vol).replace(',','{,}')}${sg(mix).replace(',','{,}')}${sg(rate).replace(',','{,}')}${sg(-dPdd).replace(',','{,}')}=${sg(mR-mO).replace(',','{,}')}\\;\\Rightarrow\\;${f(mO).replace(',','{,}')}\\to${f(mR).replace(',','{,}')}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'NII=\\sum_i B_i\\,s_i\\;,\\qquad \\bar s=\\frac{NII}{B}\\;,\\qquad w_i=\\frac{B_i}{B}', lbl:'margem financeira como saldo × spread, e spread médio'},
    {n:1, tex:'\\Delta V=\\big(B^{R}-B^{O}\\big)\\,\\bar s^{O}', lbl:'efeito volume: mais saldo, mesmo mix e mesmos spreads', hot:[1]},
    {n:2, tex:'\\Delta M=B^{R}\\sum_i\\big(w_i^{R}-w_i^{O}\\big)\\,s_i^{O}', lbl:'efeito mix: a mesma carteira em outra composição'},
    {n:3, tex:'\\Delta T=\\sum_i B_i^{R}\\,\\big(s_i^{R}-s_i^{O}\\big)', lbl:'efeito taxa (spread): mudança de preço aplicada ao saldo realizado'},
    {n:3, tex:'NII^{R}=NII^{O}+\\Delta V+\\Delta M+\\Delta T', lbl:'identidade exata, sem resíduo', hot:[1,2,3]},
    {n:4, tex:'PDD_i=B_i\\cdot PD_i\\cdot LGD_i', lbl:'perda esperada por produto (EAD ≈ saldo médio)'},
    {n:4, tex:'\\Delta PDD=\\sum_i\\big(PDD_i^{R}-PDD_i^{O}\\big)', lbl:'variação do custo de crédito'},
    {n:5, tex:'M=NII-PDD', lbl:'margem após risco'},
    {n:5, tex:'M^{R}-M^{O}=\\Delta V+\\Delta M+\\Delta T-\\Delta PDD', lbl:'ponte da margem após risco', hot:[1,2,3,4,5]}
  ],
  charts:[
    {name:'Ponte da margem após risco', prov:'calc', note:`<b>Cálculo exato</b> das fórmulas sobre o exemplo (R$ mi, cooperativa fictícia, PD e LGD iguais no orçado e no realizado). Parte da margem após risco orçada, ${f(mO)} (NII ${f(nO)} − PDD ${f(pddO)}), soma volume ${sg(vol)}, mix ${sg(mix)}, taxa ${sg(rate)} e custo de crédito ${sg(-dPdd)} e chega a ${f(mR)}. O NII bruto bate a meta (${f(nR)} contra ${f(nO)}); depois do risco, não. Passe o mouse nas barras.`,
      fn: api => {
        const {ctx} = api;
        const it = [{l:['Orçado','após risco'],a:0,b:mO,t:1,nm:'Margem após risco orçada'},{l:['Volume',''],a:mO,b:mO+vol,nm:'Efeito volume'},{l:['Mix',''],a:mO+vol,b:mO+vol+mix,nm:'Efeito mix'},{l:['Taxa','(spread)'],a:mO+vol+mix,b:mO+vol+mix+rate,nm:'Efeito taxa'},{l:['Custo de','crédito (PDD)'],a:mO+vol+mix+rate,b:mR,nm:'Efeito custo de crédito (−ΔPDD)'},{l:['Realizado','após risco'],a:0,b:mR,t:1,nm:'Margem após risco realizada'}];
        api.legend([{name:'total (orçado / realizado)',col:DL.SER[0]},{name:'soma à margem',col:DL.SER[2]},{name:'subtrai da margem',col:DL.SER[4]}]);
        api.table(['Etapa','R$ mi','Acumulado'], it.map(x=>[x.nm, x.t?f(x.b):sg(x.b-x.a), f(x.b)]));
        const F = api.frame({l:46, r:14, t:14, b:48, xmin:0, xmax:6, ymin:0, ymax:92, xticks:false, yt:[0,20,40,60,80], yf:v=>String(v), yl:'R$ mi'});
        const band = (F.x1-F.x0)/6, bw = Math.min(72, band*.62), t0 = api.now(); let hv = -1;
        const geo = [];
        function draw(){
          const u = api.STILL ? 9 : (api.now()-t0)/1000;
          api.clear(); F.draw(); geo.length = 0;
          ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([4,3]); ctx.beginPath(); ctx.moveTo(F.x0, F.Y(mO)); ctx.lineTo(F.x1, F.Y(mO)); ctx.stroke(); ctx.restore();
          it.forEach((x,i)=>{
            const p = api.ease((u-i*.4)/.8), cx = F.x0+band*i+band/2, bx = cx-bw/2;
            const col = x.t ? DL.SER[0] : (x.b>=x.a ? DL.SER[2] : DL.SER[4]);
            const e = x.a+(x.b-x.a)*p, top = Math.max(x.a,e), bot = Math.min(x.a,e);
            ctx.globalAlpha = hv>=0&&hv!==i ? .45 : 1; ctx.fillStyle = col;
            ctx.fillRect(bx, F.Y(top), bw, Math.max(0.5, F.Y(bot)-F.Y(top))); ctx.globalAlpha = 1;
            geo.push({i, x:bx, w:bw});
            if (p>.6) api.text(x.t ? f(x.b) : sg(x.b-x.a), cx, F.Y(Math.max(x.a,x.b))-6, {size:11, col:DL.TOK.t1, weight:700, align:'center'});
            api.text(x.l[0], cx, F.y1+15, {size:10.5, col:DL.TOK.t1, weight:600, align:'center'});
            if (x.l[1]) api.text(x.l[1], cx, F.y1+28, {size:10.5, col:DL.TOK.t2, align:'center'});
            if (i<5 && p>.9){ ctx.save(); ctx.strokeStyle = '#8a96a3'; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(bx+bw, F.Y(x.b)); ctx.lineTo(bx+band, F.Y(x.b)); ctx.stroke(); ctx.restore(); }
          });
          api.text(`NII bruto: ${f(nO)} → ${f(nR)} (${sg(nR-nO)})  ·  após risco: ${f(mO)} → ${f(mR)} (${sg(mR-mO)})`, F.x0+8, F.y0+12, {size:11, col:DL.TOK.t1, weight:700});
          return u < 3.8 || hv>=0;
        }
        api.loop(draw);
        api.hover((x,y)=>{
          if (x==null){ hv = -1; api.untip(); draw(); return; }
          const g = geo.find(g=>x>=g.x&&x<=g.x+g.w);
          hv = g ? g.i : -1; draw();
          if (g){ const z = it[g.i]; api.tip(`<b>${z.nm}</b><br>${z.t?f(z.b):sg(z.b-z.a)} R$ mi<br>acumulado: ${f(z.b)}`, x, y); } else api.untip();
        });
        return {};
      }},
    {name:'Mix por produto e PD', prov:'calc', note:`<b>Cálculo exato</b> do peso de cada produto no saldo médio (orçado ${mil(tO)}, realizado ${mil(tR)}, R$ mi). O cartão dobra de 10,0 % para 20,0 % da carteira; o rótulo traz a PD usada no exemplo. É o deslocamento de peso para o produto de maior PD que gera o efeito mix de ${sg(mix)} no NII e o salto da PDD de ${f(pddO)} para ${f(pddR)}.`,
      fn: api => {
        const cats = P.map(p=>`${p.n} · PD ${f(p.pd,1)} %`);
        const wo = P.map(p=>p.bo/tO*100), wr = P.map(p=>p.br/tR*100);
        const r = DL.C.bars({cats, series:[{name:'orçado', vals:wo, col:DL.SER[5]},{name:'realizado', vals:wr, col:DL.SER[0]}], min:0, max:50, dec:1, unit:' %', hl:[1], labelAll:true, xl:'participação no saldo médio da carteira (%)', catHead:'Produto (PD)', axf:v=>api.nf(v,0),
          tipx:i=>`LGD ${P[i].lgd} % · perda esperada ${f(P[i].pd*P[i].lgd/100,1)} % do saldo<br>spread ${f(P[i].so,1)} → ${f(P[i].sr,1)} % a.a. · PDD ${f(pO[i])} → ${f(pR[i])}`})(api);
        return r;
      }}
  ],
  cards:{
    oque:'Método de <b>análise de variações</b> (variance analysis) que decompõe a diferença entre orçado e realizado de uma margem em efeitos de <b>volume</b>, <b>mix</b> e <b>preço/taxa</b>, com soma exata. Aqui, estendido ao crédito com o <b>custo de crédito</b> (PD × LGD × saldo).',
    intuicao:'Uma conta com troco certo: quanto da margem veio de vender mais, de vender outra coisa ou de vender por outro preço. E a pergunta do risco só aparece depois das provisões.',
    quando:'Fechamento mensal de FP&A, reuniões de resultado do comitê e revisão de orçamento de uma carteira de crédito por produto, segmento ou agência. Útil sempre que o resultado depende de mais de um produto com margens e riscos diferentes.',
    limite:'O efeito mix e o efeito taxa dependem da ordem de cálculo (mix a preços orçados, taxa a saldos realizados); outra convenção reparte o termo cruzado de outro jeito. A PD e a LGD do exemplo são iguais nos dois cenários: piora de qualidade dentro do produto seria um quinto efeito. O saldo médio ignora a sazonalidade e o prazo.',
    custo:'Esforço baixo: contas aritméticas sobre saldo, spread e PD por produto. O trabalho está nos dados: saldo médio e spread contábeis por produto, PD e LGD coerentes com a gestão de risco e a mesma conta de custo de funding no orçado e no realizado.'
  },
  refs:[
    {k:'paper', t:'Shank, J. K.; Churchill, N. C. (1977). Variance Analysis: A Management-Oriented Approach. The Accounting Review, 52(4), 950–957.'},
    {k:'paper', t:'Hasseldine, C. R. (1967). Mix and Yield Variances. The Accounting Review, 42(3), 497–515.'},
    {k:'read', t:"Datar, S. M.; Rajan, M. V. (2018). Horngren's Cost Accounting: A Managerial Emphasis (16th ed.). Pearson."},
    {k:'read', t:'Bessis, J. (2015). Risk Management in Banking (4th ed.). Wiley.'}
  ],
  books:[['horngren','Análise de variações de volume, mix e preço contra o orçamento'],['alexander','Orçamento e análise de desempenho em FP&A'],['bessis','Perda esperada (PD, LGD, EAD) e rentabilidade ajustada ao risco']]
});
})();
