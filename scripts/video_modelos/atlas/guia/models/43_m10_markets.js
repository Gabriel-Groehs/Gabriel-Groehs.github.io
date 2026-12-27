/* Microestrutura, Liquidez e Risco Sistêmico (guia, cap. markets) — método central: impacto de mercado, do lambda de Kyle à lei da raiz quadrada,
   ao custo de liquidar (LVaR) e, no nível do sistema, ao contágio interbancário (Gai–Kapadia) e ao SRISK.
   Exemplo ILUSTRATIVO: o banco vende uma posição de R$ 400 milhões numa debênture com volume diário de R$ 4 bilhões (10% do volume), volatilidade diária de 1,5%,
   Y = 1, executada em 1/4 do pregão, 60% do impacto permanente e τ = 0,3 dia; spread médio 0,20% (desvio 0,10%, a = 3).
   Contágio: banco com R$ 20 bi interbancários em 8 devedores e capital de R$ 4 bi (R = 0). SRISK: dívida R$ 900 bi, patrimônio de mercado R$ 60 bi, k = 8%, MES 2,5%.
   Tudo sai das contas abaixo (conferido em Python). */
(function(){
const SD = .015, VD = 4000, Q = 400, Y = 1, TEX = .25, PERM = .6, TAU = .3, ZQ = 2.3263478740408408;
const SIG0 = 2, SIGU = 1;                                    /* Kyle: sqrt(Σ0) = 2%, σu = R$ 1 bi */
const BETA = SIGU/SIG0, LAM = SIG0/(2*SIGU), DEPTH = 1/LAM;
const impBp = q => 1e4*Y*SD*Math.sqrt(q/VD);
const IP = impBp(Q), IAVG = 2*IP/3, IPERM = PERM*IP, THALF = TAU*Math.LN2;
const COSTM = Q*IAVG/1e4, VAR = Q*ZQ*SD, SPR = .5*Q*(.002+3*.001), LVAR = VAR+SPR+COSTM;
const iPath = t => t <= TEX ? IP*Math.sqrt(t/TEX) : IPERM+(IP-IPERM)*Math.exp(-(t-TEX)/TAU);
/* contágio */
const AIB = 20, KCAP = 4, KDEB = 8, LOSS1 = AIB/KDEB, CASC = [1,2,3,4,5].map(f => f*LOSS1);
const FQUEBRA = Math.floor(KCAP/LOSS1)+1;
/* SRISK */
const DEBT = 900, WEQ = 60, KP = .08, MES = .025, LRMES = 1-Math.exp(-18*MES);
const REQ = KP*DEBT, CAPPOS = (1-KP)*WEQ*(1-LRMES), SRISK = REQ-CAPPOS;
const f = (v, d=2) => (v<0?'−':'') + Math.abs(v).toFixed(d).replace('.', ',');
const tx = (v, d=2) => (v<0?'-':'') + Math.abs(v).toFixed(d).replace('.', '{,}');
const pc = (v, d=1) => f(100*v, d) + '%';

DL.model({
  id:'markets', name:'Microestrutura', full:'Lambda de Kyle, impacto pela raiz quadrada, LVaR, contágio interbancário e SRISK numa venda de R$ 400 milhões',
  year:1985, authors:'Albert S. Kyle · Bence Tóth et al. · Prasanna Gai & Sujit Kapadia', venue:'Econometrica (1985) · Physical Review X (2011) · Proceedings of the Royal Society A (2010)',
  fam:'m10', tipo:'rep', apps:['tab'],
  summary:'Vender R$ 400 milhões de uma debênture que negocia R$ 4 bilhões por dia move o preço 47,4 pb. O custo médio é 31,6 pb (R$ 1,26 milhão) e o LVaR sobe de R$ 13,96 para R$ 16,22 milhões.',
  diaTitle:'lambda de Kyle, lei da raiz quadrada, execução e reversão do impacto, LVaR, contágio interbancário e SRISK',
  vb:'0 0 960 570',
  legend:['box','op','ten','edge'],
  diagram: D => {
    const E_ = (p, o) => D.edge(p, Object.assign({flow:false}, o));
    const hline = (x1, x2, y, n, col) => D.curve(`M${x1} ${y} L${x2} ${y}`,{s:n,n,col:col||'#7d8b9b',w:1.3});
    const dot = (x, y, s, r, col, hot) => `<g ${D.dat({s,n:s,hot:hot||[]})}><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r||3}" fill="${col||'var(--bc)'}"/></g>`;
    /* P0: Kyle */
    const X0 = y => 165+y*36, Y0 = p => 135-p*20;
    /* P1: raiz quadrada */
    const X1 = q => 360+q/800*225, Y1 = b => 200-b/100*120;
    const path1 = 'M' + Array.from({length:81}, (_,i) => { const q = 10*i; return X1(q).toFixed(1)+' '+Y1(impBp(q)).toFixed(1); }).join(' L');
    /* P2: execução e reversão */
    const X2 = t => 675+t/2*235, Y2 = b => 200-b/50*112;
    const path2 = 'M' + Array.from({length:101}, (_,i) => { const t = i*.02; return X2(t).toFixed(1)+' '+Y2(iPath(t)).toFixed(1); }).join(' L');
    return `
    ${D.plate({x:20,y:26,w:290,h:250,label:'LAMBDA DE KYLE · PROFUNDIDADE',s:0,n:0,hot:[0]})}
    ${hline(52,278,135,0)}${hline(165,165,75,0)}
    ${D.curve(`M${X0(-3).toFixed(1)} ${Y0(-3*LAM).toFixed(1)} L${X0(3).toFixed(1)} ${Y0(3*LAM).toFixed(1)}`,{s:0,n:0,w:2.6})}
    ${D.curve(`M165 75 L165 195`,{s:0,n:0,col:'#7d8b9b',w:1.2})}
    ${dot(X0(2), Y0(2*LAM), 0, 5, '#e0891f', [0])}
    ${D.txt(X0(2)+8,Y0(2*LAM)+16,'+'+f(2*LAM,1)+'%',{c:'tmb',a:'start',s:0,n:0,hot:[0],size:11,fill:'#c2640a'})}
    ${[-3,0,3].map(y => D.txt(X0(y),150,String(y),{c:'tm',s:0,n:0,size:10})).join('')}
    ${D.txt(262,126,'y (R$ bi)',{c:'tm',s:0,n:0,size:10})}${D.txt(160,82,'p − μ (%)',{c:'tm',a:'end',s:0,n:0,size:10})}
    ${D.txt(165,222,'p = μ + λ·y · y = x + u (insider + ruído)',{c:'t2',s:0,n:0,size:10})}
    ${D.txt(165,238,'√Σ₀ = '+SIG0+'% · σu = R$ '+SIGU+' bi → β = '+f(BETA,2),{c:'tm',s:0,n:0,size:10})}
    ${D.txt(165,254,'λ = √Σ₀/(2σu) = '+f(LAM,2)+'% por R$ 1 bi',{c:'tmb',s:0,n:0,hot:[0],size:11})}
    ${D.txt(165,270,'profundidade 1/λ = R$ 1 bi por 1% de preço',{c:'tm',s:0,n:0,size:10})}

    ${E_([[310,150],[335,150]],{s:1,n:1})}
    ${D.plate({x:335,y:26,w:290,h:250,label:'LEI DA RAIZ QUADRADA',s:1,n:1,hot:[1]})}
    ${hline(360,585,200,1)}
    ${D.curve(`M${X1(0).toFixed(1)} ${Y1(0).toFixed(1)} L${X1(800).toFixed(1)} ${Y1(2*IP).toFixed(1)}`,{c:'dash',s:1,n:1,w:1.2,col:'#7d8b9b'})}
    ${D.curve(path1,{s:1,n:1,w:2.6})}
    ${[0,200,400,600,800].map(q => D.txt(X1(q),214,String(q),{c:'tm',s:1,n:1,size:10})).join('')}
    ${dot(X1(Q), Y1(IP), 1, 5, '#e0891f', [1])}
    ${D.txt(X1(Q)-8,Y1(IP)-10,f(IP,1)+' pb',{c:'tmb',a:'end',s:1,n:1,hot:[1],size:11,fill:'#c2640a'})}
    ${D.txt(X1(700),Y1(impBp(700))+16,'raiz quadrada',{c:'tm',a:'middle',s:1,n:1,size:10})}
    ${D.txt(X1(620)-4,Y1(IP*620/400)-8,'linear',{c:'tm',a:'end',s:1,n:1,size:10})}
    ${D.txt(480,232,'I(Q) = Y·σD·√(Q/VD) · Y = 1 · σD = 1,5%',{c:'t2',s:1,n:1,hot:[1],size:10})}
    ${D.txt(480,248,'VD = R$ 4 bi · Q = R$ 400 mi (10% do VD)',{c:'tm',s:1,n:1,size:10})}
    ${D.txt(480,264,'I = 1,5% · √0,10 = '+f(IP,1)+' pb',{c:'tmb',s:1,n:1,hot:[1],size:11})}

    ${E_([[625,150],[650,150]],{s:2,n:2})}
    ${D.plate({x:650,y:26,w:290,h:250,label:'EXECUÇÃO E REVERSÃO DO IMPACTO',s:2,n:2,hot:[2]})}
    ${hline(675,910,200,2)}
    ${D.curve(path2,{s:2,n:2,w:2.6})}
    ${D.curve(`M${X2(TEX).toFixed(1)} 70 L${X2(TEX).toFixed(1)} 200`,{c:'dash',s:2,n:2,w:1.2,col:'#7d8b9b'})}
    ${D.curve(`M${X2(TEX).toFixed(1)} ${Y2(IPERM).toFixed(1)} L910 ${Y2(IPERM).toFixed(1)}`,{c:'dash',s:2,n:2,w:1.3})}
    ${[0,.5,1,1.5,2].map(t => D.txt(X2(t),214,String(t).replace('.',','),{c:'tm',s:2,n:2,size:10})).join('')}
    ${dot(X2(TEX), Y2(IP), 2, 5, '#e0891f', [2])}
    ${D.txt(X2(TEX)+10,Y2(IP)-4,'pico '+f(IP,1),{c:'tmb',a:'start',s:2,n:2,hot:[2],size:10.5,fill:'#c2640a'})}
    ${D.txt(906,Y2(IPERM)+16,'permanente '+f(IPERM,1)+' pb',{c:'tm',a:'end',s:2,n:2,size:10})}
    ${D.txt(795,232,'executa em 1/4 do pregão · dias no eixo',{c:'t2',s:2,n:2,size:10})}
    ${D.txt(795,248,'custo médio = 2/3 do pico = '+f(IAVG,1)+' pb',{c:'tm',s:2,n:2,size:10})}
    ${D.txt(795,264,'400 · '+f(IAVG,1)+' pb = R$ '+f(COSTM,2)+' mi de custo',{c:'tmb',s:2,n:2,hot:[2],size:10.5})}

    ${D.plate({x:20,y:300,w:290,h:250,label:'LVaR · O CUSTO DE SAIR',s:3,n:3,hot:[3]})}
    ${hline(40,290,446,3)}
    ${D.bars({x:50,y:340,w:230,h:106,vals:[VAR,SPR,Math.round(COSTM*100)/100,LVAR],max:18,gap:16,s:3,n:3,vlabels:[VAR,SPR,Math.round(COSTM*100)/100,Math.round(LVAR*100)/100].map(v => f(v,2)),labels:['VaR 99%','spread','impacto','LVaR'],lsize:10.5,cols:i => i===3 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(165,326,'R$ milhões · posição de R$ 400 mi, 1 dia',{c:'t2',s:3,n:3,size:10.5})}
    ${D.txt(165,484,'VaR = 400 · 2,326 · 1,5% = R$ '+f(VAR,2)+' mi',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,501,'spread: ½·400·(0,20% + 3·0,10%) = R$ '+f(SPR,2)+' mi',{c:'t2',s:3,n:3,hot:[3],size:10})}
    ${D.txt(165,518,'impacto da venda: 400 · '+f(IAVG,1)+' pb = R$ '+f(COSTM,2)+' mi',{c:'t2',s:3,n:3,size:10})}
    ${D.txt(165,536,'LVaR = '+f(VAR,2)+' + '+f(SPR,2)+' + '+f(Math.round(COSTM*100)/100,2)+' = '+f(Math.round(LVAR*100)/100,2)+' mi',{c:'tmb',s:3,n:3,hot:[3],size:10.5})}

    ${E_([[310,425],[335,425]],{s:4,n:4})}
    ${D.plate({x:335,y:300,w:290,h:250,label:'CONTÁGIO INTERBANCÁRIO',s:4,n:4,hot:[4]})}
    ${hline(355,605,446,4)}
    ${D.bars({x:371,y:346,w:210,h:100,vals:CASC,max:14,gap:12,s:4,n:4,vlabels:CASC.map(v => f(v,1)),labels:['1','2','3','4','5'],lsize:10.5,cols:i => (i+1)*LOSS1 > KCAP ? 'var(--bc)' : '#b9c3ce'})}
    ${D.curve(`M360 ${(446-100*KCAP/14).toFixed(1)} L600 ${(446-100*KCAP/14).toFixed(1)}`,{c:'dash',s:4,n:4,w:1.3})}
    ${D.txt(364,446-100*KCAP/14-5,'K = '+KCAP,{c:'tmb',a:'start',s:4,n:4,hot:[4],size:10.5})}
    ${D.txt(480,326,'perda (R$ bi) × nº de devedores quebrados',{c:'t2',s:4,n:4,size:10.5})}
    ${D.txt(480,484,'(1−R)·A·f/k > K · 20·f/8 > 4 → f ≥ '+FQUEBRA,{c:'t2',s:4,n:4,hot:[4],size:10})}
    ${D.txt(480,501,'R = 0 · A = R$ 20 bi em k = 8 devedores',{c:'tm',s:4,n:4,size:10})}
    ${D.txt(480,518,'cada default custa R$ '+f(LOSS1,1)+' bi · capital R$ 4 bi',{c:'tm',s:4,n:4,size:10})}
    ${D.txt(480,536,'quebra no 2º default · 1 só se k < 5',{c:'tmb',s:4,n:4,hot:[4],size:10.5})}

    ${E_([[625,425],[650,425]],{s:5,n:5})}
    ${D.plate({x:650,y:300,w:290,h:250,label:'SRISK · FALTA DE CAPITAL',s:5,n:5,hot:[5]})}
    ${hline(670,920,446,5)}
    ${D.bars({x:686,y:346,w:220,h:100,vals:[REQ,CAPPOS,SRISK],max:80,gap:20,s:5,n:5,vlabels:[REQ,CAPPOS,SRISK].map(v => f(v,1)),labels:['k·D','capital pós','SRISK'],lsize:10.5,cols:i => i===2 ? 'var(--bc)' : '#b9c3ce'})}
    ${D.txt(795,326,'R$ bi · D = 900 · W = 60 · k = 8%',{c:'t2',s:5,n:5,size:10.5})}
    ${D.txt(795,484,'MES 2,5% → LRMES = 1 − e^(−18·MES) = '+pc(LRMES,1),{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,501,'capital pós = 0,92 · 60 · (1 − '+f(LRMES,3)+') = '+f(CAPPOS,1),{c:'t2',s:5,n:5,size:10})}
    ${D.txt(795,518,'SRISK = 0,08 · 900 − '+f(CAPPOS,1)+' = R$ '+f(SRISK,1)+' bi',{c:'tmb',s:5,n:5,hot:[5],size:10.5})}
    ${D.txt(795,536,'falta de capital se o mercado cair 40%',{c:'tm',s:5,n:5,size:10})}
    `;
  },
  steps:[
    {t:'Lambda de Kyle', d:'$\\lambda=\\sqrt{\\Sigma_0}/(2\\sigma_u)$', cap:'O formador vê só o fluxo y = x + u e fixa p = μ + λy. Com informação de 2% e ruído de R$ 1 bi, λ = 1,00% por bilhão: R$ 1 bi de pressão move o preço 1%.',
      ex:'\\lambda=\\tfrac{2}{2\\cdot1}='+tx(LAM,2)+'\\%/\\text{bi}'},
    {t:'Raiz quadrada', d:'$I(Q)=Y\\sigma_D\\sqrt{Q/V_D}$', cap:'Metaordens mostram impacto pela raiz do tamanho. Vender R$ 400 mi de uma debênture com volume diário de R$ 4 bi (10%) e σ = 1,5% move o preço 47,4 pb.',
      ex:'0{,}015\\sqrt{0{,}1}='+tx(IP,1)+'\\ \\text{pb}'},
    {t:'Execução e reversão', d:'$I(t)=I_\\infty+(I_{pico}-I_\\infty)e^{-(t-T)/\\tau}$', cap:'A ordem executa em 1/4 do pregão: o preço sobe até 47,4 pb e o custo médio é 2/3 do pico (31,6 pb). Depois 60% fica e o resto reverte, meia-vida de 0,21 dia.',
      ex:'400\\cdot'+tx(IAVG,1)+'\\,\\text{pb}='+tx(COSTM,2)+'\\ \\text{mi}'},
    {t:'LVaR', d:'$LVaR=VaR+\\tfrac12P(\\bar s+a\\sigma_s)$', cap:'O VaR de 1 dia a 99% da posição é R$ 13,96 mi. O spread adverso soma R$ 1,00 mi e o impacto da venda, R$ 1,26 mi: o LVaR sobe a R$ 16,22 milhões, 16% acima.',
      ex:'13{,}96+1{,}00+1{,}26='+tx(Math.round(LVAR*100)/100,2)},
    {t:'Contágio em rede', d:'$(1-R)A\\,f/k>K$', cap:'Um banco com R$ 20 bi no interbancário, em 8 devedores, perde R$ 2,5 bi por default (R = 0). Com capital de R$ 4 bi, o 2º default o derruba: R$ 5,0 bi.',
      ex:'20\\cdot\\tfrac{2}{8}=5{,}0>4'},
    {t:'SRISK', d:'$SRISK=kD-(1-k)W(1-LRMES)$', cap:'Numa queda de 40% do mercado, o patrimônio de R$ 60 bi perde 36,2% (LRMES). O capital exigido sobre R$ 900 bi de dívida é R$ 72 bi, e faltam R$ 36,8 bi.',
      ex:'72{,}0-35{,}2='+tx(SRISK,1), ms:5400}
  ],
  fm:[
    {n:0, tex:'p=\\mu+\\lambda y,\\quad \\lambda=\\dfrac{\\sqrt{\\Sigma_0}}{2\\,\\sigma_u}', lbl:'preço linear no fluxo: λ de Kyle e profundidade 1/λ'},
    {n:1, tex:'\\mathcal I(Q)=Y\\,\\sigma_D\\sqrt{Q/V_D}', lbl:'lei da raiz quadrada do impacto de mercado'},
    {n:2, tex:'\\mathcal I(t)=\\mathcal I_\\infty+(\\mathcal I_{pico}-\\mathcal I_\\infty)\\,e^{-(t-T)/\\tau}', lbl:'reversão da parte transitória do impacto'},
    {n:3, tex:'\\mathrm{LVaR}=\\mathrm{VaR}+\\tfrac12\\,P\\,(\\bar s+a\\,\\sigma_s)', lbl:'VaR ajustado pela liquidez (custo exógeno)'},
    {n:4, tex:'(1-\\mathcal R)\\,A^{IB}_i\\,\\dfrac{f_i}{k_i}>K_i', lbl:'condição de quebra na rede interbancária'},
    {n:5, tex:'\\mathrm{SRISK}=kD-(1-k)\\,W\\,(1-\\mathrm{LRMES})', lbl:'capital que faltaria numa crise de mercado'}
  ],
  charts:[
    {name:'Impacto × tamanho da ordem', prov:'calc', note:'Impacto de mercado pela lei da raiz quadrada (Y = 1, σ = 1,5%, volume diário R$ 4 bi) contra uma lei linear calibrada no mesmo ponto de R$ 400 mi.',
      fn: api => {
        const qs = Array.from({length:81}, (_,i) => 10*i);
        return DL.C.lines({xmin:0, xmax:800, ymin:0, ymax:100, xl:'tamanho da venda Q (R$ milhões)', yl:'impacto (pb)', xt:[0,200,400,600,800], yt:[0,25,50,75,100], xf:v => String(v), tf:v => api.nf(v,1)+' pb', l:56,
          series:[{name:'raiz quadrada', pts:qs.map(q => [q, impBp(q)]), col:DL.SER[0], w:2.6},{name:'linear (mesmo ponto em 400)', pts:qs.map(q => [q, IP*q/400]), col:DL.SER[5], w:2, dash:[6,4]}], marks:[{x:400, label:'R$ 400 mi'}], dur:2400})(api);
      }},
    {name:'Preço durante e após a venda', prov:'sim', note:'Impacto ao longo do tempo para a venda do exemplo: sobe pela raiz quadrada até o fim da execução (1/4 do pregão) e depois a parte transitória decai. Ilustração com 60% permanente e τ = 0,3 dia.',
      fn: api => {
        const ts = Array.from({length:101}, (_,i) => i*.02);
        return DL.C.lines({xmin:0, xmax:2, ymin:0, ymax:55, xl:'tempo desde o início (dias)', yl:'impacto (pb)', xt:[0,.5,1,1.5,2], yt:[0,10,20,30,40,50], xf:v => String(v).replace('.',','), tf:v => api.nf(v,0)+' pb',
          series:[{name:'impacto', pts:ts.map(t => [t, iPath(t)]), col:DL.SER[0], w:2.6},{name:'parte permanente', pts:[[0,IPERM],[2,IPERM]], col:DL.SER[5], w:2, dash:[6,4]}], marks:[{x:TEX, label:'fim da execução'}], dur:2400})(api);
      }}
  ],
  cards:{
    oque:'Mede quanto custa mover o mercado: o lambda de Kyle dá a profundidade, a raiz quadrada dá o impacto de uma ordem e o LVaR soma esse custo ao risco de preço.',
    intuicao:'O risco de mercado supõe que se sai sem custo. Quem vende muito paga o próprio impacto, e em crise o impacto e o contágio aparecem ao mesmo tempo.',
    quando:'Liquidação de posições grandes, limites por dias de liquidação, LVaR e testes de estresse de liquidez e de contágio.',
    limite:'A constante Y e a fração permanente variam por ativo e regime; o contágio depende de exposições bilaterais e da hipótese de recuperação, e o SRISK de uma queda fixa de mercado.',
    custo:'Leve: fórmulas fechadas e um painel de volume e spread por ativo; as medidas de rede exigem dados que só o supervisor tem.'
  },
  refs:[
    {k:'paper', t:'Kyle, A. S. (1985). Continuous Auctions and Insider Trading. Econometrica, 53(6), 1315–1335.', u:'https://doi.org/10.2307/1913210'},
    {k:'paper', t:'Tóth, B., Lempérière, Y., Deremble, C., de Lataillade, J., Kockelkoren, J. & Bouchaud, J.-P. (2011). Anomalous Price Impact and the Critical Nature of Liquidity in Financial Markets. Physical Review X, 1(2), 021006.', u:'https://doi.org/10.1103/PhysRevX.1.021006'},
    {k:'paper', t:'Gai, P. & Kapadia, S. (2010). Contagion in financial networks. Proceedings of the Royal Society A, 466(2120), 2401–2423.', u:'https://doi.org/10.1098/rspa.2009.0410'},
    {k:'paper', t:'Brownlees, C. & Engle, R. F. (2017). SRISK: A Conditional Capital Shortfall Measure of Systemic Risk. Review of Financial Studies, 30(1), 48–79.', u:'https://doi.org/10.1093/rfs/hhw060'}
  ],
  books:[]
});
})();
