/* Tesouraria, Juros e ALM (guia, cap. irrbb) — método central: IRRBB pelo padrão do Comitê de Basileia (BCBS 368): seis choques de taxa (paralelo ±, curto ±, steepener, flattener;
   real: 400, 500 e 300 pb), ΔEVE por 19 faixas de tempo, teste de outlier de 15% do Nível I, premissa dos depósitos sem vencimento (NMD) e ΔNII em 12 meses.
   Exemplo ILUSTRATIVO (balanço estilizado do capítulo): ativos R$ 900 mi (prefixados de varejo, imobiliário e títulos, crédito e CDB pós-fixados), passivos R$ 510 mi,
   depósitos sem vencimento R$ 300 mi (70% core, prazo médio de 3 anos), Nível I R$ 90 mi, taxa base contínua de 11% a.a. nas 19 faixas.
   Tudo sai das contas abaixo (conferido em Python). */
(function(){
const MID = [0.0028,0.0417,0.1667,0.375,0.625,0.875,1.25,1.75,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5,12.5,17.5,25];
const EDG = [0,1/365,1/12,0.25,0.5,0.75,1,1.5,2,3,4,5,6,7,8,9,10,15,20,30];
const near = t => MID.reduce((b,m,i) => Math.abs(m-t) < Math.abs(MID[b]-t) ? i : b, 0);
const BOOK = (() => { const A = new Array(19).fill(0), L = new Array(19).fill(0); const put = (v,t,a) => { v[near(t)] += a; };
  put(A,0.0028,60); put(A,0.0417,300); [0.375,0.625,0.875,1.25,1.75,2.5,3.5].forEach(t => put(A,t,40));
  [4.5,5.5,6.5,7.5,8.5,9.5,12.5,17.5].forEach(t => put(A,t,17.5)); [0.875,1.75,2.5,3.5].forEach(t => put(A,t,30));
  put(L,0.0028,90); put(L,0.0417,270); [0.375,0.625,0.875,1.25,1.75].forEach(t => put(L,t,30)); return {A, L}; })();
const NMD = 300, TIER1 = 90, R0 = .11, PAR = .04, SHO = .05, LON = .03, XSH = 4;
function nmdSlots(th, M){ const L = new Array(19).fill(0); L[0] += (1-th)*NMD; const core = th*NMD, T = 2*M;
  for (let k=0;k<19;k++){ const ov = Math.max(0, Math.min(EDG[k+1], T)-EDG[k]); L[k] += core*ov/T; } return L; }
const SC = [['Paralelo +',1,0,0],['Paralelo −',-1,0,0],['Steepener',0,-.65,.9],['Flattener',0,.8,-.6],['Curto +',0,1,0],['Curto −',0,-1,0]];
const shock = (s, t) => s[1]*PAR + s[2]*SHO*Math.exp(-t/XSH) + s[3]*LON*(1-Math.exp(-t/XSH));
const GAP = (th, M) => { const N = nmdSlots(th, M); return MID.map((_,k) => BOOK.A[k]-BOOK.L[k]-N[k]); };
const dEVE = (th, M) => { const g = GAP(th, M); return SC.map(s => MID.reduce((a,t,k) => a+g[k]*(Math.exp(-(R0+shock(s,t))*t)-Math.exp(-R0*t)), 0)); };
const G0 = GAP(.7, 3), DV = dEVE(.7, 3), WORST = Math.min(...DV), IW = DV.indexOf(WORST), RW = -WORST/TIER1, LIM = .15*TIER1;
const CONT = MID.map((t,k) => G0[k]*(Math.exp(-(R0+shock(SC[0],t))*t)-Math.exp(-R0*t)));
const DV4 = dEVE(.7, 4), R4 = -Math.min(...DV4)/TIER1, DVN = dEVE(0, 1), RN = -Math.min(...DVN)/TIER1;
const NIIK = G0.slice(0,6).map((g,k) => g*(1-MID[k])*PAR), NII = NIIK.reduce((a,v) => a+v, 0);
const K35 = 9, D35B = Math.exp(-R0*MID[K35]), D35S = Math.exp(-(R0+PAR)*MID[K35]);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'irrbb', name:'Tesouraria, Juros e ALM', full:'IRRBB pelo padrão de Basileia: seis choques (400/500/300 pb), ΔEVE, teste de outlier e depósitos sem vencimento',
  year:2016, authors:'Comitê de Basileia de Supervisão Bancária (BCBS)', venue:'Interest rate risk in the banking book, BCBS 368 (2016) · Circular BCB 3.876/2018',
  fam:'m10', tipo:'rep', apps:['tab'],
  summary:'No balanço de R$ 900 milhões (Nível I de R$ 90 milhões), o choque paralelo de +400 pb tira R$ 14,85 milhões de valor econômico: 16,5% do Nível I, acima do limite de 15%.',
  diaTitle:'gap de repactuação em 19 faixas, seis choques de Basileia, ΔEVE por faixa, teste de outlier de 15%, premissa dos depósitos sem vencimento e ΔNII',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    const sbar = (x, y0, w, v, sc, s, fill, hot) => { const h = Math.max(1, Math.abs(v)*sc); return `<g ${D.dat({s,n:s,hot:hot||[]})}><rect x="${x.toFixed(1)}" y="${(v>=0?y0-h:y0).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${fill||'var(--bc)'}" fill-opacity=".85"/></g>`; };
    /* P0: gap por faixa */
    const BX = k => 42+13*k, Y0 = 135, SC0 = .46;
    /* P1: choques */
    const X1 = t => 360+t/25*225, Y1 = b => 135-b*.12;
    const cur = (fn, col, o) => D.curve('M' + Array.from({length:51}, (_,i) => { const t = i*.5; return X1(t).toFixed(1)+' '+Y1(1e4*fn(t)).toFixed(1); }).join(' L'), Object.assign({s:1,n:1,w:2.2,col}, o));
    /* P2: contribuições */
    const CX = k => 672+12.6*k, SC2 = 22;
    /* P3: seis cenários */
    const SB = 3.4, YB = 420;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'GAP DE REPACTUAÇÃO · 19 FAIXAS',s:0,n:0,hot:[0]})}
    ${hline(38,292,Y0,0)}
    ${G0.map((g,k) => sbar(BX(k), Y0, 11, g, SC0, 0, g<0?'var(--bc)':'#b9c3ce', k===0?[0]:[])).join('')}
    ${D.txt(BX(0)+18,Y0+52,f(G0[0],1),{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11})}
    ${D.txt(BX(8)+11,Y0-G0[8]*SC0-5,f(G0[8],0),{c:'tm',s:0,n:0,size:10})}
    ${[[0,'ON'],[6,'1,25a'],[12,'6,5a'],[18,'25a']].map(([k,l]) => D.txt(BX(k)+5,205,l,{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(165,224,'gap de repactuação por faixa (R$ mi)',{c:'t2',s:0,n:0,size:10.5})}
    ${D.txt(165,240,'ativos 900 − passivos 510 − NMD 300 = 90',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,256,'NMD: 70% core · prazo médio de 3 anos',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,271,'overnight: 60 − 90 − 90,1 = '+f(G0[0],1),{c:'tmb',s:0,n:0,hot:[0],size:10.5})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'SEIS CHOQUES · BCBS 368 (BRL)',s:1,n:1,hot:[1]})}
    ${hline(360,585,135,1)}
    ${cur(t => PAR, '#7d8b9b', {w:1.8})}${cur(t => -PAR, '#7d8b9b', {w:1.8})}
    ${cur(t => SHO*Math.exp(-t/XSH), '#e0891f')}${cur(t => -SHO*Math.exp(-t/XSH), '#e0891f')}
    ${cur(t => shock(SC[2],t), undefined, {w:2.8})}${cur(t => shock(SC[3],t), '#1d9a85', {w:2.8})}
    ${[0,5,10,15,20,25].map(t => D.txt(X1(t),212,String(t),{c:'tm',s:1,n:1,size:10})).join('')}
    ${D.txt(588,Y1(400)-4,'par ±',{c:'tm',a:'end',s:1,n:1,size:10})}
    ${D.txt(362,Y1(441)-4,'curto +',{c:'tm',a:'start',s:1,n:1,size:10})}${D.txt(362,Y1(-441)+13,'curto −',{c:'tm',a:'start',s:1,n:1,size:10})}
    ${D.txt(588,Y1(268)-4,'steep.',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:10})}${D.txt(588,Y1(-176)+13,'flat.',{c:'tm',a:'end',s:1,n:1,size:10})}
    ${D.txt(480,226,'curto: ±500·e^(−t/4) · paralelo: ±400 pb',{c:'t2',s:1,n:1,hot:[1],size:10})}
    ${D.txt(480,241,'longo: ±300·(1 − e^(−t/4)) · x = 4 anos',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,256,'steepener = −0,65·|curto| + 0,9·|longo|',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,271,'flattener = +0,8·|curto| − 0,6·|longo|',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'ΔEVE POR FAIXA · PARALELO +400',s:2,n:2,hot:[2]})}
    ${hline(668,916,135,2)}
    ${CONT.map((c,k) => sbar(CX(k), 135, 10, c, SC2, 2, k===K35?'#e0891f':'var(--bc)', k===K35?[2]:[])).join('')}
    ${[[0,'ON'],[6,'1,25a'],[12,'6,5a'],[18,'25a']].map(([k,l]) => D.txt(CX(k)+5,216,l,{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(CX(K35)+5,135-CONT[K35]*SC2+13,f(CONT[K35],2),{c:'tmb',s:2,n:2,hot:[2],size:10.5,fill:'#c2640a'})}
    ${D.txt(795,236,'ΔEVE = Σ CFₖ · [e^−(R+ΔR)t − e^−Rt]',{c:'t2',s:2,n:2,hot:[2],size:10})}
    ${D.txt(795,251,'faixa 3,5 a: '+f(G0[K35],1)+' · ('+f(D35S,4)+' − '+f(D35B,4)+') = '+f(CONT[K35],2),{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,267,'soma das 19 faixas = R$ '+f(DV[0],2)+' mi',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'SEIS CENÁRIOS · TESTE DE OUTLIER',s:3,n:3,hot:[3]})}
    ${hline(40,290,YB,3)}
    ${DV.map((v,i) => sbar(52+40*i, YB, 30, v, SB, 3, i===IW?'var(--bc)':'#b9c3ce', i===IW?[3]:[]) + D.txt(67+40*i, v>=0?YB-v*SB-5:YB-v*SB+12, f(v,1), {c:i===IW?'tmb':'tm', s:3, n:3, size:10, hot:i===IW?[3]:[]}) + D.txt(67+40*i, 496, ['Par+','Par−','Steep','Flat','Cur+','Cur−'][i], {c:'tm', s:3, n:3, size:10})).join('')}
    ${D.curve(`M40 ${(YB+LIM*SB).toFixed(1)} L290 ${(YB+LIM*SB).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.3})}
    ${D.txt(288,YB+LIM*SB+13,'limite −'+f(LIM,1),{c:'tm',a:'end',s:3,n:3,size:10})}
    ${D.txt(165,326,'ΔEVE por cenário (R$ mi)',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,514,'pior: par+ = '+f(WORST,2)+' ('+pc(RW,1)+' do Nível I)',{c:'tmb',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,530,'limite do teste: 15% de 90 = R$ '+f(LIM,1)+' mi',{c:'tm',s:3,n:3,size:10})}
    ${D.txt(165,544,'perda acima do limite: banco outlier',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'PREMISSA DOS DEPÓSITOS (NMD)',s:4,n:4,hot:[4]})}
    ${hline(355,605,446,4)}
    ${[RN,RW,R4].map((v,i) => D.txt(375+i*(210-40)/3+i*20+(210-40)/6, Math.min(446-250*v-5, 446-100*15/40-6), f(100*v,1)+'%', {c:i===1?'tmb':'tm', s:4, n:4, size:10, hot:i===1?[4]:[]})).join('')}
    ${D.bars({x:375,y:346,w:210,h:100,vals:[RN,RW,R4].map(v => 100*v),max:40,gap:20,s:4,n:4,labels:['tudo ON','70% · 3 a','70% · 4 a'],lsize:10.5,cols:i => i===1 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(`M360 ${(446-100*15/40).toFixed(1)} L600 ${(446-100*15/40).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.3})}
    ${D.txt(598,446-100*15/40-5,'15%',{c:'tm',a:'end',s:4,n:4,size:10})}
    ${D.txt(480,326,'pior ΔEVE (% do Nível I) × premissa',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,486,'depósitos sem vencimento: R$ 300 mi',{c:'t2',s:4,n:4,size:10})}
    ${D.txt(480,503,'70% core em 3 anos: '+pc(RW,1)+' · outlier',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,520,'alongar para 4 anos "resolve": '+pc(R4,1),{c:'tm',s:4,n:4,size:10})}
    ${D.txt(480,537,'por isso o supervisor impõe tetos',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'ΔNII · MARGEM EM 12 MESES',s:5,n:5,hot:[5]})}
    ${hline(668,918,418,5)}
    ${NIIK.map((v,k) => sbar(690+38*k, 418, 26, v, 8, 5, k===0?'var(--bc)':'#b9c3ce', k===0?[5]:[]) + D.txt(703+38*k, v>=0?418-v*8-5:418-v*8+12, f(v,2), {c:k===0?'tmb':'tm', s:5, n:5, size:10, hot:k===0?[5]:[]}) + D.txt(703+38*k, 484, ['ON','0,5m','2m','4,5m','7,5m','10,5m'][k], {c:'tm', s:5, n:5, size:10})).join('')}
    ${D.txt(795,326,'ΔNII por faixa até 1 ano (R$ mi) · +400 pb',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,502,'ΔNII ≈ Σ Gₖ · Δr · (1 − tₖ)',{c:'t2',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,517,'overnight: '+f(G0[0],1)+' · 4% · '+f(1-MID[0],3)+' = '+f(NIIK[0],2),{c:'tm',s:5,n:5,size:10})}
    ${D.txt(795,532,'soma = R$ '+f(NII,2)+' mi ('+pc(-NII/TIER1,1)+' do Nível I)',{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,546,'margem '+f(NII,1)+' · valor econômico '+f(WORST,1),{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Gap de repactuação', d:'$G_k=A_k-L_k-NMD_k$', cap:'Cada fluxo cai em uma de 19 faixas. No overnight, o gap é −R$ 120,1 mi: R$ 60 mi de ativos contra R$ 90 mi de passivos e 90,1 de depósitos não core.',
      ex:'60-90-90{,}1='+tx(G0[0],1)},
    {t:'Seis choques', d:'$\\Delta R_j(t)$ nos seis cenários', cap:'O BCBS 368 aplica seis choques: paralelo ±400 pb, curto ±500 pb, steepener e flattener (longo 300 pb). O curto decai com e^(−t/4); o longo, não.',
      ex:'\\Delta R_{\\text{steep}}(5)=-93+193\\approx+100\\ \\text{pb}'},
    {t:'ΔEVE por faixa', d:'$\\Delta EVE=\\sum CF_k[e^{-(R+\\Delta R)t}-e^{-Rt}]$', cap:'Cada faixa é descontada na curva base (11%) e na chocada. Na de 3,5 anos: 35,0 × (0,5916 − 0,6805) = −3,11. As 19 faixas somam −R$ 14,85 mi no paralelo +400.',
      ex:'35\\,(0{,}5916-0{,}6805)='+tx(CONT[K35],2)},
    {t:'Teste de outlier', d:'$\\max_j(-\\Delta EVE_j)\\le15\\%\\,T1$', cap:'O pior cenário é o paralelo +400: −R$ 14,85 mi, 16,5% do Nível I de R$ 90 mi. O limite é 15% (R$ 13,5 mi): o banco é classificado como outlier.',
      ex:'\\tfrac{14{,}85}{90}='+tx(100*RW,1)+'\\%>15\\%'},
    {t:'Premissa dos NMD', d:'$NMD:\\ \\text{core}\\ \\theta,\\ \\text{prazo}\\ M$', cap:'Com R$ 300 mi de depósitos sem vencimento, 70% core em 3 anos dá perda de 16,5%; em 4 anos, 14,2%. Por isso o supervisor limita a parcela core e o prazo.',
      ex:'M:3\\to4\\ \\Rightarrow\\ 16{,}5\\%\\to14{,}2\\%'},
    {t:'Margem em 12 meses', d:'$\\Delta NII\\approx\\sum G_k\\Delta r(1-t_k)$', cap:'O ΔNII olha só o próximo ano: com +400 pb, o gap negativo do overnight custa R$ 3,74 mi de margem (4,2% do Nível I), menos que os R$ 14,85 mi de valor.',
      ex:'-120{,}1\\cdot0{,}04\\cdot0{,}997='+tx(NIIK[0],2), ms:5400}
  ],
  fm:[
    {n:0, tex:'G_k=A_k-L_k-\\mathrm{NMD}_k', lbl:'gap de repactuação por faixa de tempo (19 faixas)'},
    {n:1, tex:'\\Delta R_{\\mathrm{steep}}(t)=-0{,}65\\,|\\Delta R_{c}(t)|+0{,}9\\,|\\Delta R_{l}(t)|', lbl:'steepener; curto 500·e^(−t/4), longo 300·(1−e^(−t/4))'},
    {n:2, tex:'\\Delta\\mathrm{EVE}_j=\\sum_{k=1}^{19}\\mathrm{CF}_k\\big[e^{-(R_k+\\Delta R_j)t_k}-e^{-R_kt_k}\\big]', lbl:'variação do valor econômico no cenário j'},
    {n:3, tex:'\\max_j\\big(-\\Delta\\mathrm{EVE}_j\\big)\\le0{,}15\\,\\mathrm{Tier\\,1}', lbl:'teste de outlier: perda máxima até 15% do Nível I'},
    {n:4, tex:'\\mathrm{NMD}_k=\\theta\\,\\mathrm{NMD}\\cdot\\dfrac{|\\text{faixa}_k\\cap[0,2M]|}{2M}', lbl:'escoamento linear dos depósitos core até 2M anos'},
    {n:5, tex:'\\Delta\\mathrm{NII}\\approx\\sum_{t_k\\le1}G_k\\,\\Delta r\\,(1-t_k)', lbl:'sensibilidade da margem financeira em 12 meses'}
  ],
  charts:[
    {name:'ΔEVE nos seis cenários', prov:'calc', note:'Variação do valor econômico (R$ milhões) nos seis choques de Basileia, no balanço estilizado com 70% de depósitos core e prazo médio de 3 anos. O pior cenário é o paralelo +400 pb.',
      fn: api => DL.C.bars({horiz:true, cats:SC.map(s => s[0]), series:[{name:'ΔEVE (R$ mi)', vals:DV, col:DL.SER[0]}], min:-20, max:25, ref:{v:-LIM, label:'−15% do Nível I'}, dec:1, hl:[IW], xl:'R$ milhões', fmt:v => f(v,1)})(api)},
    {name:'Pior ΔEVE × prazo dos depósitos', prov:'calc', note:'Pior perda de valor econômico, em % do Nível I, conforme o prazo médio assumido para os 70% de depósitos core. Alongar de 3 para 4 anos tira o banco do teste de outlier.',
      fn: api => {
        const ms = [.5,1,1.5,2,2.5,3,3.5,4,4.5,5];
        return DL.C.lines({xmin:.5, xmax:5, ymin:0, ymax:35, xl:'prazo médio dos depósitos core (anos)', yl:'pior ΔEVE (% do Nível I)', xt:[1,2,3,4,5], yt:[0,5,10,15,20,25,30,35], xf:v => String(v), tf:v => api.nf(v,0)+'%',
          series:[{name:'pior perda', pts:ms.map(m => [m, -100*Math.min(...dEVE(.7,m))/TIER1]), col:DL.SER[0], w:2.6},{name:'limite de 15%', pts:[[.5,15],[5,15]], col:DL.SER[5], w:2, dash:[6,4]}], marks:[{x:3, label:'3 anos'},{x:4, label:'4 anos'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Mede o risco de juros da carteira bancária pelo valor econômico (ΔEVE) nos seis choques de Basileia e pela margem (ΔNII), e aplica o teste de outlier de 15% do Nível I.',
    intuicao:'O mesmo choque de juros age em dois relógios: a margem do próximo ano e o valor de toda a vida do balanço. Um banco pode estar seguro em um e exposto no outro.',
    quando:'Gestão de ativos e passivos, limites do comitê de ALM, capital de Pilar 2 e divulgação de Pilar 3 do risco de juros da carteira bancária.',
    limite:'O resultado depende das premissas comportamentais, sobretudo dos depósitos sem vencimento e do pré-pagamento; o balanço é estático e o teste usa choques prescritos, não previsões.',
    custo:'O cálculo é leve: 19 faixas e seis curvas; o custo está em modelar os depósitos e em governar as premissas.'
  },
  refs:[
    {k:'read', t:'Basel Committee on Banking Supervision (2016). Interest rate risk in the banking book. BCBS d368. Bank for International Settlements.', u:'https://www.bis.org/bcbs/publ/d368.htm'},
    {k:'read', t:'Banco Central do Brasil (2018). Circular nº 3.876: risco de taxa de juros das operações não classificadas na carteira de negociação (IRRBB).'}
  ],
  books:[]
});
})();
