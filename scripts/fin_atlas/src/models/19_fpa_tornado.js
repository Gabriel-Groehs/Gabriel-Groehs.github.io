/* Análise de sensibilidade e gráfico tornado — Alexander (2018), Financial Planning & Analysis and Performance Management, Wiley.
   Exemplo bancário: margem após risco e custos de uma carteira do Banco, M = B (s − PD × LGD) − C.
   Base: saldo B = 4.000 (R$ mi), spread s = 12,0 % a.a., PD = 8,0 %, LGD = 60 %, custo operacional C = 130. M0 = 4.000 × (12,0 % − 4,8 %) − 130 = 158,0.
   Choque de ±10 % um a um: spread ±48,0; volume ±28,8; PD e LGD ±19,2; custo ±13,0. Faixas plausíveis assimétricas mudam a ordem (PD primeiro).
   Conferido em Python: PD +50 % → 62,0; conjunto (PD +50 %, spread −6 %, volume −12 %) → 13,6; soma dos efeitos isolados → −1,4; PD de ruptura 14,58 %. */
(function(){
const B0 = {b:4000, s:.12, pd:.08, lgd:.60, c:130};
const Mf = (o) => o.b*(o.s-o.pd*o.lgd)-o.c;
const M0 = Mf(B0), NII = B0.b*B0.s, PDD = B0.b*B0.pd*B0.lgd, EL = B0.pd*B0.lgd;
const mk = (k,fac) => Mf(Object.assign({}, B0, {[k]:B0[k]*fac}));
const DRV = [{k:'s',n:'Spread',tag:'s'},{k:'b',n:'Volume',tag:'B'},{k:'pd',n:'PD',tag:'PD'},{k:'lgd',n:'LGD',tag:'LGD'},{k:'c',n:'Custo operacional',tag:'C'}];
const UNI = DRV.map(d=>({d, lo:mk(d.k,.9), hi:mk(d.k,1.1)})).map(r=>Object.assign(r,{amp:Math.abs(r.hi-r.lo)}));
UNI.sort((a,b)=> Math.round(b.amp*1e6)-Math.round(a.amp*1e6));
const PL = {pd:[1.5,.8], lgd:[1.2,.9], b:[.88,1.05], s:[.94,1.03], c:[1.10,.95]};
const PLA = DRV.map(d=>({d, fa:PL[d.k][0], ff:PL[d.k][1], ma:mk(d.k,PL[d.k][0]), mf:mk(d.k,PL[d.k][1])})).map(r=>Object.assign(r,{amp:Math.abs(r.mf-r.ma)}));
PLA.sort((a,b)=>b.amp-a.amp);
const sumIso = PLA.filter(r=>['pd','s','b'].includes(r.d.k)).reduce((a,r)=>a+(r.ma-M0),0);
const comb = Mf({b:B0.b*PL.b[0], s:B0.s*PL.s[0], pd:B0.pd*PL.pd[0], lgd:B0.lgd, c:B0.c});
const pdBE = (NII-B0.c)/(B0.b*B0.lgd), sBE = B0.c/B0.b+EL, bBE = B0.c/(B0.s-EL), lgdBE = (NII-B0.c)/(B0.b*B0.pd), cBE = NII-PDD;
const f = (v,d=1)=>v.toFixed(d).replace('.',','), sg = (v,d=1)=>(v<0?'−':'+')+f(Math.abs(v),d);
const mil = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'.');
const tx = (v,d=1)=>f(v,d).replace(',','{,}'), txs = (v,d=1)=>sg(v,d).replace(',','{,}');
const tm = v=>String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g,'\\,');
const pcs = fac => sg((fac-1)*100,0)+' %';
const row0 = UNI[0], rowPD = PLA.find(r=>r.d.k==='pd');

DL.model({
  id:'tornado', name:'Sensibilidade e tornado', full:'Sensibilidade um-a-um da margem após risco e gráfico tornado', year:2018,
  authors:'Jack Alexander', venue:'Financial Planning & Analysis and Performance Management, Wiley',
  fam:'fpa', tipo:'plan', apps:['banco','credito'],
  summary:`Muda um driver por vez em ±10 % e mede o efeito na margem após risco. O gráfico tornado ordena os drivers pela amplitude e mostra onde a gestão deve olhar primeiro: spread, volume, PD e LGD.`,
  diaTitle:'margem após risco do Banco · choque de ±10 % em cada driver · tornado e ruptura',
  vb:'0 0 960 560',
  legend:['box','edge'],
  diagram: D => {
    const B = (x,y,n)=>`<g class="lbl" ${D.dat({s:n,n,hot:[]})}><circle class="nbg" cx="${x}" cy="${y}" r="8.6"/><text class="nbt" x="${x}" y="${y+3.4}" text-anchor="middle">${n+1}</text></g>`;
    const T = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'tm',a:'end',s,n,size:10.5}, o));
    const L = (s,n) => (x,y,t,o={}) => D.txt(x,y,t,Object.assign({c:'t1',a:'start',s,n,size:10.5}, o));
    const rule = (x1,x2,y,s,n)=>`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#9aa7b5" ${D.dat({s,n,hot:[]})}/>`;
    const hl = (x,y,w,h,n)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="var(--bc)" fill-opacity=".14" ${D.dat({s:n,n,hot:[n]})}/>`;
    let g = '';
    /* ---------- A: modelo da margem ---------- */
    { const t = T(0,0), l = L(0,0);
      g += D.plate({x:18,y:30,w:300,h:250,label:'MODELO DA MARGEM',tw:150,s:0,n:0});
      g += l(34,56,'Driver',{c:'tm'}) + t(190,56,'base') + t(302,56,'conta');
      const rows = [['Volume B (R$ mi)',mil(B0.b),''],['Spread s (a.a.)',f(B0.s*100)+' %','NII '+f(NII)],['PD (a.a.)',f(B0.pd*100)+' %',''],['LGD',f(B0.lgd*100,0)+' %','PDD '+f(PDD)],['Custo operacional C',f(B0.c,0),'− '+f(B0.c)]];
      rows.forEach((r,i)=>{ const y = 80+i*23; g += l(34,y,r[0],{c:'t1'}) + t(190,y,r[1],{c:'tmb'}) + t(302,y,r[2]); });
      g += hl(28,193,284,19,0); g += rule(34,308,189,0,0);
      g += l(34,207,'M = NII − PDD − C',{c:'t1'}) + t(302,207,f(M0),{c:'tmb',hot:[0]});
      g += l(34,236,`M = B (s − PD × LGD) − C = ${mil(B0.b)} × (${f(B0.s*100)} % − ${f(EL*100)} %) − ${f(B0.c,0)}`,{c:'t2',size:10});
      g += l(34,254,`perda esperada ${f(EL*100)} % do saldo · M = ${f(M0)} (${f(M0/NII*100,0)} % do NII)`,{c:'t2',size:10});
      g += B(18,30,0); }
    /* ---------- B: choque ±10 % ---------- */
    g += D.edge([[318,155],[338,155]],{s:1,n:1,flow:false});
    { const t = T(1,1), l = L(1,1);
      g += D.plate({x:338,y:30,w:310,h:250,label:'CHOQUE DE ±10 % UM A UM',tw:206,s:1,n:1});
      g += l(354,56,'driver',{c:'tm'}) + t(480,56,'M (−10 %)') + t(548,56,'M (+10 %)') + t(632,56,'Δ M');
      DRV.forEach((d,i)=>{ const y = 82+i*23, lo = mk(d.k,.9), hi = mk(d.k,1.1);
        g += l(354,y,d.n,{c:'t1'}) + t(480,y,f(lo)) + t(548,y,f(hi)) + t(632,y,sg(Math.abs(hi-lo)/2,1).replace('+','±'),{c:'tmb',hot:[1]}); });
      g += hl(348,70,290,18,1);
      g += rule(354,632,196,1,1);
      g += l(354,214,`M base = ${f(M0)} · só o driver da linha muda, os outros ficam fixos`,{c:'t2',size:10});
      g += l(354,232,'PD e LGD têm o mesmo efeito: a perda esperada é o produto PD × LGD',{c:'t2',size:10});
      g += l(354,250,`Δ M do spread: ${mil(B0.b)} × ${f(B0.s*100)} % × 10 % = ${f(Math.abs(UNI.find(r=>r.d.k==='s').hi-M0))}`,{c:'t2',size:10});
      g += B(338,30,1); }
    /* ---------- C: mini tornado ---------- */
    g += D.edge([[648,155],[668,155]],{s:2,n:2,flow:false});
    { const t = T(2,2), l = L(2,2), cx = 806, sc = 1.45, bh = 14;
      g += D.plate({x:668,y:30,w:274,h:250,label:'TORNADO ±10 %',tw:130,s:2,n:2});
      g += `<line x1="${cx}" y1="58" x2="${cx}" y2="262" stroke="#5f6b78" stroke-width="1.2" ${D.dat({s:2,n:2,hot:[]})}/>`;
      g += D.txt(cx,52,`M = ${f(M0)}`,{c:'tmb',s:2,n:2,size:10.5});
      UNI.forEach((r,i)=>{ const y = 76+i*38, lo = Math.min(r.lo,r.hi)-M0, hi = Math.max(r.lo,r.hi)-M0;
        g += l(684,y,r.d.n,{c:'t1'});
        g += `<rect class="gr" x="${(cx+lo*sc).toFixed(1)}" y="${y+5}" width="${(-lo*sc).toFixed(1)}" height="${bh}" rx="2" fill="#9aa7b5" fill-opacity=".85" ${D.dat({s:2,n:2,hot:[2]})}/>`;
        g += `<rect class="gr" x="${cx}" y="${y+5}" width="${(hi*sc).toFixed(1)}" height="${bh}" rx="2" fill="var(--bc)" fill-opacity=".85" ${D.dat({s:2,n:2,hot:[2]})}/>`;
        g += D.txt(cx+lo*sc-4,y+16,sg(lo),{c:'tm',a:'end',s:2,n:2,size:10}) + D.txt(cx+hi*sc+4,y+16,sg(hi),{c:'tm',a:'start',s:2,n:2,size:10}); });
      g += l(684,270,'cinza: M cai · cor: M sobe · ordem por amplitude',{c:'t2',size:10});
      g += B(668,30,2); }
    /* ---------- D: faixas plausíveis ---------- */
    g += D.edge([[420,280],[420,300]],{s:3,n:3,flow:false});
    { const t = T(3,3), l = L(3,3), cx = [186,238,304,356,432];
      g += D.plate({x:18,y:300,w:440,h:240,label:'FAIXAS PLAUSÍVEIS · ASSIMETRIA',tw:278,s:3,n:3});
      g += l(34,326,'driver',{c:'tm'}); ['adverso','M','favorável','M','amplitude'].forEach((a,i)=>g += t(cx[i],326,a));
      PLA.forEach((r,i)=>{ const y = 350+i*22, b = i===0; g += l(34,y,r.d.n==='Custo operacional'?'Custo oper.':r.d.n,{c:b?'t1':'tm'}) + t(cx[0],y,pcs(r.fa)) + t(cx[1],y,f(r.ma),{c:b?'tmb':'tm'}) + t(cx[2],y,pcs(r.ff)) + t(cx[3],y,f(r.mf)) + t(cx[4],y,f(r.amp),{c:'tmb',hot:b?[3]:[]}); });
      g += hl(28,338,424,18,3); g += rule(34,448,464,3,3);
      g += l(34,484,'Cada driver tem uma faixa própria: a PD pode subir 50 % numa crise,',{c:'t1',size:10.5});
      g += l(34,500,'o custo operacional se mexe pouco. A ordem do tornado muda.',{c:'t1',size:10.5});
      g += l(34,520,`ordem: ${PLA.map(r=>r.d.tag).join(' › ')} · antes (±10 %): ${UNI.map(r=>r.d.tag).join(' › ')}`,{c:'t2',size:10});
      g += B(18,300,3); }
    /* ---------- E: ruptura e leitura ---------- */
    g += D.edge([[458,420],[478,420]],{s:4,n:4,flow:false});
    g += D.edge([[805,280],[805,300]],{s:4,n:4,flow:false});
    g += D.plate({x:478,y:300,w:464,h:240,label:'RUPTURA E LIMITE DA ANÁLISE',tw:256,s:4,n:4});
    { const t = T(4,4), l = L(4,4);
      g += D.plate({x:494,y:330,w:210,h:202,label:'RUPTURA (M = 0)',tw:150,dash:true,s:4,n:4});
      g += l(508,358,'driver',{c:'tm'}) + t(630,358,'ruptura') + t(692,358,'variação');
      const rows = [['PD',f(pdBE*100)+' %',pdBE/B0.pd-1],['Spread',f(sBE*100,2)+' %',sBE/B0.s-1],['Volume',mil(bBE),bBE/B0.b-1],['Custo',f(cBE,0),cBE/B0.c-1]];
      rows.forEach((r,i)=>{ const y = 380+i*21; g += l(508,y,r[0],{c:'t1'}) + t(630,y,r[1],{c:'tm'}) + t(692,y,sg(r[2]*100,0)+' %',{c:'tmb',hot:i===0?[4]:[]}); });
      g += hl(504,367,194,17,4);
      g += l(508,478,`LGD de ruptura ${f(lgdBE*100,0)} %: passa de 100 %,`,{c:'t2',size:10}) + l(508,492,'a LGD sozinha não zera a margem',{c:'t2',size:10});
      g += l(508,512,`margem da PD: ${f(B0.pd*100)} % → ${f(pdBE*100)} %`,{c:'t2',size:10});
      g += B(494,330,4); }
    { const t = T(5,5), l = L(5,5);
      g += D.plate({x:716,y:330,w:210,h:202,label:'EFEITOS NÃO SOMAM',tw:162,dash:true,s:5,n:5});
      g += l(730,354,'M, R$ mi',{c:'t2',size:10});
      g += D.bars({x:746,y:376,w:150,h:70,vals:[M0,rowPD.ma,Math.max(comb,0.5)],max:170,gap:12,labels:['base','PD +50 %','conjunto'],vlabels:[f(M0),f(rowPD.ma),f(comb)],s:5,n:5,hot:[5],lsize:10});
      g += l(730,484,`soma dos 3 efeitos isolados: M = ${f(M0+sumIso)}`,{c:'t1',size:10});
      g += l(730,500,`cenário conjunto real: M = ${f(comb)}`,{c:'t1',size:10});
      g += l(730,516,'o tornado ignora as interações',{c:'t2',size:10});
      g += B(716,330,5); }
    return g;
  },
  steps:[
    {t:'Modelo da margem', d:'M = B(s − PD·LGD) − C', cap:`O <b>Banco</b> mede o resultado de uma carteira de <b>R$ ${mil(B0.b)} mi</b> pela margem após risco e custos: spread ${f(B0.s*100)} % sobre o saldo, menos a perda esperada (PD ${f(B0.pd*100)} % × LGD ${f(B0.lgd*100,0)} %) e menos o custo operacional de ${f(B0.c,0)}. Resultado base: <b>M = R$ ${f(M0)} mi</b>. A sensibilidade responde a uma pergunta: qual driver mexe mais em M?`,
      sym:[['B','saldo médio da carteira'],['s','spread líquido de funding'],['PD,\\,LGD','probabilidade de inadimplência e perda dado o default'],['C','custo operacional']], ex:`M_0=${tm(B0.b)}\\times(${tx(B0.s*100)}\\%-${tx(B0.pd*100)}\\%\\times${tx(B0.lgd*100,0)}\\%)-${tx(B0.c,0)}=${tx(M0)}`},
    {t:'Choque de ±10 %', d:'um driver por vez', cap:`Cada driver sobe e cai <b>10 %</b> em termos relativos, com os outros fixos. O spread move M em ±${f(Math.abs(UNI.find(r=>r.d.k==='s').hi-M0))} (de ${f(UNI.find(r=>r.d.k==='s').lo)} a ${f(UNI.find(r=>r.d.k==='s').hi)}), o volume em ±${f(Math.abs(UNI.find(r=>r.d.k==='b').hi-M0))}, PD e LGD em ±${f(Math.abs(UNI.find(r=>r.d.k==='pd').hi-M0))} e o custo em ±${f(B0.c*.1)}. O efeito vai ao sentido contrário para PD, LGD e custo.`,
      sym:[['\\delta','choque relativo, aqui 10 %'],['M_i^{\\pm}','margem com o driver i multiplicado por (1 ± δ)'],['\\Delta M_i^{\\pm}','efeito sobre a margem base']], ex:`M_{spread}^{+}=${tm(B0.b)}\\times(${tx(B0.s*110)}\\%-${tx(EL*100)}\\%)-${tx(B0.c,0)}=${tx(mk('s',1.1))}\\;;\\;\\;\\Delta=${txs(mk('s',1.1)-M0)}`},
    {t:'Tornado', d:'ordenado por amplitude', cap:`O <b>gráfico tornado</b> ordena os drivers pela amplitude do efeito: ${UNI.map(r=>`${r.d.n.toLowerCase()} (${f(r.amp,1)})`).join(', ')}. Com choques iguais, o spread lidera porque a margem financeira (NII ${f(NII)}) é a maior linha da conta. PD e LGD empatam, já que entram como produto.`,
      sym:[['A_i=|M_i^{+}-M_i^{-}|','amplitude do driver i'],['A_{(1)}\\ge A_{(2)}\\ge\\ldots','ordem das barras, da mais larga à mais estreita']], ex:`A_{spread}=${tx(UNI[0].amp)}\\;>\\;A_{vol}=${tx(UNI[1].amp)}\\;>\\;A_{PD}=A_{LGD}=${tx(UNI[2].amp)}\\;>\\;A_{C}=${tx(UNI[4].amp)}`},
    {t:'Faixas plausíveis', d:'cada driver na sua faixa', cap:`Choques iguais enganam: a PD pode subir 50 % numa crise e cair 20 % numa melhora, enquanto o custo operacional varia pouco. Com faixas plausíveis e assimétricas a ordem muda: a <b>PD</b> passa à frente, com amplitude de <b>${f(PLA[0].amp)}</b> (M de ${f(rowPD.ma)} a ${f(rowPD.mf)}), e o spread perde posição. A pergunta certa é “quanto cada driver realisticamente varia?”.`,
      sym:[['\\delta_i^{adv},\\,\\delta_i^{fav}','faixas adversa e favorável do driver i'],['A_i=M_i^{fav}-M_i^{adv}','nova amplitude']], ex:`M^{adv}_{PD}=${tm(B0.b)}\\times(${tx(B0.s*100)}\\%-${tx(B0.pd*150)}\\%\\times${tx(B0.lgd*100,0)}\\%)-${tx(B0.c,0)}=${tx(rowPD.ma)}`},
    {t:'Ponto de ruptura', d:'valor do driver em que M = 0', cap:`A mesma conta, invertida, dá o <b>ponto de ruptura</b>: a PD que zera a margem é <b>${f(pdBE*100)} %</b> (${sg((pdBE/B0.pd-1)*100,0)} % sobre os ${f(B0.pd*100)} % atuais). O spread aguenta cair até ${f(sBE*100,2)} %, o volume até ${mil(bBE)}. A LGD sozinha não chega lá, pois exigiria ${f(lgdBE*100,0)} %. Esses números viram a <b>margem de segurança</b> da carteira.`,
      sym:[['PD^{*}','PD em que a margem após custos é zero'],['s^{*}','spread de ruptura']], ex:`PD^{*}=\\dfrac{${tx(NII)}-${tx(B0.c,0)}}{${tm(B0.b)}\\times${tx(B0.lgd*100,0)}\\%}=${tx(pdBE*100,2)}\\%`},
    {t:'Leitura e limite', d:'os efeitos não se somam', cap:`A limitação: o tornado muda um driver por vez e <b>ignora as interações</b>. Se PD +50 %, spread −6 % e volume −12 % ocorrerem juntos, M cai para <b>${f(comb)}</b>, e não para os ${f(M0+sumIso)} que a soma dos efeitos isolados indicaria. Para o comitê: use o tornado para escolher onde olhar e cenários conjuntos para decidir o limite.`,
      sym:[['M(\\delta_1,\\delta_2,\\ldots)','margem com choques simultâneos'],['\\textstyle\\sum\\Delta M_i','soma dos efeitos isolados']], ex:`M_{conj}=${tm(B0.b*.88)}\\times(${tx(B0.s*94)}\\%-${tx(B0.pd*150)}\\%\\times60\\%)-130=${tx(comb)}\\;\\ne\\;${tx(M0+sumIso)}`, ms:5200}
  ],
  fm:[
    {n:0, tex:'M=B\\,\\big(s-PD\\cdot LGD\\big)-C', lbl:'margem após risco e custos da carteira'},
    {n:1, tex:'M_i^{\\pm}=M\\big(x_i(1\\pm\\delta),\\,x_{-i}\\big)', lbl:'choque relativo δ em um driver, os demais fixos'},
    {n:1, tex:'\\Delta M_i^{\\pm}=M_i^{\\pm}-M_0', lbl:'efeito sobre a margem base', hot:[1,2]},
    {n:2, tex:'A_i=\\big|M_i^{+}-M_i^{-}\\big|\\;,\\qquad A_{(1)}\\ge A_{(2)}\\ge\\cdots', lbl:'amplitude e ordem do tornado'},
    {n:3, tex:'A_i=M\\big(x_i(1+\\delta_i^{fav})\\big)-M\\big(x_i(1+\\delta_i^{adv})\\big)', lbl:'com faixas próprias de cada driver', hot:[2,3]},
    {n:4, tex:'PD^{*}=\\dfrac{B\\,s-C}{B\\cdot LGD}', lbl:'PD que zera a margem'},
    {n:4, tex:'s^{*}=\\dfrac{C}{B}+PD\\cdot LGD\\;,\\qquad B^{*}=\\dfrac{C}{s-PD\\cdot LGD}', lbl:'spread e volume de ruptura', hot:[4]},
    {n:5, tex:'M(\\delta_1,\\ldots,\\delta_k)\\ne M_0+\\sum_i\\Delta M_i', lbl:'o tornado ignora as interações', hot:[1,5]}
  ],
  charts:[
    {name:'Tornado com choque de ±10 %', prov:'calc', note:`<b>Cálculo exato</b> de M = B (s − PD × LGD) − C com um driver por vez variando ±10 % (Banco fictício, R$ mi; M base ${f(M0)}). Cinza: o valor de M quando o driver piora a margem; cor: quando melhora. O spread lidera (amplitude ${f(UNI[0].amp)}); PD e LGD empatam (${f(UNI[2].amp)}). Passe o mouse nas linhas.`,
      fn: api => torn(api, UNI.map(r=>({nm:r.d.n, a:r.lo, b:r.hi, ta:'−10 %', tb:'+10 %', amp:r.amp})), 'choque de ±10 % em cada driver')},
    {name:'Tornado com faixas plausíveis', prov:'sim', note:`<b>Cálculo exato sobre faixas ilustrativas</b> (escolhidas pelo autor para o exemplo, não estimadas de dados): PD −20 %/+50 %, LGD −10 %/+20 %, volume −12 %/+5 %, spread −6 %/+3 %, custo −5 %/+10 %. As contas são exatas; as faixas são hipótese. A PD passa à frente (${f(PLA[0].amp)}) e a ordem do tornado muda. Passe o mouse nas linhas.`,
      fn: api => torn(api, PLA.map(r=>({nm:r.d.n, a:r.ma, b:r.mf, ta:pcs(r.fa), tb:pcs(r.ff), amp:r.amp})), 'faixa plausível de cada driver')}
  ],
  cards:{
    oque:'Análise de <b>sensibilidade</b> um-a-um: varia cada driver da margem dentro de uma faixa, mede o efeito e ordena as barras no gráfico <b>tornado</b>. Mostra onde a incerteza pesa mais.',
    intuicao:'Um painel de alavancas: empurre cada uma um pouco, veja qual faz a margem mexer mais e qual ela suporta antes de quebrar.',
    quando:'Preparar o orçamento e o comitê de risco, escolher onde investir esforço de previsão e dimensionar a margem de segurança de uma carteira. A mesma ferramenta vale para o tomador: sensibilidade do DSCR a receita, margem e juros.',
    limite:'Um driver por vez: ignora interações e correlações (PD sobe quando o volume cai, por exemplo). A ordem depende das faixas escolhidas; faixas iguais para todos privilegiam o que tem maior base. A margem é linear em cada driver, o que não vale para modelos mais complexos.',
    custo:'Esforço baixo: uma planilha com a fórmula da margem e uma tabela de choques. O trabalho está em definir faixas plausíveis, com base em histórico e cenários de estresse, e em revisá-las a cada ciclo.'
  },
  refs:[
    {k:'read', t:'Alexander, J. (2018). Financial Planning & Analysis and Performance Management. Wiley.'}
  ],
  books:[['alexander','Análise de sensibilidade e cenários em FP&A'],['bessis','Perda esperada e rentabilidade do crédito'],['damodaran','Sensibilidade do valor e do fluxo de caixa a premissas']]
});

/* tornado em canvas: rows [{nm,a,b,ta,tb,amp}] com a = M com o choque ta, b = M com o choque tb */
function torn(api, rows, sub){
  const {ctx} = api, n = rows.length;
  api.legend([{name:'M cai (driver piora)', col:'#9aa7b5'},{name:'M sobe (driver melhora)', col:DL.SER[0]}]);
  api.table(['Driver','Choque A','M (A)','Choque B','M (B)','Amplitude'], rows.map(r=>[r.nm, r.ta, f(r.a), r.tb, f(r.b), f(r.amp)]));
  const F = api.frame({l:112, r:12, t:30, b:36, xmin:0, xmax:250, ymin:0, ymax:n, yticks:false, grid:false, xgrid:true, xt:[0,50,100,150,200,250], xf:v=>String(v), xl:'margem após risco e custos M (R$ mi)'});
  const band = (F.y1-F.y0)/n, bh = Math.min(26, band*.55), t0 = api.now(); let hv = -1; const geo = [];
  function draw(){
    const u = api.STILL ? 9 : (api.now()-t0)/1000;
    api.clear(); F.draw(); geo.length = 0;
    const xb = F.X(M0);
    ctx.save(); ctx.strokeStyle = '#5f6b78'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(xb, F.y0-4); ctx.lineTo(xb, F.y1); ctx.stroke(); ctx.restore();
    api.text('base '+f(M0), xb, F.y0-10, {size:11, col:DL.TOK.t1, weight:700, align:'center'});
    rows.forEach((r,i)=>{
      const p = api.ease((u-i*.18)/.8), cy = F.y0+band*(i+.5), lo = Math.min(r.a,r.b), hi = Math.max(r.a,r.b);
      const tl = r.a<r.b ? r.ta : r.tb, th = r.a<r.b ? r.tb : r.ta;
      ctx.globalAlpha = hv>=0&&hv!==i ? .45 : 1;
      const xl = xb+(F.X(lo)-xb)*p, xh = xb+(F.X(hi)-xb)*p;
      api.rbar(xl, cy-bh/2, xb-xl, bh, '#9aa7b5', true); api.rbar(xb, cy-bh/2, xh-xb, bh, DL.SER[0], true);
      ctx.globalAlpha = 1;
      api.text(r.nm, F.x0-8, cy+4, {size:11, col:DL.TOK.t1, weight:hv===i?700:600, align:'right'});
      if (p>.9){ api.text(`${f(lo)} (${tl})`, F.X(lo)-5, cy+4, {size:10.5, col:DL.TOK.t1, weight:600, align:'right'}); api.text(`${f(hi)} (${th})`, F.X(hi)+5, cy+4, {size:10.5, col:DL.TOK.t1, weight:600}); }
      geo.push({i, y0:cy-band/2, y1:cy+band/2});
    });
    return u < 2.8 || hv>=0;
  }
  api.loop(draw);
  api.hover((x,y)=>{
    if (x==null){ hv = -1; api.untip(); draw(); return; }
    const g = geo.find(g=>y>=g.y0&&y<=g.y1); hv = g ? g.i : -1; draw();
    if (g){ const r = rows[g.i]; api.tip(`<b>${r.nm}</b><br>${r.ta}: M = ${f(r.a)} (${sg(r.a-M0)})<br>${r.tb}: M = ${f(r.b)} (${sg(r.b-M0)})<br>amplitude ${f(r.amp)}`, x, y); } else api.untip();
  });
  return {};
}
})();
