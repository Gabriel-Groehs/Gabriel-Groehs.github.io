/* Capital Econômico e Criação de Valor (guia, cap. raroc) — método central: do capital econômico à taxa mínima, ao RAROC e ao EVA de um crédito, e ao cockpit por segmento.
   Exemplo ILUSTRATIVO: crédito de varejo com PD 2%, LGD 45%, FTP de 11% a.a., custo operacional 1,5%, alíquota 45%, custo de capital próprio k_e = 15%,
   capital de 11% dos RWA com a densidade de risco do IRB de varejo (K = 4,64%, k = 6,38% do saldo). Capital econômico de carteira: Vasicek (PD 2%, ρ = 12%).
   Cockpit: seis segmentos do capítulo (consignado, cartões, PME, corporate, imobiliário, agro).
   Tudo sai das contas abaixo (conferido em Python). */
(function(){
const PD = .02, LGD = .45, FTP = .11, COP = .015, TAX = .45, KE = .15, META = .11, RHO = .12;
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z); const r = t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277))))))))); return x>=0 ? r : 2-r; };
const Phi = x => 0.5*erfc(-x/Math.SQRT2);
const ninv = p => { let lo = -12, hi = 12; for (let i=0;i<90;i++){ const m = (lo+hi)/2; if (Phi(m) < p) lo = m; else hi = m; } return (lo+hi)/2; };
/* capital econômico (Vasicek) */
const vq = a => LGD*Phi((ninv(PD)+Math.sqrt(RHO)*ninv(a))/Math.sqrt(1-RHO));
const EL = LGD*PD, CE = [.99,.999,.9997].map(a => vq(a)-EL);
/* IRB de varejo */
const corr = pd => { const w = (1-Math.exp(-35*pd))/(1-Math.exp(-35)); return .03*w+.16*(1-w); };
const KIRB = pd => { const c = corr(pd); return LGD*(Phi((ninv(pd)+Math.sqrt(c)*ninv(.999))/Math.sqrt(1-c))-pd); };
const KP = pd => META*12.5*KIRB(pd);
const K0 = KIRB(PD), K = KP(PD), RC = corr(PD);
/* preço */
const price = (pd, r) => { const k = KP(pd), fund = FTP*(1-k), el = pd*LGD, cap = k*KE/(1-TAX), rmin = fund+el+COP+cap; return {k, fund, el, cap, rmin, ra:(r-fund-el-COP)*(1-TAX)/k, pi:(r-fund-el-COP)*(1-TAX)}; };
const P0 = price(PD, .15), RMIN = P0.rmin;
const RATES = [.13, RMIN, .15, .16, .18];
const RA = RATES.map(r => price(PD, r).ra), EVA = RATES.map(r => 100*(price(PD, r).ra-KE)*K);
const KS = [.01,.02,.04].map(KP);
/* cockpit */
const SEG = [['Consignado','Cons.',400,.035,.010,.008,.06],['Cartões','Cart.',150,.18,.06,.09,.10],['PME','PME',250,.07,.025,.03,.10],['Corporate','Corp.',500,.013,.003,.004,.08],['Imobiliário','Imob.',150,.02,.005,.004,.04],['Agro','Agro',200,.03,.008,.015,.09]];
const SG = SEG.map(([n,ab,e,sp,co,el,k]) => { const ra = ((sp+k*FTP-el-co)*(1-TAX))/k; return {n, ab, e, k, ra, cap:k*e, eva:(ra-KE)*k*e}; });
const EVT = SG.reduce((s,g) => s+g.eva, 0);
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'raroc', name:'RAROC e Capital', full:'Capital econômico, taxa mínima, RAROC e EVA de um crédito de varejo e o cockpit por segmento',
  year:1996, authors:'Edward Zaik et al. · Kenneth Froot & Jeremy Stein · Michael Gordy', venue:'Journal of Applied Corporate Finance (1996) · Journal of Financial Economics (1998) · Journal of Financial Intermediation (2003)',
  fam:'m10', tipo:'rep', apps:['tab'],
  summary:'Um crédito de varejo com PD de 2% e LGD de 45% pede capital de 6,38% do saldo e taxa mínima de 14,44% a.a. A 15%, o RAROC é 19,8% contra o custo de capital de 15%: cria R$ 0,31 por R$ 100.',
  diaTitle:'capital econômico de Vasicek, capital IRB do crédito, taxa mínima, RAROC, EVA e cockpit de segmentos',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const rect = (x, y, w, h, s, fill, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" rx="2" fill="${fill||'var(--bc)'}" fill-opacity=".85"/></g>`;
    /* P2: cascata */
    const W = [P0.fund, P0.el, COP, P0.cap], cum = W.reduce((a,v) => a.concat(a[a.length-1]+v), [0]), SC2 = 100/.15;
    const wf = W.map((v,i) => rect(676+48*i, 160-cum[i+1]*100*SC2/100, 38, v*100*SC2/100*1, 2, i===3?'var(--bc)':'#b9c3ce', i===3?[2]:[]) + D.txt(695+48*i, 160-cum[i+1]*SC2-5, f(100*v,2), {c:i===3?'tmb':'tm', s:2, n:2, size:10, hot:i===3?[2]:[]})).join('');
    /* P4: EVA por taxa; P5: EVA por segmento */
    const SB4 = 30, SB5 = 14;
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'CAPITAL ECONÔMICO · VASICEK',s:0,n:0,hot:[0]})}
    ${hline(40,290,160,0)}
    ${D.bars({x:50,y:58,w:230,h:102,vals:[100*EL].concat(CE.map(v => 100*v)),max:8,gap:14,s:0,n:0,vlabels:[100*EL].concat(CE.map(v => 100*v)).map(v => f(v,2)),labels:['perda esp.','99%','99,9%','99,97%'],lsize:10,cols:i => i===2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(165,196,'CE = VaR − perda esperada · PD 2%, ρ 12%',{c:'t2',s:0,n:0,hot:[0],size:10})}
    ${D.txt(165,212,'VaR 99,9% = 0,45 · 14,73% = '+pc(vq(.999),2)+' da EAD',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,228,'CE 99,9% = '+pc(vq(.999),2)+' − '+pc(EL,2)+' = '+pc(CE[1],2),{c:'tmb',s:0,n:0,hot:[0],size:10.5})}
    ${D.txt(165,244,'rating AA (PD 0,03%) pede o quantil 99,97%',{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,260,'barras: % da exposição por nível de confiança',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'CAPITAL DA OPERAÇÃO · IRB',s:1,n:1,hot:[1]})}
    ${hline(355,605,160,1)}
    ${D.bars({x:380,y:58,w:200,h:102,vals:KS.map(v => 100*v),max:9,gap:24,s:1,n:1,vlabels:KS.map(v => f(100*v,2)),labels:['PD 1%','PD 2%','PD 4%'],lsize:10.5,cols:i => i===1 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(480,196,'K = 0,45·[Φ(·) − 2%] = '+pc(K0,2)+' (ρ = '+pc(RC,2)+')',{c:'t2',s:1,n:1,size:10})}
    ${D.txt(480,212,'k = 11% · 12,5 · K = 1,375 · '+pc(K0,2)+' = '+pc(K,2),{c:'tmb',s:1,n:1,hot:[1],size:10.5})}
    ${D.txt(480,228,'capital por unidade de crédito (% do saldo)',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,244,'a PD pesa duas vezes: na perda e no capital',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,260,'ρ de varejo cai de 16% para 3% com a PD',{c:'tm',s:1,n:1,size:10})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'TAXA MÍNIMA · CASCATA',s:2,n:2,hot:[2]})}
    ${hline(668,920,160,2)}
    ${wf}
    ${rect(676+48*4, 160-RMIN*100*SC2/100, 38, RMIN*100*SC2/100, 2, '#7d8b9b', [])}${D.txt(695+48*4,160-RMIN*SC2-5,f(100*RMIN,2),{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${['funding','perda','custo','capital','mínima'].map((l,i) => D.txt(695+48*i,173,l,{c:'tm',s:2,n:2,size:10})).join('')}
    ${D.txt(795,196,'r* = FTP(1−k) + PD·LGD + c + k·ke/(1−τ)',{c:'t2',s:2,n:2,hot:[2],size:10})}
    ${D.txt(795,212,'= '+f(100*P0.fund,2)+' + '+f(100*P0.el,2)+' + 1,50 + '+f(100*P0.cap,2)+' = '+f(100*RMIN,2)+'% a.a.',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}
    ${D.txt(795,228,'FTP 11% · custo 1,5% · τ 45% · ke 15%',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,244,'capital pesa k·ke/(1−τ): pago após imposto',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,260,'% a.a. sobre o saldo do crédito',{c:'tm',s:2,n:2,size:10})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'RAROC DA OPERAÇÃO',s:3,n:3,hot:[3]})}
    ${hline(40,290,446,3)}
    ${D.bars({x:60,y:340,w:210,h:106,vals:[RA[1],RA[2],RA[4]].map(v => 100*v),max:50,gap:26,s:3,n:3,vlabels:[RA[1],RA[2],RA[4]].map(v => f(100*v,1)+'%'),labels:['r = '+f(100*RMIN,2)+'%','r = 15%','r = 18%'],lsize:10,cols:i => i===1 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(`M44 ${(446-106*15/50).toFixed(1)} L290 ${(446-106*15/50).toFixed(1)}`,{c:'dash',s:3,n:3,w:1.3})}
    ${D.txt(165,326,'RAROC = π / k · tracejado: ke = 15%',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,486,'π = (15% − '+f(100*P0.fund,2)+' − 0,90 − 1,50)·(1−0,45)',{c:'t2',s:3,n:3,hot:[3],size:10})}
    ${D.txt(165,503,'= '+pc(P0.pi,2)+' ÷ k '+pc(K,2)+' = '+pc(P0.ra,1),{c:'tmb',s:3,n:3,hot:[3],size:10.5})}
    ${D.txt(165,520,'na taxa mínima o RAROC é exatamente 15%',{c:'tm',s:3,n:3,size:10})}
    ${D.txt(165,537,'RAROC alto: retorno sobre pouco capital',{c:'tm',s:3,n:3,size:10})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'EVA · CRIAÇÃO DE VALOR',s:4,n:4,hot:[4]})}
    ${hline(355,605,420,4)}
    ${EVA.map(v => Math.round(v*100)/100+0).map((v,i) => rect(366+46*i, v>=0?420-v*SB4:420, 32, Math.abs(v)*SB4, 4, i===2?'var(--bc)':'#b9c3ce', i===2?[4]:[]) + D.txt(382+46*i, v>=0?420-v*SB4-5:420-v*SB4+12, f(v,2), {c:i===2?'tmb':'tm', s:4, n:4, size:10, hot:i===2?[4]:[]}) + D.txt(382+46*i, 470, f(100*RATES[i],2).replace(',00','')+'%', {c:'tm', s:4, n:4, size:10})).join('')}
    ${D.txt(480,326,'EVA por R$ 100 de crédito ao ano, por taxa',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,490,'EVA = (RAROC − ke) · CE',{c:'t2',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,506,'r = 15%: ('+pc(RA[2],2)+' − 15%) · '+f(100*K,2)+' = R$ '+f(EVA[2],2),{c:'tmb',s:4,n:4,hot:[4],size:10})}
    ${D.txt(480,522,'r = 13%: destrói R$ '+f(-EVA[0],2)+' por 100 ao ano',{c:'tm',s:4,n:4,size:10})}
    ${D.txt(480,538,'maximize o EVA, não o RAROC',{c:'tm',s:4,n:4,size:10})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'COCKPIT · EVA POR SEGMENTO',s:5,n:5,hot:[5]})}
    ${hline(668,920,420,5)}
    ${SG.map((g,i) => rect(678+39*i, g.eva>=0?420-g.eva*SB5:420, 27, Math.abs(g.eva)*SB5, 5, i===3?'var(--bc)':'#b9c3ce', i===3?[5]:[]) + D.txt(691.5+39*i, g.eva>=0?420-g.eva*SB5-5:420-g.eva*SB5+12, f(g.eva,2), {c:i===3?'tmb':'tm', s:5, n:5, size:9.5, hot:i===3?[5]:[]}) + D.txt(691.5+39*i, 478, g.ab, {c:'tmb', s:5, n:5, size:9.5}) + D.txt(691.5+39*i, 491, f(100*g.ra,1)+'%', {c:'tm', s:5, n:5, size:9.5})).join('')}
    ${D.txt(795,326,'EVA por segmento (R$ mi) · RAROC abaixo',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,504,'EVA = (RAROC − 15%) · capital econômico',{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,518,'Corporate: RAROC '+pc(SG[3].ra,1)+' · capital '+f(SG[3].cap,0)+' → '+f(SG[3].eva,2),{c:'tmb',s:5,n:5,hot:[5],size:10})}
    ${D.txt(795,532,'Cartões: '+pc(SG[1].ra,1)+' · capital '+f(SG[1].cap,0)+' → +'+f(SG[1].eva,2),{c:'tm',s:5,n:5,size:10})}
    ${D.txt(795,545,'EVA total da carteira: R$ +'+f(EVT,2)+' mi',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Capital econômico', d:'$CE_\\alpha=VaR_\\alpha-E[L]$', cap:'O capital cobre a perda inesperada: o quantil de Vasicek menos a esperada. Com PD 2%, LGD 45% e ρ 12%, o CE de 99,9% é 5,73% da exposição; no rating AA, 7,12%.',
      ex:'6{,}63\\%-0{,}90\\%='+tx(100*CE[1],2)+'\\%'},
    {t:'Capital do crédito', d:'$k=0{,}11\\cdot12{,}5\\cdot K$', cap:'Pelo IRB de varejo, K = 4,64% do saldo (ρ de 9,46%). Com capital de 11% dos RWA, o crédito carrega k = 1,375 × K = 6,38%. A PD pesa duas vezes: perda e capital.',
      ex:'1{,}375\\cdot'+tx(100*K0,2)+'\\%='+tx(100*K,2)+'\\%'},
    {t:'Taxa mínima', d:'$r^*=FTP(1-k)+PD\\,LGD+c+\\tfrac{k\\,k_e}{1-\\tau}$', cap:'A taxa mínima cobre funding (10,30%), perda esperada (0,90%), custo (1,50%) e o capital após imposto (1,74%): 14,44% a.a. Abaixo disso o crédito destrói valor.',
      ex:'10{,}30+0{,}90+1{,}50+1{,}74='+tx(100*RMIN,2)},
    {t:'RAROC', d:'$RAROC=\\pi/k$', cap:'Cobrando 15%, o lucro após imposto é 1,27% do saldo e o RAROC, 19,8%. Na taxa mínima o RAROC é igual ao custo de capital (15%); cobrando 18%, vai a 45,7%.',
      ex:'\\tfrac{'+tx(100*P0.pi,2)+'}{'+tx(100*K,2)+'}='+tx(100*P0.ra,1)+'\\%'},
    {t:'EVA', d:'$EVA=(RAROC-k_e)\\,CE$', cap:'O EVA põe o RAROC em reais: a 15%, (19,85% − 15%) × 6,38 cria R$ 0,31 por R$ 100 ao ano; a 13%, destrói R$ 0,79. O que se maximiza é o EVA, não o RAROC.',
      ex:'(0{,}1985-0{,}15)\\cdot6{,}38='+tx(EVA[2],2)},
    {t:'Cockpit por segmento', d:'$RAROC_i\\ \\gtrless\\ k_e$', cap:'Dos seis segmentos (R$ 1,65 bi), Cartões e Consignado criam valor; o Corporate (RAROC 10,2%, capital R$ 40 mi) destrói R$ 1,93 mi: reprecificar ou reduzir.',
      ex:'EVA_{\\mathrm{corp}}=(0{,}102-0{,}15)\\cdot40='+tx(SG[3].eva,2), ms:5400}
  ],
  fm:[
    {n:0, tex:'\\mathrm{CE}_\\alpha=LGD\\Big[\\Phi\\Big(\\tfrac{\\Phi^{-1}(PD)+\\sqrt{\\rho}\\,\\Phi^{-1}(\\alpha)}{\\sqrt{1-\\rho}}\\Big)-PD\\Big]', lbl:'capital econômico: quantil de Vasicek menos perda esperada'},
    {n:1, tex:'k=0{,}11\\cdot12{,}5\\cdot K=1{,}375\\,K', lbl:'capital por unidade de crédito, com 11% dos RWA'},
    {n:2, tex:'r_L^{*}=\\mathrm{FTP}(1-k)+PD\\cdot LGD+c+\\dfrac{k\\,k_e}{1-\\tau}', lbl:'taxa mínima: spread do acionista igual a zero'},
    {n:3, tex:'\\mathrm{RAROC}=\\dfrac{\\pi}{k},\\ \\ \\pi=\\big[r_L-\\mathrm{FTP}(1-k)-PD\\,LGD-c\\big](1-\\tau)', lbl:'retorno ajustado ao risco sobre o capital'},
    {n:4, tex:'\\mathrm{EVA}=(\\mathrm{RAROC}-k_e)\\cdot\\mathrm{CE}', lbl:'lucro econômico: o RAROC em reais'},
    {n:5, tex:'\\mathrm{RAROC}_i=\\dfrac{\\pi_i}{\\mathrm{CE}_i}\\ \\gtrless\\ k_e', lbl:'cada segmento contra o custo de capital'}
  ],
  charts:[
    {name:'RAROC × taxa cobrada', prov:'calc', note:'RAROC do crédito de varejo (PD 2%, LGD 45%, k = 6,38%) conforme a taxa cobrada, contra o custo de capital de 15%. Cruza o hurdle na taxa mínima de 14,44%.',
      fn: api => {
        const rs = Array.from({length:21}, (_,i) => 12+.4*i);
        return DL.C.lines({xmin:12, xmax:20, ymin:-20, ymax:80, xl:'taxa cobrada (% a.a.)', yl:'RAROC (%)', xt:[12,14,16,18,20], yt:[-20,0,20,40,60,80], xf:v => String(v), tf:v => api.nf(v,0)+'%', l:52,
          series:[{name:'RAROC', pts:rs.map(r => [r, 100*price(PD, r/100).ra]), col:DL.SER[0], w:2.6},{name:'custo de capital', pts:[[12,15],[20,15]], col:DL.SER[5], w:2, dash:[6,4]}], marks:[{x:100*RMIN, label:'taxa mínima'}], dur:2400})(api);
      }},
    {name:'Capital IRB × PD', prov:'calc', note:'Capital k do crédito de varejo (11% dos RWA, LGD 45%) conforme a PD. Cresce menos que proporcionalmente, porque a correlação regulatória cai quando a PD sobe.',
      fn: api => {
        const ps = Array.from({length:25}, (_,i) => .005+.0025*i);
        return DL.C.lines({xmin:.5, xmax:6.5, ymin:3, ymax:9, xl:'PD (%)', yl:'k (% do saldo)', xt:[.5,1,2,3,4,5,6], yt:[3,4,5,6,7,8,9], xf:v => String(v).replace('.',','), tf:v => api.nf(v,1)+'%',
          series:[{name:'k(PD)', pts:ps.map(p => [100*p, 100*KP(p)]), col:DL.SER[0], w:2.6}], marks:[{x:2, label:'PD 2%'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Transforma o capital econômico de um crédito em preço e em valor: taxa mínima, RAROC contra o custo de capital e EVA por operação e por segmento.',
    intuicao:'Uma taxa só está certa se paga o funding, a perda esperada, o custo e o capital. Abaixo disso a margem contábil é positiva e o valor econômico, negativo.',
    quando:'Precificação de crédito, alocação de capital por segmento, metas de retorno, decisão de reprecificar, crescer ou sair de um negócio.',
    limite:'O resultado depende do custo de capital escolhido, da alocação de capital (Euler) e de PD e LGD estimadas; RAROC alto sobre capital pequeno pode criar menos valor que RAROC menor sobre capital grande.',
    custo:'A conta é fechada e barata; o custo está em estimar o capital de cada operação e em manter o FTP e as correlações atualizados.'
  },
  refs:[
    {k:'paper', t:'Zaik, E. et al. (1996). RAROC at Bank of America: From Theory to Practice. Journal of Applied Corporate Finance, 9(2), 83–93.', u:'https://doi.org/10.1111/j.1745-6622.1996.tb00117.x'},
    {k:'paper', t:'Froot, K. A. & Stein, J. C. (1998). Risk management, capital budgeting, and capital structure policy for financial institutions: an integrated approach. Journal of Financial Economics, 47(1), 55–82.', u:'https://doi.org/10.1016/S0304-405X(97)00037-8'},
    {k:'paper', t:'Merton, R. C. & Perold, A. F. (1993). Theory of Risk Capital in Financial Firms. Journal of Applied Corporate Finance, 6(3), 16–32.', u:'https://doi.org/10.1111/j.1745-6622.1993.tb00231.x'}
  ],
  books:[]
});
})();
